namespace SimplePrep.Api.Dtos;

// The "cart" is derived, not stored: per store, the checked items that have not
// yet been covered by a placed order (Submitted/Completed). It is recomputed on
// every read rather than persisted as draft order rows.
public record WeeklyCartResponse(List<CartStoreResponse> Stores);

public record CartStoreResponse(
    Guid? StoreId,
    string StoreName,
    List<CartItemResponse> Items);

public record CartItemResponse(
    Guid AggregatedItemId,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride,
    List<string> SourceTags);
