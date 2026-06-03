using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class WeeklyPlanQuickAddConfiguration : IEntityTypeConfiguration<WeeklyPlanQuickAdd>
{
    public void Configure(EntityTypeBuilder<WeeklyPlanQuickAdd> b)
    {
        b.ToTable("weekly_plan_quick_adds");
        b.HasKey(q => q.Id);
        b.Property(q => q.Name).HasMaxLength(200).IsRequired();
        b.Property(q => q.Quantity).HasPrecision(9, 3).IsRequired();
        b.Property(q => q.Unit).HasMaxLength(50).IsRequired();
        b.Property(q => q.ProductLine).HasMaxLength(200);

        b.HasOne(q => q.Store)
            .WithMany()
            .HasForeignKey(q => q.StoreId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
