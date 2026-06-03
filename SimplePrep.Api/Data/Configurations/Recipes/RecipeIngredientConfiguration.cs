using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
namespace SimplePrep.Api.Data.Configurations;

using SimplePrep.Api.Domain;

public class RecipeIngredientConfiguration : IEntityTypeConfiguration<RecipeIngredient>
{
    public void Configure(EntityTypeBuilder<RecipeIngredient> b)
    {
        b.ToTable("recipe_ingredients");
        b.HasKey(i => i.Id);
        b.Property(i => i.Name).HasMaxLength(200).IsRequired();
        b.Property(i => i.Quantity).HasPrecision(9, 3).IsRequired();
        b.Property(i => i.Unit).HasMaxLength(50).IsRequired();
        b.Property(i => i.ProductLine).HasMaxLength(200);
        b.Property(i => i.SortOrder).IsRequired();
    }
}
 