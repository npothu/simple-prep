using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class OrderConfiguration : IEntityTypeConfiguration<Order>
{
    public void Configure(EntityTypeBuilder<Order> b)
    {
        b.ToTable("orders");
        b.HasKey(o => o.Id);
        b.Property(o => o.UserId).IsRequired();
        b.HasIndex(o => o.UserId);
        b.Property(o => o.Status).HasConversion<string>().HasMaxLength(30).IsRequired();
        b.Property(o => o.TotalCost).HasPrecision(10, 2);
        b.Property(o => o.CreatedAt).IsRequired();
        b.Property(o => o.UpdatedAt).IsRequired();

        b.HasIndex(o => o.WeeklyPlanId);
        b.HasIndex(o => new { o.WeeklyPlanId, o.StoreId });

        b.HasOne(o => o.WeeklyPlan)
            .WithMany(w => w.Orders)
            .HasForeignKey(o => o.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);

        b.HasOne(o => o.Store)
            .WithMany()
            .HasForeignKey(o => o.StoreId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasMany(o => o.Items)
            .WithOne(i => i.Order)
            .HasForeignKey(i => i.OrderId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
