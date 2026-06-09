using System.Net.Http.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;
using SimplePrep.Api.Services.History;
using SimplePrep.Api.Services.Orders;

namespace SimplePrep.Api.Controllers;

[ApiController]
public class OrdersController : ControllerBase
{
    private const string UnassignedStoreName = "Unassigned";
    private readonly IConfiguration configuration;
    private readonly AppDbContext db;
    private readonly IWeeklyHistorySnapshotService weeklyHistorySnapshotService;
    private readonly IHttpClientFactory httpClientFactory;

    public OrdersController(
        AppDbContext _db,
        IConfiguration _configuration,
        IHttpClientFactory _httpClientFactory,
        IWeeklyHistorySnapshotService _weeklyHistorySnapshotService)
    {
        db = _db;
        configuration = _configuration;
        httpClientFactory = _httpClientFactory;
        weeklyHistorySnapshotService = _weeklyHistorySnapshotService;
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

    // Places an order (a receipt) for a store from the currently-derived cart.
    // There are no draft rows: the order is created directly as Submitted or
    // Completed, capturing a frozen copy of the remaining items at that moment.
    [HttpPost("api/weeks/{weekId:guid}/orders")]
    public async Task<ActionResult<OrderResponse>> CreateForWeek(Guid weekId, [FromBody] CreateOrderRequest request)
    {
        var weekExists = await db.WeeklyPlans.AnyAsync(w => w.Id == weekId);
        if (!weekExists)
            return NotFound();

        var status = OrderStatus.Completed;
        if (!string.IsNullOrWhiteSpace(request.Status) &&
            !Enum.TryParse(request.Status, ignoreCase: true, out status))
            return BadRequest("Status must be Submitted or Completed.");

        if (status is OrderStatus.Draft or OrderStatus.Cancelled)
            return BadRequest("Orders can only be placed as Submitted or Completed.");

        if (request.StoreId is Guid storeId)
        {
            var storeExists = await db.Stores.AnyAsync(s => s.Id == storeId);
            if (!storeExists)
                return BadRequest("StoreId does not refer to an existing store.");
        }

        var remaining = await GetRemainingItemsForStoreAsync(weekId, request.StoreId);
        if (remaining.Count == 0)
            return Conflict("No checked items remain to order for this store.");

        var now = DateTime.UtcNow;
        var orderId = Guid.NewGuid();
        var order = new Order
        {
            Id = orderId,
            WeeklyPlanId = weekId,
            StoreId = request.StoreId,
            Status = status,
            CreatedAt = now,
            UpdatedAt = now,
            Items = BuildOrderItems(orderId, remaining)
        };

        db.Orders.Add(order);
        await db.SaveChangesAsync();

        if (status == OrderStatus.Completed)
            await weeklyHistorySnapshotService.UpsertSnapshotAsync(weekId);
        else
            await weeklyHistorySnapshotService.UpsertSnapshotIfExistsAsync(weekId);

        var createdOrder = await LoadOrderDetailsQuery()
            .AsNoTracking()
            .FirstAsync(o => o.Id == order.Id);

        return CreatedAtAction(nameof(GetById), new { id = order.Id }, MapOrder(createdOrder));
    }

    // The derived cart: per store, checked items minus what placed orders already cover.
    [HttpGet("api/weeks/{weekId:guid}/cart")]
    public async Task<ActionResult<WeeklyCartResponse>> GetCart(Guid weekId)
    {
        var weekExists = await db.WeeklyPlans.AnyAsync(w => w.Id == weekId);
        if (!weekExists)
            return NotFound();

        var checkedItems = await db.AggregatedItems
            .AsNoTracking()
            .Where(i => i.WeeklyPlanId == weekId && i.IsChecked)
            .ToListAsync();

        var receiptItems = await db.OrderItems
            .AsNoTracking()
            .Include(i => i.Order)
            .Where(i =>
                i.Order.WeeklyPlanId == weekId &&
                i.Order.Status != OrderStatus.Draft &&
                i.Order.Status != OrderStatus.Cancelled)
            .ToListAsync();

        var storeIds = checkedItems
            .Where(i => i.StoreId.HasValue)
            .Select(i => i.StoreId!.Value)
            .Distinct()
            .ToList();

        var storeNamesById = await db.Stores
            .AsNoTracking()
            .Where(s => storeIds.Contains(s.Id))
            .ToDictionaryAsync(s => s.Id, s => s.Name);

        var receiptsByStore = receiptItems
            .GroupBy(i => i.Order.StoreId)
            .ToDictionary(g => g.Key, g => g.ToList());

        var stores = new List<CartStoreResponse>();
        foreach (var group in checkedItems.GroupBy(i => i.StoreId))
        {
            var receipts = receiptsByStore.GetValueOrDefault(group.Key, new List<OrderItem>());
            var remaining = OrderItemPlanningService.GetRemainingItems(group.ToList(), receipts);
            if (remaining.Count == 0)
                continue;

            var storeName = group.Key.HasValue && storeNamesById.TryGetValue(group.Key.Value, out var name)
                ? name
                : UnassignedStoreName;

            stores.Add(new CartStoreResponse(
                group.Key,
                storeName,
                remaining
                    .OrderBy(r => r.Source.Name)
                    .ThenBy(r => r.Source.ProductLine)
                    .Select(r => new CartItemResponse(
                        r.Source.Id,
                        r.Source.Name,
                        r.RemainingQuantity,
                        r.Source.Unit,
                        r.Source.ProductLine,
                        r.Source.ProductNameOverride,
                        r.Source.SourceTags.ToList()))
                    .ToList()));
        }

        return Ok(new WeeklyCartResponse(stores));
    }

    // Deletes an order (receipt). Reopening a placed order deletes it so its items
    // flow back into the derived cart; also used to roll back a failed handoff.
    [HttpDelete("api/orders/{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == id);
        if (order is null)
            return NotFound();

        var weekId = order.WeeklyPlanId;

        await db.OrderItems.Where(i => i.OrderId == id).ExecuteDeleteAsync();
        db.Orders.Remove(order);
        await db.SaveChangesAsync();

        await weeklyHistorySnapshotService.UpsertSnapshotIfExistsAsync(weekId);

        return NoContent();
    }

    // Checked items for a store minus what placed orders (Submitted/Completed)
    // already cover. Shared by cart derivation and order placement.
    private async Task<List<PendingOrderItem>> GetRemainingItemsForStoreAsync(Guid weekId, Guid? storeId)
    {
        var sourceItems = await db.AggregatedItems
            .AsNoTracking()
            .Where(i => i.WeeklyPlanId == weekId && i.StoreId == storeId && i.IsChecked)
            .OrderBy(i => i.Name)
            .ThenBy(i => i.ProductLine)
            .ThenBy(i => i.Unit)
            .ToListAsync();

        var receiptItems = await db.OrderItems
            .AsNoTracking()
            .Where(i =>
                i.Order.WeeklyPlanId == weekId &&
                i.Order.StoreId == storeId &&
                i.Order.Status != OrderStatus.Draft &&
                i.Order.Status != OrderStatus.Cancelled)
            .ToListAsync();

        return OrderItemPlanningService.GetRemainingItems(sourceItems, receiptItems);
    }

    [HttpPatch("api/orders/{id:guid}/status")]
    public async Task<ActionResult<OrderResponse>> UpdateStatus(Guid id, [FromBody] UpdateOrderStatusRequest request)
    {
        if (!Enum.TryParse<OrderStatus>(request.Status, ignoreCase: true, out var status))
            return BadRequest("Status must be one of: Submitted, Completed, Cancelled.");

        // Draft is no longer a persisted state — an unplaced cart is derived.
        // To "reopen" a placed order, DELETE it so its items return to the cart.
        if (status == OrderStatus.Draft)
            return BadRequest("Orders cannot be set back to Draft. Delete the order to return its items to the cart.");

        var order = await db.Orders.FirstOrDefaultAsync(o => o.Id == id);
        if (order is null)
            return NotFound();

        order.Status = status;
        order.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        if (status == OrderStatus.Completed)
            await weeklyHistorySnapshotService.UpsertSnapshotAsync(order.WeeklyPlanId);
        else
            await weeklyHistorySnapshotService.UpsertSnapshotIfExistsAsync(order.WeeklyPlanId);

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

        await weeklyHistorySnapshotService.UpsertSnapshotIfExistsAsync(order.WeeklyPlanId);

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

        if (order.Items.Count == 0)
            return BadRequest("Cart handoff requires at least one item.");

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

    private static List<OrderItem> BuildOrderItems(Guid orderId, List<PendingOrderItem> orderItems)
    {
        return orderItems.Select((item, index) => new OrderItem
        {
            Id = Guid.NewGuid(),
            OrderId = orderId,
            SourceAggregatedItemId = item.Source.Id,
            Name = item.Source.Name,
            Quantity = item.RemainingQuantity,
            Unit = item.Source.Unit,
            ProductLine = item.Source.ProductLine,
            ProductNameOverride = item.Source.ProductNameOverride,
            SourceTags = item.Source.SourceTags,
            SortOrder = index
        }).ToList();
    }
}
