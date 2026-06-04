namespace SimplePrep.CartHandoff.Functions.Dtos;

// Retained temporarily during the cart-handoff setup; the request now carries Items directly.
public record CartItemsListRequest(List<CartItemRequest> Items);
