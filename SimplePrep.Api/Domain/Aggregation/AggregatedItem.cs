namespace SimplePrep.Api.Domain;

public class AggregatedItem : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public Guid? StoreId { get; set; }
    public Guid? SuggestedStoreId { get; set; }
    public required string Name { get; set; }
    public required string NormalizedName { get; set; }
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }
    public required string UnitGroup { get; set; }
    public string? ProductLine { get; set; }
    public string? ProductNameOverride { get; set; }
    public bool IsChecked { get; set; } = true;
    public string[] SourceTags { get; set; } = [];
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public Store? Store { get; set; }
    public Store? SuggestedStore { get; set; }
}
