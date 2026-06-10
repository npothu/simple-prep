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