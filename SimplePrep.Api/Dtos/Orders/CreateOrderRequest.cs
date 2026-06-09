namespace SimplePrep.Api.Dtos;

// Status selects how the order is placed: "Submitted" (sent to a store, awaiting
// confirmation) or "Completed" (already ordered). Defaults to Completed. Draft is
// not a persisted state anymore — an unplaced cart is derived, not stored.
public record CreateOrderRequest(Guid? StoreId, string? Status = null);
