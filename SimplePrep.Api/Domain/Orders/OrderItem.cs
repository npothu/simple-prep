namespace SimplePrep.Api.Domain;

public class OrderItem
{
    public Guid Id { get; set; }
    public Guid OrderId { get; set; }
    public Guid SourceAggregatedItemId { get; set; }
    public required string Name { get; set; }
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }
    public string? ProductLine { get; set; }
    public string? ProductNameOverride { get; set; }
    public string[] SourceTags { get; set; } = [];
    public int SortOrder { get; set; }

    public Order Order { get; set; } = null!;
}
