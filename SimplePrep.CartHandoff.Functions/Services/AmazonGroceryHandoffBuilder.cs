using System.Text.Json;
using SimplePrep.CartHandoff.Functions.Dtos;
namespace SimplePrep.CartHandoff.Functions.Services;

public class AmazonGroceryHandoffBuilder : ICartHandoffBuilder
{
    public Task<CartHandoffResponse> BuildAsync(CartHandoffRequest request, CancellationToken cancellationToken)
    {
        if (request.StoreConfig is null)
            throw new InvalidOperationException("Amazon cart handoff requires store config.");
        if (string.IsNullOrWhiteSpace(request.StoreConfig.Brand) || string.IsNullOrWhiteSpace(request.StoreConfig.AlmBrandId))
        {
            throw new InvalidOperationException("Invalid Store Config: Brand or AlmBrandId is null");
        }

        var ingredientsJson = JsonSerializer.Serialize(new
        {
            ingredients = request.Items.Select(item => new
            {
                name = item.Name,
                quantity = item.Quantity,
                unit = item.Unit
            })
        });

        var fields = new Dictionary<string, string>
        {
            ["brand"] = request.StoreConfig.Brand,
            ["almBrandId"] = request.StoreConfig.AlmBrandId,
            ["ingredients"] = ingredientsJson
        };

        return Task.FromResult(new CartHandoffResponse(
            request.Platform,
            "FormPost",
            null,
            "POST",
            new Uri("https://www.amazon.com/afx/ingredients/landing"),
            fields
        ));
    }

    public bool CanHandle(string platform)
    {
        return string.Equals(platform, "AmazonFresh", StringComparison.OrdinalIgnoreCase)
            || string.Equals(platform, "AmazonWholefoods", StringComparison.OrdinalIgnoreCase);
    }
}
