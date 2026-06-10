namespace SimplePrep.Api.Domain;

/// <summary>
/// Marks an entity as belonging to a single user (Entra object id).
/// Implementing this opts the entity into the per-user global query filter
/// and automatic UserId stamping in AppDbContext.SaveChanges.
/// </summary>
public interface IUserOwned
{
    Guid UserId { get; set; }
}
