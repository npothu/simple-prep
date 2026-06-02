using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Services.Aggregation;

public interface ISyncAggregationService
{
    Task<AggregationResult?> SyncAggregateWeek(Guid weekId);
}

public class SyncAggregationService : ISyncAggregationService
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly AppDbContext db;
    private readonly IWeeklyAggregationService weeklyAggregationService;

    public SyncAggregationService(AppDbContext _db, IWeeklyAggregationService _weeklyAggregationService)
    {
        db = _db;
        weeklyAggregationService = _weeklyAggregationService;
    }

    public async Task<AggregationResult?> SyncAggregateWeek(Guid weekId)
    {
        var computedAggregation = await weeklyAggregationService.AggregateWeekAsync(weekId);
        if (computedAggregation is null)
            return null;

        var existingItems = await db.AggregatedItems
            .Where(i => i.WeeklyPlanId == weekId)
            .ToListAsync();

        var now = DateTime.UtcNow;
        var computedItems = FlattenComputedItems(weekId, computedAggregation, now);
        var existingByKey = existingItems.ToDictionary(GetSyncKey);
        var computedKeys = new HashSet<SyncKey>();

        foreach (var computed in computedItems)
        {
            var key = GetSyncKey(computed);
            computedKeys.Add(key);

            if (existingByKey.TryGetValue(key, out var existing))
            {
                UpdateComputedFields(existing, computed, now);
            }
            else
            {
                db.AggregatedItems.Add(computed);
            }
        }

        var itemsToRemove = existingItems
            .Where(existing => !computedKeys.Contains(GetSyncKey(existing)))
            .ToList();

        db.AggregatedItems.RemoveRange(itemsToRemove);

        await db.SaveChangesAsync();

        return await LoadPersistedAggregationResult(weekId);
    }

    private static List<AggregatedItem> FlattenComputedItems(
        Guid weekId,
        AggregationResult computedAggregation,
        DateTime now)
    {
        return computedAggregation.Stores
            .SelectMany(store => store.Items.Select(item => new AggregatedItem
            {
                Id = Guid.NewGuid(),
                WeeklyPlanId = weekId,
                StoreId = store.StoreId,
                SuggestedStoreId = store.StoreId,
                Name = item.Name,
                NormalizedName = item.NormalizedName,
                Quantity = item.Quantity,
                Unit = item.Unit,
                UnitGroup = item.UnitGroup,
                ProductLine = item.ProductLine,
                ProductNameOverride = null,
                IsChecked = true,
                SourceTags = item.SourceTags.ToArray(),
                CreatedAt = now,
                UpdatedAt = now
            }))
            .ToList();
    }

    private static void UpdateComputedFields(AggregatedItem existing, AggregatedItem computed, DateTime now)
    {
        existing.SuggestedStoreId = computed.SuggestedStoreId;
        existing.Name = computed.Name;
        existing.NormalizedName = computed.NormalizedName;
        existing.Quantity = computed.Quantity;
        existing.Unit = computed.Unit;
        existing.UnitGroup = computed.UnitGroup;
        existing.ProductLine = computed.ProductLine;
        existing.SourceTags = computed.SourceTags;
        existing.UpdatedAt = now;
    }

    private async Task<AggregationResult> LoadPersistedAggregationResult(Guid weekId)
    {
        var persistedItems = await db.AggregatedItems
            .AsNoTracking()
            .Where(i => i.WeeklyPlanId == weekId)
            .ToListAsync();

        var storeIds = persistedItems
            .Select(i => i.StoreId)
            .Where(id => id.HasValue)
            .Select(id => id!.Value)
            .Distinct()
            .ToList();

        var storeNamesById = await db.Stores
            .AsNoTracking()
            .Where(s => storeIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id, s => s.Name);

        var stores = persistedItems
            .GroupBy(i => new
            {
                i.StoreId,
                StoreName = i.StoreId.HasValue && storeNamesById.TryGetValue(i.StoreId.Value, out var storeName)
                    ? storeName
                    : UnassignedStoreName
            })
            .OrderBy(g => g.Key.StoreId is null ? 1 : 0)
            .ThenBy(g => g.Key.StoreName)
            .Select(g => new AggregatedStoreGroup(
                g.Key.StoreId,
                g.Key.StoreName,
                g.OrderBy(i => i.Name)
                    .ThenBy(i => i.ProductLine)
                    .ThenBy(i => i.Unit)
                    .Select(i => new ComputedAggregatedItem(
                        i.Name,
                        i.Quantity,
                        i.Unit,
                        i.ProductLine,
                        i.NormalizedName,
                        i.UnitGroup,
                        i.SourceTags.ToList()))
                    .ToList()))
            .ToList();

        return new AggregationResult(stores);
    }

    private static SyncKey GetSyncKey(AggregatedItem item)
    {
        return new SyncKey(
            item.WeeklyPlanId,
            item.SuggestedStoreId,
            item.NormalizedName,
            Normalize(item.ProductLine),
            item.UnitGroup);
    }

    private static string Normalize(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? string.Empty
            : value.Trim().ToLowerInvariant();
    }

    private record SyncKey(
        Guid WeeklyPlanId,
        Guid? SuggestedStoreId,
        string NormalizedName,
        string NormalizedProductLine,
        string UnitGroup);
}
