namespace SimplePrep.Api.Dtos;

public record UpdateAggregatedItemResponse(
    decimal Quantity,
    string Unit,
    Guid? StoreId,
    string? ProductNameOverride,
    bool IsChecked
);
