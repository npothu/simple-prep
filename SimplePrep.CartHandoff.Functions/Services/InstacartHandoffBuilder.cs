using System.Net.Http.Json;
using System.Text.Json;

using SimplePrep.CartHandoff.Functions.Dtos;

namespace SimplePrep.CartHandoff.Functions.Services;

public class InstacartHandoffBuilder : ICartHandoffBuilder
{
    private static readonly HttpClient HttpClient = new();

    public async Task<CartHandoffResponse> BuildAsync(CartHandoffRequest request, CancellationToken cancellationToken)
    {
        var proxyUrl = GetRequiredSetting("InstacartProxyUrl");
        var proxySecret = GetRequiredSetting("InstacartProxySecret");
        var pluginVersion = GetRequiredSetting("InstacartPluginVersion");
        var siteUrl = GetRequiredSetting("InstacartSiteUrl");

        var payload = new
        {
            link_type = "shopping_list",
            title = request.Title,
            line_items = request.Items.Select(item => new
            {
                name = item.Name,
                quantity = item.Quantity,
                unit = item.Unit
            }).ToList(),
            landing_page_configuration = new
            {
                partner_linkback_url = request.LinkbackUrl?.ToString() ?? siteUrl,
                enable_pantry_items = true
            }
        };

        using var httpRequest = new HttpRequestMessage(HttpMethod.Post, proxyUrl)
        {
            Content = JsonContent.Create(payload)
        };

        httpRequest.Headers.Accept.ParseAdd("application/json");
        httpRequest.Headers.Add("X-Instacart-Type", "shopping_list");
        httpRequest.Headers.Add("X-Plugin-Version", pluginVersion);
        httpRequest.Headers.Add("X-Site-URL", siteUrl);
        httpRequest.Headers.Add("X-Proxy-Secret", proxySecret);

        using var httpResponse = await HttpClient.SendAsync(httpRequest, cancellationToken);
        var responseText = await httpResponse.Content.ReadAsStringAsync(cancellationToken);

        if (!httpResponse.IsSuccessStatusCode)
        {
            throw new InvalidOperationException(
                $"Instacart proxy returned {(int)httpResponse.StatusCode}: {responseText}");
        }

        var proxyResponse = JsonSerializer.Deserialize<InstacartProxyResponse>(
            responseText,
            new JsonSerializerOptions { PropertyNameCaseInsensitive = true });

        if (string.IsNullOrWhiteSpace(proxyResponse?.ProductsLinkUrl))
            throw new InvalidOperationException("Instacart proxy response did not include products_link_url.");

        return new CartHandoffResponse(
            request.Platform,
            "RedirectUrl",
            new Uri(proxyResponse.ProductsLinkUrl),
            null,
            null,
            null);
    }

    public bool CanHandle(string platform)
    {
        return string.Equals(platform, "Instacart", StringComparison.OrdinalIgnoreCase);
    }

    private static string GetRequiredSetting(string name)
    {
        var value = Environment.GetEnvironmentVariable(name);

        if (string.IsNullOrWhiteSpace(value))
            throw new InvalidOperationException($"Missing required setting: {name}");

        return value;
    }

    private record InstacartProxyResponse(
        [property: System.Text.Json.Serialization.JsonPropertyName("products_link_url")]
        string? ProductsLinkUrl);
}
