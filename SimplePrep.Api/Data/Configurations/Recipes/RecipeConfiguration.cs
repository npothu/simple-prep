using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class RecipeConfiguration : IEntityTypeConfiguration<Recipe>
{
    public void Configure(EntityTypeBuilder<Recipe> b)
    {
        b.ToTable("recipes");
        b.HasKey(r => r.Id);
        b.Property(r => r.UserId).IsRequired();
        b.HasIndex(r => r.UserId);
        b.Property(r => r.Title).HasMaxLength(200).IsRequired();
        b.Property(r => r.Servings).IsRequired();
        b.Property(r => r.CreatedAt).IsRequired();
        b.Property(r => r.UpdatedAt).IsRequired();
        b.Property(r => r.Tags).HasColumnType("text[]");
        b.HasMany(r => r.Ingredients)
        .WithOne(i => i.Recipe)
        .HasForeignKey(i => i.RecipeId)
        .OnDelete(DeleteBehavior.Cascade);
        b.HasMany(r => r.Steps)
        .WithOne(s => s.Recipe)
        .HasForeignKey(s => s.RecipeId)
        .OnDelete(DeleteBehavior.Cascade);
    }
}