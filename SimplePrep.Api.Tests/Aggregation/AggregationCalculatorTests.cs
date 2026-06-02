using SimplePrep.Api.Services.Aggregation;
using Xunit;

namespace SimplePrep.Api.Tests.Aggregation;

public class AggregationCalculatorTests
{
    private static readonly Guid KrogerId = Guid.Parse("39cb6ce8-7b74-4a12-a13e-6066dcfa863f");
    private static readonly Guid FreshId = Guid.Parse("8e69be87-2227-4abf-bf38-64e2d63f724a");
    private readonly AggregationCalculator calculator = new();

    [Fact]
    public void Aggregate_MergesCompatibleWeightUnits()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("chicken", 1, "lb", KrogerId, "Kroger", "Recipe A"),
            Line("chicken", 8, "oz", KrogerId, "Kroger", "Recipe B")
        ]));

        var item = SingleItem(result);

        Assert.Equal("chicken", item.Name);
        Assert.Equal(1.5m, item.Quantity);
        Assert.Equal("lb", item.Unit);
        Assert.Equal(new[] { "Recipe A", "Recipe B" }, item.SourceTags);
    }

    [Fact]
    public void Aggregate_MergesCompatibleVolumeUnits()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("milk", 1, "cup", KrogerId, "Kroger", "Recipe A"),
            Line("milk", 2, "tbsp", KrogerId, "Kroger", "Recipe B")
        ]));

        var item = SingleItem(result);

        Assert.Equal(1.125m, item.Quantity);
        Assert.Equal("cup", item.Unit);
    }

    [Fact]
    public void Aggregate_MergesCountUnits()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("eggs", 1, "dozen", KrogerId, "Kroger", "Recipe A"),
            Line("eggs", 3, "each", KrogerId, "Kroger", "Recipe B")
        ]));

        var item = SingleItem(result);

        Assert.Equal(1.25m, item.Quantity);
        Assert.Equal("dozen", item.Unit);
    }

    [Fact]
    public void Aggregate_DoesNotMergeDifferentProductLines()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("pasta", 1, "box", KrogerId, "Kroger", "Recipe A", "Barilla"),
            Line("pasta", 1, "box", KrogerId, "Kroger", "Recipe B", "De Cecco")
        ]));

        var items = result.Stores.Single().Items;

        Assert.Equal(2, items.Count);
        Assert.Contains(items, item => item.ProductLine == "Barilla");
        Assert.Contains(items, item => item.ProductLine == "De Cecco");
    }

    [Fact]
    public void Aggregate_DoesNotMergeIncompatibleUnits()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("flour", 1, "cup", KrogerId, "Kroger", "Recipe A"),
            Line("flour", 8, "oz", KrogerId, "Kroger", "Recipe B")
        ]));

        Assert.Equal(2, result.Stores.Single().Items.Count);
    }

    [Fact]
    public void Aggregate_MergesUnknownUnitsOnlyWhenSameUnit()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("beans", 2, "can", KrogerId, "Kroger", "Recipe A"),
            Line("beans", 1, "can", KrogerId, "Kroger", "Recipe B"),
            Line("beans", 1, "bag", KrogerId, "Kroger", "Recipe C")
        ]));

        var items = result.Stores.Single().Items;

        Assert.Equal(2, items.Count);
        Assert.Contains(items, item => item.Unit == "can" && item.Quantity == 3m);
        Assert.Contains(items, item => item.Unit == "bag" && item.Quantity == 1m);
    }

    [Fact]
    public void Aggregate_DoesNotMergeAcrossStores()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("milk", 1, "gallon", KrogerId, "Kroger", "Recipe A"),
            Line("milk", 1, "gallon", FreshId, "Amazon Fresh", "Recipe B")
        ]));

        Assert.Equal(2, result.Stores.Count);
        Assert.Contains(result.Stores, store => store.StoreId == KrogerId);
        Assert.Contains(result.Stores, store => store.StoreId == FreshId);
    }

    [Fact]
    public void Aggregate_DeduplicatesSourceTags()
    {
        var result = calculator.Aggregate(new AggregationInput([
            Line("rice", 1, "lb", KrogerId, "Kroger", "Chili"),
            Line("rice", 1, "lb", KrogerId, "Kroger", "chili")
        ]));

        var item = SingleItem(result);

        Assert.Single(item.SourceTags);
        Assert.Equal("Chili", item.SourceTags[0]);
    }

    private static AggregationLineInput Line(
        string name,
        decimal quantity,
        string unit,
        Guid? storeId,
        string storeName,
        string source,
        string? productLine = null)
    {
        return new AggregationLineInput(
            name,
            quantity,
            unit,
            productLine,
            storeId,
            storeName,
            source);
    }

    private static ComputedAggregatedItem SingleItem(AggregationResult result)
    {
        return Assert.Single(Assert.Single(result.Stores).Items);
    }
}
