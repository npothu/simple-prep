using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Data.Configurations;

public class WeeklyHistorySnapshotConfiguration : IEntityTypeConfiguration<WeeklyHistorySnapshot>
{
    public void Configure(EntityTypeBuilder<WeeklyHistorySnapshot> b)
    {
        b.ToTable("weekly_history_snapshots");
        b.HasKey(s => s.Id);

        b.Property(s => s.UserId).IsRequired();
        b.HasIndex(s => s.UserId);
        b.Property(s => s.WeekStartDate).IsRequired();
        b.Property(s => s.CreatedAt).IsRequired();
        b.Property(s => s.UpdatedAt).IsRequired();
        b.Property(s => s.Data).HasColumnType("jsonb").IsRequired();

        b.HasIndex(s => s.WeeklyPlanId).IsUnique();
        b.HasIndex(s => s.WeekStartDate);

        b.HasOne(s => s.WeeklyPlan)
            .WithMany()
            .HasForeignKey(s => s.WeeklyPlanId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
