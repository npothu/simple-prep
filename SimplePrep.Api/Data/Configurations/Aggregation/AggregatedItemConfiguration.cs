using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class AggregatedItemConfiguration : IEntityTypeConfiguration<AggregatedItem>
{
    public void Configure(EntityTypeBuilder<AggregatedItem> b)
    {
        b.ToTable("aggregated_items");
        b.HasKey(i => i.Id);
        b.Property(i => i.UserId).IsRequired();
        b.HasIndex(i => i.UserId);
        b.Property(i => i.Name).HasMaxLength(200).IsRequired();
        b.Property(i => i.NormalizedName).HasMaxLength(200).IsRequired();
        b.Property(i => i.Quantity).HasPrecision(9, 3).IsRequired();
        b.Property(i => i.Unit).HasMaxLength(50).IsRequired();
        b.Property(i => i.UnitGroup).HasMaxLength(50).IsRequired();
        b.Property(i => i.ProductLine).HasMaxLength(200);
        b.Property(i => i.ProductNameOverride).HasMaxLength(300);
        b.Property(i => i.IsChecked).IsRequired();
        b.Property(i => i.SourceTags).HasColumnType("text[]");
        b.Property(i => i.CreatedAt).IsRequired();
        b.Property(i => i.UpdatedAt).IsRequired();

        b.HasIndex(i => i.WeeklyPlanId);
        b.HasIndex(i => new { i.WeeklyPlanId, i.NormalizedName, i.UnitGroup });

        b.HasOne(i => i.Store)
            .WithMany()
            .HasForeignKey(i => i.StoreId)
            .OnDelete(DeleteBehavior.Restrict);

        b.HasOne(i => i.SuggestedStore)
            .WithMany()
            .HasForeignKey(i => i.SuggestedStoreId)
            .OnDelete(DeleteBehavior.Restrict);
    }
}
