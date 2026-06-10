namespace SimplePrep.Api.Domain;

public class WeeklyPlan : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<WeeklyPlanMeal> Meals { get; set; } = new List<WeeklyPlanMeal>();
    public List<WeeklyPlanList> Lists { get; set; } = new List<WeeklyPlanList>();
    public List<WeeklyPlanQuickAdd> QuickAdds { get; set; } = new List<WeeklyPlanQuickAdd>();
    public List<AggregatedItem> AggregatedItems { get; set; } = new List<AggregatedItem>();
    public List<Order> Orders { get; set; } = new List<Order>();
}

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

public class WeeklyPlanList
{
    public Guid Id { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public Guid ShoppingListId { get; set; }

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
    public ShoppingList ShoppingList { get; set; } = null!;
}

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
