using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;

namespace SimplePrep.Api.Services.Aggregation;

public interface IPersistedAggregationService
{
    Task<AggregatedListResponse?> GetAggregationAsync(Guid weekId);
    Task<AggregatedListResponse?> SyncAggregationAsync(Guid weekId);
}

public class PersistedAggregationService : IPersistedAggregationService
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly AppDbContext db;
    private readonly IWeeklyAggregationService weeklyAggregationService;

    public PersistedAggregationService(AppDbContext _db, IWeeklyAggregationService _weeklyAggregationService)
    {
        db = _db;
        weeklyAggregationService = _weeklyAggregationService;
    }

    public async Task<AggregatedListResponse?> GetAggregationAsync(Guid weekId)
    {
        var weekExists = await db.WeeklyPlans.AnyAsync(w => w.Id == weekId);
        if (!weekExists)
            return null;

        return await LoadPersistedAggregationResult(weekId);
    }

    public async Task<AggregatedListResponse?> SyncAggregationAsync(Guid weekId)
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

    private async Task<AggregatedListResponse> LoadPersistedAggregationResult(Guid weekId)
    {
        var persistedItems = await db.AggregatedItems
            .AsNoTracking()
            .Where(i => i.WeeklyPlanId == weekId)
            .ToListAsync();

        var storeIds = persistedItems
            .SelectMany(i => new[] { i.StoreId, i.SuggestedStoreId })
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
                StoreName = GetStoreName(i.StoreId, storeNamesById)
            })
            .OrderBy(g => g.Key.StoreId is null ? 1 : 0)
            .ThenBy(g => g.Key.StoreName)
            .Select(g => new AggregatedStoreGroupResponse(
                g.Key.StoreId,
                g.Key.StoreName,
                g.OrderBy(i => i.Name)
                    .ThenBy(i => i.ProductLine)
                    .ThenBy(i => i.Unit)
                    .Select(i => new AggregatedItemResponse(
                        i.Id,
                        i.Name,
                        i.Quantity,
                        i.Unit,
                        i.ProductLine,
                        i.ProductNameOverride,
                        i.IsChecked,
                        i.SuggestedStoreId,
                        GetStoreName(i.SuggestedStoreId, storeNamesById),
                        i.SourceTags.ToList()))
                    .ToList()))
            .ToList();

        return new AggregatedListResponse(stores);
    }

    private static string GetStoreName(Guid? storeId, Dictionary<Guid, string> storeNamesById)
    {
        return storeId.HasValue && storeNamesById.TryGetValue(storeId.Value, out var storeName)
            ? storeName
            : UnassignedStoreName;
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
