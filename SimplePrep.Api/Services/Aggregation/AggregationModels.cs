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
    List<AggregatedItem> Items);

public record AggregatedItem(
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    List<string> SourceTags);
