namespace SimplePrep.Api.Domain;

public class Order : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public Guid? StoreId { get; set; }
    public OrderStatus Status { get; set; } = OrderStatus.Draft;
    public decimal? TotalCost { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<OrderItem> Items { get; set; } = new List<OrderItem>();

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public Store? Store { get; set; }
}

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

public enum OrderStatus
{
    Draft,
    Submitted,
    Completed,
    Cancelled
}
