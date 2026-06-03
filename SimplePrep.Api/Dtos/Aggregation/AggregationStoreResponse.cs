namespace SimplePrep.Api.Dtos;

public record AggregatedListResponse(
    List<AggregatedStoreGroupResponse> Stores);

public record AggregatedStoreGroupResponse(
    Guid? StoreId,
    string StoreName,
    List<AggregatedItemResponse> Items);
