using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class ShoppingListItemConfiguration : IEntityTypeConfiguration<ShoppingListItem>
{
    public void Configure(EntityTypeBuilder<ShoppingListItem> b)
    {
        b.ToTable("shopping_list_items");
        b.HasKey(i => i.Id);
        b.Property(i => i.Name).HasMaxLength(200).IsRequired();
        b.Property(i => i.Quantity).HasPrecision(9, 3).IsRequired();
        b.Property(i => i.Unit).HasMaxLength(50).IsRequired();
        b.Property(i => i.ProductLine).HasMaxLength(200);
        b.Property(i => i.SortOrder).IsRequired();
    }
}
