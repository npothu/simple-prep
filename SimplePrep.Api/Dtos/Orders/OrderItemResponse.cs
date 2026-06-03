namespace SimplePrep.Api.Dtos;

public record OrderItemResponse(
    Guid Id,
    Guid SourceAggregatedItemId,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride,
    List<string> SourceTags,
    int SortOrder);
