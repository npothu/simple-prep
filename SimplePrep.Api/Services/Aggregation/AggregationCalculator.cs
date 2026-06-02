namespace SimplePrep.Api.Services.Aggregation;

public interface IAggregationCalculator
{
    AggregationResult Aggregate(AggregationInput input);
}

public class AggregationCalculator : IAggregationCalculator
{
    private static readonly Dictionary<string, UnitDefinition> Units = new(StringComparer.OrdinalIgnoreCase)
    {
        ["tsp"] = new("volume", "tsp", 4.929m),
        ["teaspoon"] = new("volume", "tsp", 4.929m),
        ["teaspoons"] = new("volume", "tsp", 4.929m),
        ["tbsp"] = new("volume", "tbsp", 14.787m),
        ["tablespoon"] = new("volume", "tbsp", 14.787m),
        ["tablespoons"] = new("volume", "tbsp", 14.787m),
        ["fl oz"] = new("volume", "fl oz", 29.574m),
        ["fluid ounce"] = new("volume", "fl oz", 29.574m),
        ["fluid ounces"] = new("volume", "fl oz", 29.574m),
        ["cup"] = new("volume", "cup", 236.588m),
        ["cups"] = new("volume", "cup", 236.588m),
        ["pint"] = new("volume", "pint", 473.176m),
        ["pints"] = new("volume", "pint", 473.176m),
        ["quart"] = new("volume", "quart", 946.353m),
        ["quarts"] = new("volume", "quart", 946.353m),
        ["gallon"] = new("volume", "gallon", 3785.41m),
        ["gallons"] = new("volume", "gallon", 3785.41m),
        ["ml"] = new("volume", "ml", 1m),
        ["milliliter"] = new("volume", "ml", 1m),
        ["milliliters"] = new("volume", "ml", 1m),
        ["liter"] = new("volume", "liter", 1000m),
        ["liters"] = new("volume", "liter", 1000m),
        ["l"] = new("volume", "liter", 1000m),

        ["oz"] = new("weight", "oz", 28.3495m),
        ["ounce"] = new("weight", "oz", 28.3495m),
        ["ounces"] = new("weight", "oz", 28.3495m),
        ["lb"] = new("weight", "lb", 453.592m),
        ["lbs"] = new("weight", "lb", 453.592m),
        ["pound"] = new("weight", "lb", 453.592m),
        ["pounds"] = new("weight", "lb", 453.592m),
        ["g"] = new("weight", "g", 1m),
        ["gram"] = new("weight", "g", 1m),
        ["grams"] = new("weight", "g", 1m),
        ["kg"] = new("weight", "kg", 1000m),
        ["kilogram"] = new("weight", "kg", 1000m),
        ["kilograms"] = new("weight", "kg", 1000m),

        ["each"] = new("count", "each", 1m),
        ["ea"] = new("count", "each", 1m),
        ["dozen"] = new("count", "dozen", 12m),
        ["doz"] = new("count", "dozen", 12m)
    };

    public AggregationResult Aggregate(AggregationInput input)
    {
        var groupedLines = input.Lines
            .Where(line => !string.IsNullOrWhiteSpace(line.Name))
            .Select(ToWorkingLine)
            .GroupBy(line => new MergeKey(
                line.StoreId,
                Normalize(line.StoreName),
                Normalize(line.Name),
                Normalize(line.ProductLine),
                line.Unit.Group));

        var itemsByStore = new Dictionary<StoreKey, List<ComputedAggregatedItem>>();

        foreach (var group in groupedLines)
        {
            var lines = group.ToList();
            var outputUnit = ChooseOutputUnit(lines);
            var totalBaseQuantity = lines.Sum(line => line.BaseQuantity);
            var outputQuantity = Math.Round(totalBaseQuantity / outputUnit.ToBaseFactor, 3);
            var firstLine = lines[0];

            var item = new ComputedAggregatedItem(
                firstLine.Name,
                outputQuantity,
                outputUnit.CanonicalName,
                firstLine.ProductLine,
                group.Key.Name,
                group.Key.UnitGroup,
                lines.Select(line => line.SourceTag)
                    .Where(source => !string.IsNullOrWhiteSpace(source))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .OrderBy(source => source)
                    .ToList());

            var storeKey = new StoreKey(firstLine.StoreId, firstLine.StoreName);
            if (!itemsByStore.TryGetValue(storeKey, out var storeItems))
            {
                storeItems = new List<ComputedAggregatedItem>();
                itemsByStore[storeKey] = storeItems;
            }

            storeItems.Add(item);
        }

        var stores = itemsByStore
            .OrderBy(pair => pair.Key.StoreId is null ? 1 : 0)
            .ThenBy(pair => pair.Key.StoreName)
            .Select(pair => new AggregatedStoreGroup(
                pair.Key.StoreId,
                pair.Key.StoreName,
                pair.Value
                    .OrderBy(item => item.Name)
                    .ThenBy(item => item.ProductLine)
                    .ThenBy(item => item.Unit)
                    .ToList()))
            .ToList();

        return new AggregationResult(stores);
    }

    private static WorkingLine ToWorkingLine(AggregationLineInput line)
    {
        var unit = ResolveUnit(line.Unit);
        var name = line.Name.Trim();
        var productLine = string.IsNullOrWhiteSpace(line.ProductLine)
            ? null
            : line.ProductLine.Trim();

        return new WorkingLine(
            name,
            line.Quantity * unit.ToBaseFactor,
            unit,
            productLine,
            line.StoreId,
            string.IsNullOrWhiteSpace(line.StoreName) ? "Unassigned" : line.StoreName.Trim(),
            line.SourceTag.Trim());
    }

    private static UnitDefinition ResolveUnit(string unit)
    {
        var normalizedUnit = Normalize(unit);

        if (Units.TryGetValue(normalizedUnit, out var knownUnit))
            return knownUnit;

        return new UnitDefinition($"unit:{normalizedUnit}", unit.Trim(), 1m);
    }

    private static UnitDefinition ChooseOutputUnit(List<WorkingLine> lines)
    {
        return lines
            .Select(line => line.Unit)
            .OrderByDescending(unit => unit.ToBaseFactor)
            .ThenBy(unit => unit.CanonicalName)
            .First();
    }

    private static string Normalize(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? string.Empty
            : value.Trim().ToLowerInvariant();
    }

    private record UnitDefinition(string Group, string CanonicalName, decimal ToBaseFactor);

    private record WorkingLine(
        string Name,
        decimal BaseQuantity,
        UnitDefinition Unit,
        string? ProductLine,
        Guid? StoreId,
        string StoreName,
        string SourceTag);

    private record MergeKey(
        Guid? StoreId,
        string StoreName,
        string Name,
        string ProductLine,
        string UnitGroup);

    private record StoreKey(Guid? StoreId, string StoreName);
}
