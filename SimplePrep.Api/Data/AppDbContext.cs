using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data;
public class AppDbContext: DbContext
{
    public DbSet<Store> Stores {get; set;}
    public DbSet<Recipe> Recipes {get; set;}
    public DbSet<ShoppingList> ShoppingLists {get; set;}
    public DbSet<ShoppingListItem> ShoppingListItems {get; set;}
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) {}

    protected override void OnModelCreating(ModelBuilder mb) => mb.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
}
