namespace SimplePrep.Api.Services.Aggregation;

public static class AggregationSourceTags
{
    public static string MealPrefix(Guid mealId) => FormatPrefix("meal", mealId);

    public static string Meal(Guid mealId, string recipeTitle) => Format("meal", mealId, recipeTitle);

    public static string ListPrefix(Guid weeklyPlanListId) => FormatPrefix("list", weeklyPlanListId);

    public static string List(Guid weeklyPlanListId, string listName) => Format("list", weeklyPlanListId, listName);

    public static string QuickAddPrefix(Guid quickAddId) => FormatPrefix("quick-add", quickAddId);

    public static string QuickAdd(Guid quickAddId, string quickAddName) => Format("quick-add", quickAddId, quickAddName);

    private static string FormatPrefix(string kind, Guid id)
    {
        return $"{kind}:{id}:";
    }

    private static string Format(string kind, Guid id, string label)
    {
        return $"{FormatPrefix(kind, id)}{label.Trim()}";
    }
}
