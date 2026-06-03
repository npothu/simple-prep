using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;
namespace SimplePrep.Api.Data.Configurations;

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> b)
    {
        b.ToTable("order_items");
        b.HasKey(i => i.Id);
        b.Property(i => i.Name).HasMaxLength(200).IsRequired();
        b.Property(i => i.Quantity).HasPrecision(9, 3).IsRequired();
        b.Property(i => i.Unit).HasMaxLength(50).IsRequired();
        b.Property(i => i.ProductLine).HasMaxLength(200);
        b.Property(i => i.ProductNameOverride).HasMaxLength(300);
        b.Property(i => i.SourceTags).HasColumnType("text[]");
        b.Property(i => i.SortOrder).IsRequired();

        b.HasIndex(i => i.OrderId);
        b.HasIndex(i => i.SourceAggregatedItemId);
    }
}
