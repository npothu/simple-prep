using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;
using SimplePrep.Api.Services.Aggregation;

namespace SimplePrep.Api.Controllers;

[ApiController]
[Route("api/weeks")]
public class WeeksController : ControllerBase
{
    private static readonly DayOfWeek WeekStartDay = DayOfWeek.Sunday;
    private static readonly DayOfWeek PlanningRolloverDay = DayOfWeek.Friday;
    private readonly AppDbContext db;
    private readonly IPersistedAggregationService persistedAggregationService;

    public WeeksController(AppDbContext _db, IPersistedAggregationService _persistedAggregationService)
    {
        db = _db;
        persistedAggregationService = _persistedAggregationService;
    }

    [HttpGet("current")]
    public async Task<ActionResult<WeeklyPlanResponse>> GetCurrent()
    {
        var today = DateOnly.FromDateTime(DateTime.Today);
        var weekStartDate = GetCurrentPlanningWeekStart(today);
        var plan = await GetOrCreateWeekAsync(weekStartDate);

        return Ok(MapWeeklyPlan(plan));
    }

    [HttpGet("{weekStartDate}")]
    public async Task<ActionResult<WeeklyPlanResponse>> GetByDate(string weekStartDate)
    {
        if (!DateOnly.TryParseExact(weekStartDate, "yyyy-MM-dd", out var parsedWeekStartDate))
        {
            return BadRequest("Week start date must use yyyy-MM-dd format.");
        }

        var plan = await GetOrCreateWeekAsync(parsedWeekStartDate);

        return Ok(MapWeeklyPlan(plan));
    }

    [HttpPost("{weekId:guid}/meals")]
    public async Task<ActionResult<WeeklyPlanResponse>> AddMeal(Guid weekId, [FromBody] AddWeeklyPlanMealRequest request)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.Meals)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        if (plan.Meals.Any(m => m.RecipeId == request.RecipeId))
            return Conflict("This recipe is already on the weekly plan.");

        var recipeExists = await db.Recipes.AnyAsync(r => r.Id == request.RecipeId);
        if (!recipeExists)
            return BadRequest("RecipeId does not refer to an existing recipe.");

        var storeExists = await db.Stores.AnyAsync(s => s.Id == request.DefaultStoreId);
        if (!storeExists)
            return BadRequest("DefaultStoreId does not refer to an existing store.");

        db.WeeklyPlanMeals.Add(new WeeklyPlanMeal
        {
            Id = Guid.NewGuid(),
            WeeklyPlanId = plan.Id,
            RecipeId = request.RecipeId,
            ServingMultiplier = request.ServingMultiplier,
            DefaultStoreId = request.DefaultStoreId
        });

        plan.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(MapWeeklyPlan(await LoadWeekOrThrowAsync(weekId)));
    }

    [HttpPut("{weekId:guid}/meals/{mealId:guid}")]
    public async Task<ActionResult<WeeklyPlanResponse>> UpdateMeal(
        Guid weekId,
        Guid mealId,
        [FromBody] UpdateWeeklyPlanMealRequest request)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.Meals)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        var meal = plan.Meals.FirstOrDefault(m => m.Id == mealId);
        if (meal is null)
            return NotFound();

        var storeExists = await db.Stores.AnyAsync(s => s.Id == request.DefaultStoreId);
        if (!storeExists)
            return BadRequest("DefaultStoreId does not refer to an existing store.");

        meal.ServingMultiplier = request.ServingMultiplier;
        meal.DefaultStoreId = request.DefaultStoreId;
        plan.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return Ok(MapWeeklyPlan(await LoadWeekOrThrowAsync(weekId)));
    }

    [HttpDelete("{weekId:guid}/meals/{mealId:guid}")]
    public async Task<IActionResult> DeleteMeal(Guid weekId, Guid mealId)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.Meals)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        var meal = plan.Meals.FirstOrDefault(m => m.Id == mealId);
        if (meal is null)
            return NotFound();

        if (await HasCompletedOrderItemForSourceAsync(
            weekId,
            AggregationSourceTags.MealPrefix(meal.Id)))
            return Conflict("This meal has items in a confirmed order. Reopen that order before deleting the meal.");

        db.WeeklyPlanMeals.Remove(meal);
        plan.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("{weekId:guid}/lists/{listId:guid}")]
    public async Task<ActionResult<WeeklyPlanResponse>> AddList(Guid weekId, Guid listId)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.Lists)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        if (plan.Lists.Any(l => l.ShoppingListId == listId))
            return Conflict("This shopping list is already active on the weekly plan.");

        var shoppingListExists = await db.ShoppingLists.AnyAsync(l => l.Id == listId);
        if (!shoppingListExists)
            return BadRequest("ShoppingListId does not refer to an existing shopping list.");

        db.WeeklyPlanLists.Add(new WeeklyPlanList
        {
            Id = Guid.NewGuid(),
            WeeklyPlanId = plan.Id,
            ShoppingListId = listId
        });

        plan.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(MapWeeklyPlan(await LoadWeekOrThrowAsync(weekId)));
    }

    [HttpDelete("{weekId:guid}/lists/{listId:guid}")]
    public async Task<IActionResult> DeleteList(Guid weekId, Guid listId)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.Lists)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        var planList = plan.Lists.FirstOrDefault(l => l.ShoppingListId == listId);
        if (planList is null)
            return NotFound();

        if (await HasCompletedOrderItemForSourceAsync(
            weekId,
            AggregationSourceTags.ListPrefix(planList.Id)))
            return Conflict("This list has items in a confirmed order. Reopen that order before deleting the list.");

        db.WeeklyPlanLists.Remove(planList);
        plan.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("{weekId:guid}/quick-add")]
    public async Task<ActionResult<WeeklyPlanResponse>> AddQuickAdd(
        Guid weekId,
        [FromBody] CreateWeeklyPlanQuickAddRequest request)
    {
        var plan = await db.WeeklyPlans.FirstOrDefaultAsync(p => p.Id == weekId);
        if (plan is null)
            return NotFound();

        var storeExists = await db.Stores.AnyAsync(s => s.Id == request.StoreId);
        if (!storeExists)
            return BadRequest("StoreId does not refer to an existing store.");

        db.WeeklyPlanQuickAdds.Add(new WeeklyPlanQuickAdd
        {
            Id = Guid.NewGuid(),
            WeeklyPlanId = plan.Id,
            Name = request.Name,
            Quantity = request.Quantity,
            Unit = request.Unit,
            ProductLine = request.ProductLine,
            StoreId = request.StoreId
        });

        plan.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();

        return Ok(MapWeeklyPlan(await LoadWeekOrThrowAsync(weekId)));
    }

    [HttpDelete("{weekId:guid}/quick-add/{quickAddId:guid}")]
    public async Task<IActionResult> DeleteQuickAdd(Guid weekId, Guid quickAddId)
    {
        var plan = await db.WeeklyPlans
            .Include(p => p.QuickAdds)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return NotFound();

        var quickAdd = plan.QuickAdds.FirstOrDefault(q => q.Id == quickAddId);
        if (quickAdd is null)
            return NotFound();

        if (await HasCompletedOrderItemForSourceAsync(
            weekId,
            AggregationSourceTags.QuickAddPrefix(quickAdd.Id)))
            return Conflict("This quick add has items in a confirmed order. Reopen that order before deleting the quick add.");

        db.WeeklyPlanQuickAdds.Remove(quickAdd);
        plan.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        return NoContent();
    }

    [HttpPost("{weekId:guid}/aggregated/sync")]
    public async Task<ActionResult<AggregatedListResponse>> SyncAggregated(Guid weekId)
    {
        var result = await persistedAggregationService.SyncAggregationAsync(weekId);

        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpGet("{weekId:guid}/aggregated")]
    public async Task<ActionResult<AggregatedListResponse>> GetAggregated(Guid weekId)
    {
        var result = await persistedAggregationService.GetAggregationAsync(weekId);

        if (result is null)
            return NotFound();

        return Ok(result);
    }

    [HttpPatch("{weekId:guid}/aggregated/items/{itemId:guid}")]
    public async Task<ActionResult<UpdateAggregatedItemRequest>> UpdatedAggregatedItem(Guid weekId, Guid itemId, UpdateAggregatedItemRequest request)
    {
        var item = await db.AggregatedItems
                    .Include(i => i.SuggestedStore)
                    .Include(i => i.Store)
                    .Where(i => i.WeeklyPlanId == weekId)
                    .FirstOrDefaultAsync(i => i.Id == itemId);

        if (item is null)
        {
            return NotFound();
        }

        if (request.StoreId is Guid storeId) // checking if not null and a possible guid, don't allow not-null not registered stores
        {
            var storeExists = await db.Stores.AnyAsync(s => s.Id == storeId);
            if (!storeExists)
                return BadRequest("StoreId does not refer to an existing store.");
        }

        item.Quantity = request.Quantity;
        item.Unit = request.Unit;
        item.StoreId = request.StoreId;
        item.ProductNameOverride = request.ProductNameOverride;
        item.IsChecked = request.IsChecked;

        await db.SaveChangesAsync();

        var response = new UpdateAggregatedItemRequest(
            item.Quantity,
            item.Unit,
            item.StoreId,
            item.ProductNameOverride,
            item.IsChecked
           );

        return Ok(response);

    }

    /* Helper Functions */
    private async Task<WeeklyPlan> GetOrCreateWeekAsync(DateOnly weekStartDate)
    {
        var plan = await LoadWeekAsync(weekStartDate);
        if (plan is not null)
            return plan;

        var now = DateTime.UtcNow;
        var newPlan = new WeeklyPlan
        {
            Id = Guid.NewGuid(),
            WeekStartDate = weekStartDate,
            CreatedAt = now,
            UpdatedAt = now
        };

        db.WeeklyPlans.Add(newPlan);
        await db.SaveChangesAsync();

        return await LoadWeekOrThrowAsync(newPlan.Id);
    }

    private Task<WeeklyPlan?> LoadWeekAsync(DateOnly weekStartDate)
    {
        return WeekDetailsQuery()
            .FirstOrDefaultAsync(p => p.WeekStartDate == weekStartDate);
    }

    private async Task<WeeklyPlan> LoadWeekOrThrowAsync(Guid weekId)
    {
        return await WeekDetailsQuery()
            .FirstAsync(p => p.Id == weekId);
    }

    private IQueryable<WeeklyPlan> WeekDetailsQuery()
    {
        return db.WeeklyPlans
            .AsNoTracking()
            .Include(p => p.Meals)
                .ThenInclude(m => m.Recipe)
            .Include(p => p.Meals)
                .ThenInclude(m => m.DefaultStore)
            .Include(p => p.Lists)
                .ThenInclude(l => l.ShoppingList)
            .Include(p => p.QuickAdds)
                .ThenInclude(q => q.Store);
    }

    private static WeeklyPlanResponse MapWeeklyPlan(WeeklyPlan plan)
    {
        var mealsResponse = plan.Meals
            .OrderBy(m => m.Recipe.Title)
            .Select(m => new WeeklyPlanMealResponse(
                m.Id,
                m.RecipeId,
                m.Recipe.Title,
                m.ServingMultiplier,
                m.DefaultStoreId,
                m.DefaultStore.Name))
            .ToList();

        var listsResponse = plan.Lists
            .OrderBy(l => l.ShoppingList.Name)
            .Select(l => new WeeklyPlanListResponse(
                l.Id,
                l.ShoppingListId,
                l.ShoppingList.Name))
            .ToList();

        var quickAddsResponse = plan.QuickAdds
            .OrderBy(q => q.Name)
            .Select(q => new WeeklyPlanQuickAddResponse(
                q.Id,
                q.Name,
                q.Quantity,
                q.Unit,
                q.ProductLine,
                q.StoreId,
                q.Store.Name))
            .ToList();

        return new WeeklyPlanResponse(
            plan.Id,
            plan.WeekStartDate,
            plan.CreatedAt,
            plan.UpdatedAt,
            mealsResponse,
            listsResponse,
            quickAddsResponse);
    }

    private static DateOnly GetCurrentPlanningWeekStart(DateOnly today)
    {
        var startOfWeek = today.AddDays(-DaysSince(today.DayOfWeek, WeekStartDay));

        return today.DayOfWeek >= PlanningRolloverDay
            ? startOfWeek.AddDays(7)
            : startOfWeek;
    }

    private static int DaysSince(DayOfWeek current, DayOfWeek start)
    {
        return ((int)current - (int)start + 7) % 7;
    }

    private async Task<bool> HasCompletedOrderItemForSourceAsync(
        Guid weekId,
        string sourceTagPrefix)
    {
        var completedOrderItemTags = await db.OrderItems
            .AsNoTracking()
            .Where(i =>
                i.Order.WeeklyPlanId == weekId &&
                i.Order.Status == OrderStatus.Completed)
            .Select(i => i.SourceTags)
            .ToListAsync();

        return completedOrderItemTags.Any(tags =>
            tags.Any(tag => tag.StartsWith(sourceTagPrefix, StringComparison.OrdinalIgnoreCase)));
    }
}
