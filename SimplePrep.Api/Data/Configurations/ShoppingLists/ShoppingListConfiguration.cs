using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class ShoppingListConfiguration : IEntityTypeConfiguration<ShoppingList>
{
    public void Configure(EntityTypeBuilder<ShoppingList> b)
    {
        b.ToTable("shopping_lists");
        b.HasKey(l => l.Id);
        b.Property(l => l.UserId).IsRequired();
        b.HasIndex(l => l.UserId);
        b.Property(l => l.Name).HasMaxLength(200).IsRequired();
        b.Property(l => l.CreatedAt).IsRequired();
        b.Property(l => l.UpdatedAt).IsRequired();
        b.HasMany(l => l.Items)
            .WithOne(i => i.ShoppingList)
            .HasForeignKey(i => i.ShoppingListId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
