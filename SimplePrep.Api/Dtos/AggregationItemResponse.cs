namespace SimplePrep.Api.Dtos;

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
