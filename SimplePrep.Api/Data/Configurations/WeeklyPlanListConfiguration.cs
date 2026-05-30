using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class WeeklyPlanListConfiguration : IEntityTypeConfiguration<WeeklyPlanList>
{
    public void Configure(EntityTypeBuilder<WeeklyPlanList> b)
    {
        b.ToTable("weekly_plan_lists");
        b.HasKey(l => l.Id);
        b.HasIndex(l => new { l.WeeklyPlanId, l.ShoppingListId }).IsUnique();

        b.HasOne(l => l.ShoppingList)
            .WithMany()
            .HasForeignKey(l => l.ShoppingListId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
