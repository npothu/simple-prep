namespace SimplePrep.Api.Domain;

public class RecipeStep
{
    public Guid Id { get; set; }
    public int SortOrder { get; set; }
    public required string Content { get; set; }
    public Guid RecipeId { get; set; }

    public Recipe Recipe { get; set; } = null!;
}