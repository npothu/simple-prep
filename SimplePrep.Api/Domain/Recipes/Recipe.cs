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

public class RecipeIngredient
{
    public Guid Id { get; set; }
    public Guid RecipeId { get; set; }
    public required string Name { get; set; }
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }
    public string? ProductLine { get; set; }
    public int SortOrder { get; set; }

    public Recipe Recipe { get; set; } = null!;
}

public class RecipeStep
{
    public Guid Id { get; set; }
    public int SortOrder { get; set; }
    public required string Content { get; set; }
    public Guid RecipeId { get; set; }

    public Recipe Recipe { get; set; } = null!;
}
