using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
namespace SimplePrep.Api.Data.Configurations;
using SimplePrep.Api.Domain;

public class StoreConfiguration : IEntityTypeConfiguration<Store> 
{
    public void Configure(EntityTypeBuilder<Store> b)
    {
        b.ToTable("stores");
        b.HasKey(s=> s.Id);
        b.Property(s => s.Name).HasMaxLength(100).IsRequired();
        b.Property(s=> s.Platform).HasConversion<string>().HasMaxLength(30);
        b.Property(s => s.Config).HasColumnType("jsonb");
    }
}