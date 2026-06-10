using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Services;
namespace SimplePrep.Api.Data;
public class AppDbContext: DbContext
{
    private readonly ICurrentUserService _currentUser;

    // Must be an instance member referenced in the filter lambdas below: EF
    // evaluates it per query against this context instance, so each request's
    // scoped context filters by its own user instead of a cached value.
    private Guid? CurrentUserId => _currentUser.UserId;

    public DbSet<Store> Stores {get; set;}
    public DbSet<Recipe> Recipes {get; set;}
    public DbSet<ShoppingList> ShoppingLists {get; set;}
    public DbSet<ShoppingListItem> ShoppingListItems {get; set;}
    public DbSet<WeeklyPlan> WeeklyPlans {get; set;}
    public DbSet<WeeklyPlanMeal> WeeklyPlanMeals {get; set;}
    public DbSet<WeeklyPlanList> WeeklyPlanLists {get; set;}
    public DbSet<WeeklyPlanQuickAdd> WeeklyPlanQuickAdds {get; set;}
    public DbSet<AggregatedItem> AggregatedItems {get; set;}
    public DbSet<Order> Orders {get; set;}
    public DbSet<OrderItem> OrderItems {get; set;}
    public DbSet<WeeklyHistorySnapshot> WeeklyHistorySnapshots {get; set;}
    public AppDbContext(DbContextOptions<AppDbContext> options, ICurrentUserService currentUser) : base(options)
    {
        _currentUser = currentUser;
    }

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);

        mb.Entity<Recipe>().HasQueryFilter(r => r.UserId == CurrentUserId);
        mb.Entity<ShoppingList>().HasQueryFilter(l => l.UserId == CurrentUserId);
        mb.Entity<WeeklyPlan>().HasQueryFilter(w => w.UserId == CurrentUserId);
        mb.Entity<Order>().HasQueryFilter(o => o.UserId == CurrentUserId);
        mb.Entity<AggregatedItem>().HasQueryFilter(i => i.UserId == CurrentUserId);
        mb.Entity<WeeklyHistorySnapshot>().HasQueryFilter(s => s.UserId == CurrentUserId);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        StampUserOwnership();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        StampUserOwnership();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    private void StampUserOwnership()
    {
        foreach (var entry in ChangeTracker.Entries<IUserOwned>())
        {
            if (entry.State != EntityState.Added || entry.Entity.UserId != Guid.Empty)
                continue;

            entry.Entity.UserId = CurrentUserId
                ?? throw new InvalidOperationException(
                    $"Cannot save {entry.Metadata.ClrType.Name} without an authenticated user.");
        }
    }
}
