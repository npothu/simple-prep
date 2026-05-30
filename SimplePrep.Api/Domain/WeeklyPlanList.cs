namespace SimplePrep.Api.Domain;

public class WeeklyPlanList
{
    public Guid Id { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public Guid ShoppingListId { get; set; }

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public ShoppingList ShoppingList { get; set; } = null!;
}
