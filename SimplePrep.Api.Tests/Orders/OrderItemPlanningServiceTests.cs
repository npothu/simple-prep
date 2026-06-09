using SimplePrep.Api.Domain;
using SimplePrep.Api.Services.Orders;
using Xunit;

namespace SimplePrep.Api.Tests.Orders;

public class OrderItemPlanningServiceTests
{
    [Fact]
    public void GetRemainingItems_SubtractsCompletedOrderQuantity()
    {
        var aggregatedItemId = Guid.NewGuid();
        var sourceItem = AggregatedItem(aggregatedItemId, quantity: 5);
        var completedOrderItem = OrderItem(aggregatedItemId, quantity: 2);

        var remaining = OrderItemPlanningService.GetRemainingItems(
            [sourceItem],
            [completedOrderItem]);

        var item = Assert.Single(remaining);
        Assert.Equal(sourceItem, item.Source);
        Assert.Equal(3, item.RemainingQuantity);
    }

    [Fact]
    public void GetRemainingItems_ExcludesItemsAlreadyFullyCapturedByCompletedOrders()
    {
        var aggregatedItemId = Guid.NewGuid();
        var sourceItem = AggregatedItem(aggregatedItemId, quantity: 2);
        var completedOrderItem = OrderItem(aggregatedItemId, quantity: 2);

        var remaining = OrderItemPlanningService.GetRemainingItems(
            [sourceItem],
            [completedOrderItem]);

        Assert.Empty(remaining);
    }

    private static AggregatedItem AggregatedItem(Guid id, decimal quantity)
    {
        return new AggregatedItem
        {
            Id = id,
            WeeklyPlanId = Guid.NewGuid(),
            StoreId = Guid.NewGuid(),
            SuggestedStoreId = Guid.NewGuid(),
            Name = "Peppers",
            NormalizedName = "peppers",
            Quantity = quantity,
            Unit = "each",
            UnitGroup = "count",
            IsChecked = true,
            SourceTags = ["Recipe"],
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };
    }

    private static OrderItem OrderItem(Guid sourceAggregatedItemId, decimal quantity)
    {
        return new OrderItem
        {
            Id = Guid.NewGuid(),
            OrderId = Guid.NewGuid(),
            SourceAggregatedItemId = sourceAggregatedItemId,
            Name = "Peppers",
            Quantity = quantity,
            Unit = "each",
            SourceTags = ["Recipe"],
            SortOrder = 0
        };
    }
}
