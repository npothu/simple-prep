using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
namespace SimplePrep.Api.Data.Configurations;

using SimplePrep.Api.Domain;

public class RecipeStepConfiguration : IEntityTypeConfiguration<RecipeStep>
{
    public void Configure(EntityTypeBuilder<RecipeStep> b)
    {
        b.ToTable("recipe_steps");
        b.HasKey(s => s.Id);
        b.Property(s => s.SortOrder).IsRequired();
        b.Property(s => s.Content).IsRequired();
    }
}
