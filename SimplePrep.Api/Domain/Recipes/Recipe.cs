namespace SimplePrep.Api.Domain;

public class Recipe : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public required string Title { get; set; }
    public int Servings { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<RecipeIngredient> Ingredients { get; set; } = new List<RecipeIngredient>();
    public List<RecipeStep> Steps { get; set; } = new List<RecipeStep>();
    public string[] Tags { get; set; } = [];
}