using Microsoft.AspNetCore.Mvc;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;
namespace SimplePrep.Api.Controllers;

using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;

[ApiController]
[Route("api/[controller]")]
public class RecipesController : ControllerBase
{

    private readonly AppDbContext db;

    public RecipesController(AppDbContext _db)
    {
        db = _db;
    }

    [HttpGet]
    public async Task<ActionResult<List<RecipeSummaryResponse>>> Get()
    {
        var recipes = await db.Recipes
            .AsNoTracking()
            .OrderBy(recipe => recipe.Title)
            .Select(recipe => new RecipeSummaryResponse(
                recipe.Id,
                recipe.Title,
                recipe.Servings,
                recipe.CreatedAt,
                recipe.UpdatedAt,
                recipe.Tags)).ToListAsync();
        return Ok(recipes);
    }
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<RecipeResponse>> GetById(Guid id)
    {
        var recipe = await db.Recipes
            .AsNoTracking()
            .Include(r => r.Ingredients)
            .Include(r => r.Steps)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (recipe is null)
            return NotFound();

        var ingredientResponses = recipe.Ingredients
            .OrderBy(i => i.SortOrder)
            .Select(i => new RecipeIngredientResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();

        var stepResponses = recipe.Steps
            .OrderBy(s => s.SortOrder)
            .Select(s => new RecipeStepResponse(
                s.Id,
                s.SortOrder,
                s.Content))
            .ToList();

        var response = new RecipeResponse(
            recipe.Id,
            recipe.Title,
            recipe.Servings,
            recipe.CreatedAt,
            recipe.UpdatedAt,
            ingredientResponses,
            stepResponses,
            recipe.Tags);

        return Ok(response);
    }

    [HttpPost]
    public async Task<ActionResult<RecipeResponse>> Create([FromBody] CreateRecipeRequest req)
    {
        var now = DateTime.UtcNow;

        var recipe = new Recipe
        {
            Id = Guid.NewGuid(),
            Title = req.Title,
            Servings = req.Servings,
            CreatedAt = now,
            UpdatedAt = now,
            Tags = req.Tags ?? Array.Empty<string>(),
            Ingredients = new List<RecipeIngredient>(),
            Steps = new List<RecipeStep>()
        };

        foreach (var iDto in req.Ingredients.OrderBy(i => i.SortOrder))
        {
            recipe.Ingredients.Add(new RecipeIngredient
            {
                Id = Guid.NewGuid(),
                RecipeId = recipe.Id,
                Name = iDto.Name,
                Quantity = iDto.Quantity,
                Unit = iDto.Unit,
                ProductLine = iDto.ProductLine,
                SortOrder = iDto.SortOrder
            });
        }

        foreach (var sDto in req.Steps.OrderBy(s => s.SortOrder))
        {
            recipe.Steps.Add(new RecipeStep
            {
                Id = Guid.NewGuid(),
                RecipeId = recipe.Id,
                Content = sDto.Content,
                SortOrder = sDto.SortOrder
            });
        }

        db.Recipes.Add(recipe);
        await db.SaveChangesAsync();

        var ingredientResponses = recipe.Ingredients
            .OrderBy(i => i.SortOrder)
            .Select(i => new RecipeIngredientResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();

        var stepResponsesPost = recipe.Steps
            .OrderBy(s => s.SortOrder)
            .Select(s => new RecipeStepResponse(
                s.Id,
                s.SortOrder,
                s.Content))
            .ToList();

        var response = new RecipeResponse(
            recipe.Id,
            recipe.Title,
            recipe.Servings,
            recipe.CreatedAt,
            recipe.UpdatedAt,
            ingredientResponses,
            stepResponsesPost,
            recipe.Tags);

        return CreatedAtAction(nameof(GetById), new { id = recipe.Id }, response);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<RecipeResponse>> Update([FromRoute] Guid id, [FromBody] UpdateRecipeRequest req)
    {
        var recipe = await db.Recipes
            .Include(r => r.Ingredients)
            .Include(r => r.Steps)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (recipe is null)
        {
            return NotFound();
        }



        var ingredientResponses = recipe.Ingredients
            .OrderBy(i => i.SortOrder)
            .Select(i => new RecipeIngredientResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();


        var ingredientIds = recipe.Ingredients
            .OrderBy(i => i.SortOrder)
            .Select(i => i.Id)
            .ToList();

        var stepIds = recipe.Steps
            .OrderBy(i => i.SortOrder)
            .Select(i => i.Id)
            .ToList();


        // loop through and validate ingredient and steps have a valid exising ID or a null ID.
        // null ids mean the ingredient / step is new, which is fine. if they are are alien, 
        // then it is a bad request as only server creates ids / steps/ingred. shouldn't jump between recipes.
        var ingredientsById = recipe.Ingredients.ToDictionary(i => i.Id);
        var stepsById = recipe.Steps.ToDictionary(i => i.Id);

        var incomingIngredientIds = new HashSet<Guid>();
        var incomingStepIds = new HashSet<Guid>();

        foreach (var iDto in req.Ingredients.OrderBy(i => i.SortOrder))
        {
            if (iDto.Id is null)
            {
                var newIng = new RecipeIngredient
                {
                    Id = Guid.NewGuid(),
                    RecipeId = recipe.Id,
                    Name = iDto.Name,
                    Quantity = iDto.Quantity,
                    Unit = iDto.Unit,
                    ProductLine = iDto.ProductLine,
                    SortOrder = iDto.SortOrder
                };
                recipe.Ingredients.Add(newIng);
                db.Set<RecipeIngredient>().Add(newIng);
                incomingIngredientIds.Add(newIng.Id);
            }
            else if (!ingredientsById.TryGetValue(iDto.Id.Value, out var existing))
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
                incomingIngredientIds.Add(existing.Id);
            }
        }

        // Remove ingredients omitted from the incoming request
        var toRemoveIngredients = recipe.Ingredients.Where(i => !incomingIngredientIds.Contains(i.Id)).ToList();
        foreach (var rem in toRemoveIngredients)
        {
            db.Remove(rem);
        }

        foreach (var sDto in req.Steps.OrderBy(s => s.SortOrder))
        {
            if (sDto.Id is null)
            {
                var newStep = new RecipeStep
                {
                    Id = Guid.NewGuid(),
                    RecipeId = recipe.Id,
                    Content = sDto.Content,
                    SortOrder = sDto.SortOrder
                };
                recipe.Steps.Add(newStep);
                db.Set<RecipeStep>().Add(newStep);
                incomingStepIds.Add(newStep.Id);
            }
            else if (!stepsById.TryGetValue(sDto.Id.Value, out var existingStep))
            {
                return BadRequest();
            }
            else
            {
                existingStep.Content = sDto.Content;
                existingStep.SortOrder = sDto.SortOrder;
                incomingStepIds.Add(existingStep.Id);
            }
        }

        // Remove steps omitted from the incoming request
        var toRemoveSteps = recipe.Steps.Where(s => !incomingStepIds.Contains(s.Id)).ToList();
        foreach (var rem in toRemoveSteps)
        {
            db.Remove(rem);
        }

        // Persist changes and return fresh response
        recipe.Title = req.Title;
        recipe.Servings = req.Servings;
        recipe.Tags = req.Tags ?? Array.Empty<string>();
        recipe.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync();

        var ingredientResponsesFinal = recipe.Ingredients
            .OrderBy(i => i.SortOrder)
            .Select(i => new RecipeIngredientResponse(
                i.Id,
                i.Name,
                i.Quantity,
                i.Unit,
                i.ProductLine,
                i.SortOrder))
            .ToList();

        var stepResponsesFinal = recipe.Steps
            .OrderBy(s => s.SortOrder)
            .Select(s => new RecipeStepResponse(
                s.Id,
                s.SortOrder,
                s.Content))
            .ToList();

        var response = new RecipeResponse(
            recipe.Id,
            recipe.Title,
            recipe.Servings,
            recipe.CreatedAt,
            recipe.UpdatedAt,
            ingredientResponsesFinal,
            stepResponsesFinal,
            recipe.Tags);

        return Ok(response);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Deleted(Guid id)
    {
        var recipe = await db.Recipes
            .Include(r => r.Ingredients)
            .Include(r => r.Steps)
            .FirstOrDefaultAsync(r => r.Id == id);

        if (recipe is null)
            return NotFound();

        db.Remove(recipe);
        await db.SaveChangesAsync();
        return NoContent();
    }
}