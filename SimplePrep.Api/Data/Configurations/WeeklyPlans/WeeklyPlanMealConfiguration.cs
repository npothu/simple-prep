using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class WeeklyPlanMealConfiguration : IEntityTypeConfiguration<WeeklyPlanMeal>
{
    public void Configure(EntityTypeBuilder<WeeklyPlanMeal> b)
    {
        b.ToTable("weekly_plan_meals");
        b.HasKey(m => m.Id);
        b.Property(m => m.ServingMultiplier).HasPrecision(6, 2).IsRequired();
        b.HasIndex(m => new { m.WeeklyPlanId, m.RecipeId }).IsUnique();

        b.HasOne(m => m.Recipe)
            .WithMany()
            .HasForeignKey(m => m.RecipeId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(m => m.DefaultStore)
            .WithMany()
            .HasForeignKey(m => m.DefaultStoreId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
