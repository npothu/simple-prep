namespace SimplePrep.Api.Domain;

public class WeeklyPlanMeal
{
    public Guid Id { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public Guid RecipeId { get; set; }
    public decimal ServingMultiplier { get; set; }
    public Guid DefaultStoreId { get; set; }

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public Recipe Recipe { get; set; } = null!;
    public Store DefaultStore { get; set; } = null!;
}
