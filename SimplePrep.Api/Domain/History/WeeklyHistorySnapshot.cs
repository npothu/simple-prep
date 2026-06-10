namespace SimplePrep.Api.Domain;

public class WeeklyHistorySnapshot : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public Guid WeeklyPlanId { get; set; }
    public DateOnly WeekStartDate { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public WeeklyHistorySnapshotData Data { get; set; } = null!;

    public WeeklyPlan WeeklyPlan { get; set; } = null!;
}

public record WeeklyHistorySnapshotData(
    List<HistoryMealSnapshot> Meals,
    List<HistoryListSnapshot> Lists,
    List<HistoryQuickAddSnapshot> QuickAdds,
    List<HistoryOrderSnapshot> Orders);

public record HistoryMealSnapshot(
    Guid MealId,
    Guid RecipeId,
    string RecipeTitle,
    decimal ServingMultiplier,
    int Servings,
    Guid DefaultStoreId,
    string DefaultStoreName);

public record HistoryListSnapshot(
    Guid PlanListId,
    Guid ShoppingListId,
    string ShoppingListName);

public record HistoryQuickAddSnapshot(
    Guid QuickAddId,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    Guid StoreId,
    string StoreName);

public record HistoryOrderSnapshot(
    Guid OrderId,
    Guid? StoreId,
    string StoreName,
    string Status,
    decimal? TotalCost,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    List<HistoryOrderItemSnapshot> Items);

public record HistoryOrderItemSnapshot(
    Guid OrderItemId,
    Guid SourceAggregatedItemId,
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    string? ProductNameOverride,
    List<string> SourceTags,
    int SortOrder);
