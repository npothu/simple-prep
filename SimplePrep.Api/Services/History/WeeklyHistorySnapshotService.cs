using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Services.History;

public interface IWeeklyHistorySnapshotService
{
    Task<WeeklyHistorySnapshot?> UpsertSnapshotAsync(Guid weeklyPlanId);
    Task UpsertSnapshotIfExistsAsync(Guid weeklyPlanId);
    Task BackfillMissingSnapshotsAsync();
}

public class WeeklyHistorySnapshotService : IWeeklyHistorySnapshotService
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly AppDbContext db;

    public WeeklyHistorySnapshotService(AppDbContext _db)
    {
        db = _db;
    }

    public async Task<WeeklyHistorySnapshot?> UpsertSnapshotAsync(Guid weeklyPlanId)
    {
        var week = await LoadWeekForSnapshot(weeklyPlanId);
        if (week is null)
            return null;

        var now = DateTime.UtcNow;
        var existing = await db.WeeklyHistorySnapshots
            .FirstOrDefaultAsync(s => s.WeeklyPlanId == weeklyPlanId);

        if (existing is null)
        {
            existing = new WeeklyHistorySnapshot
            {
                Id = Guid.NewGuid(),
                WeeklyPlanId = week.Id,
                WeekStartDate = week.WeekStartDate,
                CreatedAt = now
            };
            db.WeeklyHistorySnapshots.Add(existing);
        }

        existing.WeekStartDate = week.WeekStartDate;
        existing.UpdatedAt = now;
        existing.Data = BuildSnapshotData(week);

        await db.SaveChangesAsync();

        return existing;
    }

    public async Task UpsertSnapshotIfExistsAsync(Guid weeklyPlanId)
    {
        var exists = await db.WeeklyHistorySnapshots.AnyAsync(s => s.WeeklyPlanId == weeklyPlanId);
        if (exists)
            await UpsertSnapshotAsync(weeklyPlanId);
    }

    public async Task BackfillMissingSnapshotsAsync()
    {
        var existingWeekIds = await db.WeeklyHistorySnapshots
            .AsNoTracking()
            .Select(s => s.WeeklyPlanId)
            .ToListAsync();

        var existingWeekIdSet = existingWeekIds.ToHashSet();

        var missingWeekIds = await db.Orders
            .AsNoTracking()
            .Where(o => o.Status == OrderStatus.Completed)
            .Select(o => o.WeeklyPlanId)
            .Distinct()
            .ToListAsync();

        foreach (var weekId in missingWeekIds.Where(id => !existingWeekIdSet.Contains(id)))
            await UpsertSnapshotAsync(weekId);
    }

    private Task<WeeklyPlan?> LoadWeekForSnapshot(Guid weeklyPlanId)
    {
        return db.WeeklyPlans
            .AsNoTracking()
            .Include(w => w.Meals)
                .ThenInclude(m => m.Recipe)
            .Include(w => w.Meals)
                .ThenInclude(m => m.DefaultStore)
            .Include(w => w.Lists)
                .ThenInclude(l => l.ShoppingList)
            .Include(w => w.QuickAdds)
                .ThenInclude(q => q.Store)
            .Include(w => w.Orders)
                .ThenInclude(o => o.Store)
            .Include(w => w.Orders)
                .ThenInclude(o => o.Items)
            .FirstOrDefaultAsync(w => w.Id == weeklyPlanId);
    }

    private static WeeklyHistorySnapshotData BuildSnapshotData(WeeklyPlan week)
    {
        return new WeeklyHistorySnapshotData(
            Meals: week.Meals
                .OrderBy(m => m.Recipe.Title)
                .Select(m =>
                {
                    var servings = Math.Max(1, (int)Math.Round(m.Recipe.Servings * m.ServingMultiplier));
                    return new HistoryMealSnapshot(
                        m.Id,
                        m.RecipeId,
                        m.Recipe.Title,
                        m.ServingMultiplier,
                        servings,
                        m.DefaultStoreId,
                        m.DefaultStore.Name);
                })
                .ToList(),
            Lists: week.Lists
                .OrderBy(l => l.ShoppingList.Name)
                .Select(l => new HistoryListSnapshot(
                    l.Id,
                    l.ShoppingListId,
                    l.ShoppingList.Name))
                .ToList(),
            QuickAdds: week.QuickAdds
                .OrderBy(q => q.Name)
                .Select(q => new HistoryQuickAddSnapshot(
                    q.Id,
                    q.Name,
                    q.Quantity,
                    q.Unit,
                    q.ProductLine,
                    q.StoreId,
                    q.Store.Name))
                .ToList(),
            Orders: week.Orders
                .OrderByDescending(o => o.UpdatedAt)
                .Select(o => new HistoryOrderSnapshot(
                    o.Id,
                    o.StoreId,
                    o.Store?.Name ?? UnassignedStoreName,
                    o.Status.ToString(),
                    o.TotalCost,
                    o.CreatedAt,
                    o.UpdatedAt,
                    o.Items
                        .OrderBy(i => i.SortOrder)
                        .Select(i => new HistoryOrderItemSnapshot(
                            i.Id,
                            i.SourceAggregatedItemId,
                            i.Name,
                            i.Quantity,
                            i.Unit,
                            i.ProductLine,
                            i.ProductNameOverride,
                            i.SourceTags.ToList(),
                            i.SortOrder))
                        .ToList()))
                .ToList());
    }
}
