using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Services.Orders;

public static class OrderItemPlanningService
{
    public static List<PendingOrderItem> GetRemainingItems(
        IEnumerable<AggregatedItem> sourceItems,
        IEnumerable<OrderItem> completedOrderItems)
    {
        var completedQuantities = completedOrderItems
            .GroupBy(i => new CompletedItemKey(i.SourceAggregatedItemId, i.Unit))
            .ToDictionary(g => g.Key, g => g.Sum(i => i.Quantity));

        return sourceItems
            .Select(item =>
            {
                var completedQuantity = completedQuantities.GetValueOrDefault(
                    new CompletedItemKey(item.Id, item.Unit));
                var remainingQuantity = item.Quantity - completedQuantity;

                return new PendingOrderItem(item, remainingQuantity);
            })
            .Where(item => item.RemainingQuantity > 0)
            .ToList();
    }

    private record CompletedItemKey(Guid SourceAggregatedItemId, string Unit);
}

public record PendingOrderItem(AggregatedItem Source, decimal RemainingQuantity);
