using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class WeeklyPlanConfiguration : IEntityTypeConfiguration<WeeklyPlan>
{
    public void Configure(EntityTypeBuilder<WeeklyPlan> b)
    {
        b.ToTable("weekly_plans");
        b.HasKey(w => w.Id);
        b.Property(w => w.UserId).IsRequired();
        b.Property(w => w.WeekStartDate).HasColumnType("date").IsRequired();
        b.Property(w => w.CreatedAt).IsRequired();
        b.Property(w => w.UpdatedAt).IsRequired();
        // A week is unique per user, not globally — two users can both plan
        // the same calendar week.
        b.HasIndex(w => new { w.UserId, w.WeekStartDate }).IsUnique();

        b.HasMany(w => w.Meals)
            .WithOne(m => m.WeeklyPlan)
            .HasForeignKey(m => m.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(w => w.Lists)
            .WithOne(l => l.WeeklyPlan)
            .HasForeignKey(l => l.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(w => w.QuickAdds)
            .WithOne(q => q.WeeklyPlan)
            .HasForeignKey(q => q.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(w => w.AggregatedItems)
            .WithOne(i => i.WeeklyPlan)
            .HasForeignKey(i => i.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasMany(w => w.Orders)
            .WithOne(o => o.WeeklyPlan)
            .HasForeignKey(o => o.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
