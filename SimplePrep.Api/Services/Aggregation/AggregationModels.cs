namespace SimplePrep.Api.Services.Aggregation;

public record AggregationInput(
    List<AggregationLineInput> Lines);

public record AggregationLineInput(
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    Guid? StoreId,
    string StoreName,
    string SourceTag);

public record AggregationResult(
    List<AggregatedStoreGroup> Stores);

public record AggregatedStoreGroup(
    Guid? StoreId,
    string StoreName,
    List<ComputedAggregatedItem> Items);

public record ComputedAggregatedItem(
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string NormalizedName,
    string UnitGroup,
    List<string> SourceTags);
