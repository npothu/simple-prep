namespace SimplePrep.Api.Domain;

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
