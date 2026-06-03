namespace SimplePrep.Api.Dtos;

public record UpdateAggregatedItemRequest(
    decimal Quantity,
    string Unit,
    Guid? StoreId,
    string? ProductNameOverride,
    bool IsChecked
);