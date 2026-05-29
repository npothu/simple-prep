using Microsoft.AspNetCore.Mvc;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;
namespace SimplePrep.Api.Controllers;

using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;

[ApiController]
[Route("api/lists")]
public class ShoppingListsController : ControllerBase
{

    private readonly AppDbContext db;

    public ShoppingListsController(AppDbContext _db)
    {
        db = _db;
    }

    [HttpGet]
    public async Task<ActionResult<List<ShoppingListSummaryResponse>>> Get()
    {
        var shoppingLists = await db.ShoppingLists
            .AsNoTracking()
            .OrderBy(shoppingList => shoppingList.Name)
            .Select(shoppingList => new ShoppingListSummaryResponse(
                shoppingList.Id,
                shoppingList.Name,
                shoppingList.CreatedAt,
                shoppingList.UpdatedAt,
                shoppingList.Items.Count
                )).ToListAsync();
        return Ok(shoppingLists);
    }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ShoppingListResponse>> GetById(Guid id)
    {
        var shoppingList = await db.ShoppingLists
            .AsNoTracking()
            .Include(s => s.Items)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (shoppingList is null)
            return NotFound();

        var itemsResponse = shoppingList.Items
            .OrderBy(i => i.SortOrder)
            .Select(i => new ShoppingListItemResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();

        var response = new ShoppingListResponse(
            shoppingList.Id,
            shoppingList.Name,
            shoppingList.CreatedAt,
            shoppingList.UpdatedAt,
            itemsResponse);

        return Ok(response);
    }

    // Create
    [HttpPost]
    public async Task<ActionResult<ShoppingListResponse>> Create([FromBody] CreateShoppingListRequest req)
    {
        var now = DateTime.UtcNow;
        var shoppingList = new ShoppingList
        {
            Id = Guid.NewGuid(),
            Name = req.Name,
            CreatedAt = now,
            UpdatedAt = now,
            Items = new List<ShoppingListItem>()
        };

        foreach (var iDto in req.Items.OrderBy(i => i.SortOrder))
        {
            shoppingList.Items.Add(new ShoppingListItem
            {
                Id = Guid.NewGuid(),
                ShoppingListId = shoppingList.Id,
                Name = iDto.Name,
                Quantity = iDto.Quantity,
                Unit = iDto.Unit,
                ProductLine = iDto.ProductLine,
                SortOrder = iDto.SortOrder
            });
        }

        db.ShoppingLists.Add(shoppingList);
        await db.SaveChangesAsync();

        var shoppingListItemResponses = shoppingList.Items
            .OrderBy(i => i.SortOrder)
            .Select(i => new ShoppingListItemResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder
            )).ToList();

        var response = new ShoppingListResponse(
            shoppingList.Id,
            shoppingList.Name,
            shoppingList.CreatedAt,
            shoppingList.UpdatedAt,
            shoppingListItemResponses
        );

        return CreatedAtAction(nameof(GetById), new { id = shoppingList.Id }, response);
    }

    // Update
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ShoppingListResponse>> Update([FromRoute] Guid id, [FromBody] UpdateShoppingListRequest req)
    {
        var shoppingList = await db.ShoppingLists
            .Include(s => s.Items)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (shoppingList is null)
        {
            return NotFound();
        }

        var itemsById = shoppingList.Items.ToDictionary(i => i.Id);

        var incomingItemIds = new HashSet<Guid>();

        foreach (var iDto in req.Items.OrderBy(i => i.SortOrder))
        {
            if (iDto.Id is null)
            {
                var newItem = new ShoppingListItem
                {
                    Id = Guid.NewGuid(),
                    ShoppingListId = shoppingList.Id,
                    Name = iDto.Name,
                    Quantity = iDto.Quantity,
                    Unit = iDto.Unit,
                    ProductLine = iDto.ProductLine,
                    SortOrder = iDto.SortOrder
                };
                db.Set<ShoppingListItem>().Add(newItem);
                incomingItemIds.Add(newItem.Id);
            }
            else if (!itemsById.TryGetValue(iDto.Id.Value, out var existing))
            {
                return BadRequest();
            }
            else
            {
                existing.Name = iDto.Name;
                existing.Quantity = iDto.Quantity;
                existing.Unit = iDto.Unit;
                existing.ProductLine = iDto.ProductLine;
                existing.SortOrder = iDto.SortOrder;
                incomingItemIds.Add(existing.Id);
            }
        }

        // Remove items omitted from the incoming request.
        var toRemoveItems = shoppingList.Items.Where(i => !incomingItemIds.Contains(i.Id)).ToList();

        foreach (var rem in toRemoveItems)
        {
            db.Set<ShoppingListItem>().Remove(rem);
        }

        shoppingList.Name = req.Name;
        shoppingList.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        // re-query shopping list
        shoppingList = await db.ShoppingLists
            .AsNoTracking()
            .Include(s => s.Items)
            .FirstOrDefaultAsync(s => s.Id == id);

        if (shoppingList is null)
        {
            return Problem(
                title: "Shopping list update could not be verified.",
                statusCode: StatusCodes.Status500InternalServerError);
        }

        var itemResponsesFinal = shoppingList.Items
            .OrderBy(i => i.SortOrder)
            .Select(i => new ShoppingListItemResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();

        var response = new ShoppingListResponse(
            shoppingList.Id,
            shoppingList.Name,
            shoppingList.CreatedAt,
            shoppingList.UpdatedAt,
            itemResponsesFinal);

        return Ok(response);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var shoppingList = await db.ShoppingLists
            .Include(r => r.Items)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (shoppingList is null)
            return NotFound();

        db.Remove(shoppingList);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
