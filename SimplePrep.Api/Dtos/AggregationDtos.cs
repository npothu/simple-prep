namespace SimplePrep.Api.Dtos;

public record AggregatedListResponse(
    List<AggregatedStoreGroupResponse> Stores);

public record AggregatedStoreGroupResponse(
    Guid? StoreId,
    string StoreName,
    List<AggregatedItemResponse> Items);

public record AggregatedItemResponse(
    Guid Id,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride,
    bool IsChecked,
    Guid? SuggestedStoreId,
    string? SuggestedStoreName,
    List<string> SourceTags);

public record UpdateAggregatedItemRequest(
    decimal Quantity,
    string Unit,
    Guid? StoreId,
    string? ProductNameOverride,
    bool IsChecked);

public record UpdateAggregatedItemResponse(
    decimal Quantity,
    string Unit,
    Guid? StoreId,
    string? ProductNameOverride,
    bool IsChecked);
