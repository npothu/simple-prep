using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;

namespace SimplePrep.Api.Services.Aggregation;

public interface IWeeklyAggregationService
{
    Task<AggregationResult?> AggregateWeekAsync(Guid weekId);
}

public class WeeklyAggregationService : IWeeklyAggregationService
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly AppDbContext db;
    private readonly IAggregationCalculator calculator;

    public WeeklyAggregationService(AppDbContext _db, IAggregationCalculator _calculator)
    {
        db = _db;
        calculator = _calculator;
    }

    public async Task<AggregationResult?> AggregateWeekAsync(Guid weekId)
    {
        var plan = await db.WeeklyPlans
            .AsNoTracking()
            .Include(p => p.Meals)
                .ThenInclude(m => m.Recipe)
                    .ThenInclude(r => r.Ingredients)
            .Include(p => p.Meals)
                .ThenInclude(m => m.DefaultStore)
            .Include(p => p.Lists)
                .ThenInclude(l => l.ShoppingList)
                    .ThenInclude(l => l.Items)
            .Include(p => p.QuickAdds)
                .ThenInclude(q => q.Store)
            .FirstOrDefaultAsync(p => p.Id == weekId);

        if (plan is null)
            return null;

        var defaultListStore = plan.Meals
            .OrderBy(m => m.Recipe.Title)
            .Select(m => new
            {
                StoreId = (Guid?)m.DefaultStoreId,
                StoreName = m.DefaultStore.Name
            })
            .FirstOrDefault();

        var lines = new List<AggregationLineInput>();

        foreach (var meal in plan.Meals)
        {
            foreach (var ingredient in meal.Recipe.Ingredients)
            {
                lines.Add(new AggregationLineInput(
                    ingredient.Name,
                    ingredient.Quantity * meal.ServingMultiplier,
                    ingredient.Unit,
                    ingredient.ProductLine,
                    meal.DefaultStoreId,
                    meal.DefaultStore.Name,
                    AggregationSourceTags.Meal(meal.Id, meal.Recipe.Title)));
            }
        }

        foreach (var activeList in plan.Lists)
        {
            foreach (var item in activeList.ShoppingList.Items)
            {
                lines.Add(new AggregationLineInput(
                    item.Name,
                    item.Quantity,
                    item.Unit,
                    item.ProductLine,
                    defaultListStore?.StoreId,
                    defaultListStore?.StoreName ?? UnassignedStoreName,
                    AggregationSourceTags.List(activeList.Id, activeList.ShoppingList.Name)));
            }
        }

        foreach (var quickAdd in plan.QuickAdds)
        {
            lines.Add(new AggregationLineInput(
                quickAdd.Name,
                quickAdd.Quantity,
                quickAdd.Unit,
                quickAdd.ProductLine,
                quickAdd.StoreId,
                quickAdd.Store.Name,
                AggregationSourceTags.QuickAdd(quickAdd.Id, quickAdd.Name)));
        }

        return calculator.Aggregate(new AggregationInput(lines));
    }
}
