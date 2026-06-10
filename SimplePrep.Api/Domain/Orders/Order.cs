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
