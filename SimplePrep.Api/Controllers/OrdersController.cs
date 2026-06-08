using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;

namespace SimplePrep.Api.Controllers;

[ApiController]
public class OrdersController : ControllerBase
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly IConfiguration configuration;
    private readonly AppDbContext db;
    private readonly IHttpClientFactory httpClientFactory;

    public OrdersController(AppDbContext _db, IConfiguration _configuration, IHttpClientFactory _httpClientFactory)
    {
        db = _db;
        configuration = _configuration;
        httpClientFactory = _httpClientFactory;
    }

    [HttpGet("api/stores")]
    public async Task<ActionResult<List<StoreResponse>>> GetStores()
    {
        var stores = await db.Stores.AsNoTracking().Select(s => new StoreResponse(s.Id, s.Name, s.Platform)).ToListAsync();
        return stores;
    }

    [HttpGet("api/orders")]
    public async Task<ActionResult<List<OrderSummaryResponse>>> Get()
    {
        var orders = await db.Orders
            .AsNoTracking()
            .Include(o => o.WeeklyPlan)
            .Include(o => o.Store)
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new OrderSummaryResponse(
                o.Id,
                o.WeeklyPlanId,
                o.WeeklyPlan.WeekStartDate,
                o.StoreId,
                o.Store == null ? UnassignedStoreName : o.Store.Name,
                o.Status.ToString(),
                o.TotalCost,
                o.CreatedAt,
                o.UpdatedAt,
                o.Items.Count))
            .ToListAsync();

        return Ok(orders);
    }

    [HttpGet("api/orders/{id:guid}")]
    public async Task<ActionResult<OrderResponse>> GetById(Guid id)
    {
        var order = await LoadOrderDetailsQuery()
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        return Ok(MapOrder(order));
    }

    [HttpPost("api/weeks/{weekId:guid}/orders")]
    public async Task<ActionResult<OrderResponse>> CreateForWeek(Guid weekId, [FromBody] CreateOrderRequest request)
    {
        var weekExists = await db.WeeklyPlans.AnyAsync(w => w.Id == weekId);
        if (!weekExists)
            return NotFound();

        if (request.StoreId is Guid storeId)
        {
            var storeExists = await db.Stores.AnyAsync(s => s.Id == storeId);
            if (!storeExists)
                return BadRequest("StoreId does not refer to an existing store.");
        }

        var existingOrderExists = await db.Orders
            .AnyAsync(o => o.WeeklyPlanId == weekId && o.StoreId == request.StoreId);

        if (existingOrderExists)
            return Conflict("An order already exists for this week and store group.");

        var sourceItems = await db.AggregatedItems
            .AsNoTracking()
            .Where(i => i.WeeklyPlanId == weekId && i.StoreId == request.StoreId && i.IsChecked)
            .OrderBy(i => i.Name)
            .ThenBy(i => i.ProductLine)
            .ThenBy(i => i.Unit)
            .ToListAsync();

        if (sourceItems.Count == 0)
            return Conflict("No checked aggregated items exist for this week and store group.");

        var now = DateTime.UtcNow;
        var order = new Order
        {
            Id = Guid.NewGuid(),
            WeeklyPlanId = weekId,
            StoreId = request.StoreId,
            Status = OrderStatus.Draft,
            CreatedAt = now,
            UpdatedAt = now,
            Items = sourceItems.Select((item, index) => new OrderItem
            {
                Id = Guid.NewGuid(),
                SourceAggregatedItemId = item.Id,
                Name = item.Name,
                Quantity = item.Quantity,
                Unit = item.Unit,
                ProductLine = item.ProductLine,
                ProductNameOverride = item.ProductNameOverride,
                SourceTags = item.SourceTags,
                SortOrder = index
            }).ToList()
        };

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        var createdOrder = await LoadOrderDetailsQuery()
            .AsNoTracking()
            .FirstAsync(o => o.Id == order.Id);

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, MapOrder(createdOrder));
    }

    [HttpPatch("api/orders/{id:guid}/status")]
    public async Task<ActionResult<OrderResponse>> UpdateStatus(Guid id, [FromBody] UpdateOrderStatusRequest request)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var status))
            return BadRequest("Status must be one of: Draft, Submitted, Completed, Cancelled.");

        var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == id);
        if (order is null)
            return NotFound();

        order.Status = status;
        order.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        var updatedOrder = await LoadOrderDetailsQuery()
            .AsNoTracking()
            .FirstAsync(o => o.Id == id);

        return Ok(MapOrder(updatedOrder));
    }

    [HttpPatch("api/orders/{id:guid}/cost")]
    public async Task<ActionResult<OrderResponse>> UpdateCost(Guid id, [FromBody] UpdateOrderCostRequest request)
    {
        if (request.TotalCost is decimal totalCost && totalCost < 0)
            return BadRequest("TotalCost must be null or greater than or equal to zero.");

        var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == id);
        if (order is null)
            return NotFound();

        order.TotalCost = request.TotalCost;
        order.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        var updatedOrder = await LoadOrderDetailsQuery()
            .AsNoTracking()
            .FirstAsync(o => o.Id == id);

        return Ok(MapOrder(updatedOrder));
    }

    [HttpGet("api/orders/{id:guid}/export/json")]
    public async Task<ActionResult<OrderJsonExportResponse>> ExportJson(Guid id)
    {
        var order = await db.Orders
            .AsNoTracking()
            .Include(o => o.Store)
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        var response = new OrderJsonExportResponse(
            order.Id,
            order.WeeklyPlanId,
            order.StoreId,
            order.Store?.Name ?? "Unassigned",
            order.Status.ToString(),
            order.CreatedAt,
            order.Items
            .OrderBy(i => i.Name)
            .Select(i => new OrderJsonExportItemResponse(
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.ProductNameOverride))
            .ToList());

        return Ok(response);
    }

    [HttpPost("api/orders/{id:guid}/cart-handoff")]
    public async Task<ActionResult<CartHandoffResponse>> CartHandoff(Guid id)
    {
        var order = await LoadOrderDetailsQuery()
                    .AsNoTracking()
                    .FirstOrDefaultAsync(o => o.Id == id);

        if (order is null)
            return NotFound();

        if (order.Store is null)
            return BadRequest("Cart handoff requires an assigned store.");

        if (order.Store.Platform == Platform.AmazonStandard)
            return BadRequest("Amazon Standard cart handoff is deferred because it requires ASINs.");

        var linkbackBaseUrl = configuration["CartHandoff:LinkbackBaseUrl"];
        var functionUrl = configuration["CartHandoff:FunctionUrl"];
        var functionKey = configuration["CartHandoff:FunctionKey"];

        if (string.IsNullOrWhiteSpace(linkbackBaseUrl))
            return Problem("Cart handoff linkback URL is not configured.");

        if (string.IsNullOrWhiteSpace(functionUrl))
            return Problem("Cart handoff Function URL is not configured.");

        if (string.IsNullOrWhiteSpace(functionKey))
            return Problem("Cart handoff Function key is not configured.");

        var linkbackUrl = new Uri(new Uri(linkbackBaseUrl), $"orders/{order.Id}");
        var storeConfig = MapStoreConfig(order.Store.Config);

        var request = new CartHandoffRequest(
            id,
            order.Store.Platform.ToString(),
            order.Store.Name,
            storeConfig,
            $"Simple-Prep Order: {order.Store.Platform}",
            linkbackUrl,
            order.Items
                .OrderBy(i => i.SortOrder)
                .Select(i => new CartItemRequest(
                    i.ProductNameOverride ?? i.Name,
                    i.Quantity,
                    i.Unit))
                .ToList()
        );

        var httpClient = httpClientFactory.CreateClient();
        using var httpRequest = new HttpRequestMessage(HttpMethod.Post, functionUrl)
        {
            Content = JsonContent.Create(request)
        };

        if (!string.IsNullOrWhiteSpace(functionKey))
            httpRequest.Headers.Add("x-functions-key", functionKey);

        using var response = await httpClient.SendAsync(httpRequest);

        if (!response.IsSuccessStatusCode)
        {
            var responseText = await response.Content.ReadAsStringAsync();
            return Problem(
                detail: responseText,
                title: "Cart handoff Function call failed.",
                statusCode: StatusCodes.Status502BadGateway);
        }

        var handoff = await response.Content.ReadFromJsonAsync<CartHandoffResponse>();

        if (handoff is null)
            return Problem("Cart handoff Function returned an empty response.");

        return Ok(handoff);
    }
    /* Helpers */

    private static StoreConfigRequest? MapStoreConfig(StoreConfig? config)
    {
        if (config is null)
            return null;

        if (string.IsNullOrWhiteSpace(config.Brand) || string.IsNullOrWhiteSpace(config.AlmBrandID))
            return null;

        return new StoreConfigRequest(
            config.Brand,
            config.AlmBrandID
        );
    }

    private IQueryable<Order> LoadOrderDetailsQuery()
    {
        return db.Orders
            .Include(o => o.Store)
            .Include(o => o.WeeklyPlan)
            .Include(o => o.Items);
    }

    private static OrderResponse MapOrder(Order order)
    {
        var items = order.Items
            .OrderBy(i => i.SortOrder)
            .Select(i => new OrderItemResponse(
                i.Id,
                i.SourceAggregatedItemId,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.ProductNameOverride,
                i.SourceTags.ToList(),
                i.SortOrder))
            .ToList();

        return new OrderResponse(
            order.Id,
            order.WeeklyPlanId,
            order.StoreId,
            order.Store?.Name ?? UnassignedStoreName,
            order.Status.ToString(),
            order.TotalCost,
            order.CreatedAt,
            order.UpdatedAt,
            items);
    }
}
