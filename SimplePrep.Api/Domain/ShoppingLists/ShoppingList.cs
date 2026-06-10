namespace SimplePrep.Api.Domain;

public class ShoppingList : IUserOwned
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public required string Name { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    public List<ShoppingListItem> Items { get; set; } = new List<ShoppingListItem>();

}

public class ShoppingListItem
{
    public Guid Id { get; set; }
    public Guid ShoppingListId { get; set; }
    public required string Name { get; set; }
    public decimal Quantity { get; set; }
    public required string Unit { get; set; }
    public string? ProductLine { get; set; }
    public int SortOrder { get; set; }
    public ShoppingList ShoppingList { get; set; } = null!;
}
