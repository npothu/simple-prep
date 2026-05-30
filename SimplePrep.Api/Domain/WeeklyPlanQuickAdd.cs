namespace SimplePrep.Api.Domain;

public class WeeklyPlanQuickAdd
{
    public Guid Id { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public required string Name { get; set; }
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }
    public string? ProductLine { get; set; }
    public Guid StoreId { get; set; }

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public Store Store { get; set; } = null!;
}
