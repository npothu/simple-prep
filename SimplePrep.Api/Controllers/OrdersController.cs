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
    private readonly AppDbContext db;

    public OrdersController(AppDbContext _db)
    {
        db = _db;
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

    [HttpGet("{id:guid}/export/json")]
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

    // [HttpPost("api/orders/{id:guid}/cart-handoff")]
    // public async Task<ActionResult<OrderJsonExportResponse>> CartHandoff(Guid id)
    // {

    // }



    /* Helpers */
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
            order.CreatedAt,
            order.UpdatedAt,
            items);
    }
}
