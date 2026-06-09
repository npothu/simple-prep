using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Dtos;
using SimplePrep.Api.Services.History;

namespace SimplePrep.Api.Controllers;

[ApiController]
[Route("api/history")]
public class HistoryController : ControllerBase
{
    private readonly AppDbContext db;
    private readonly IWeeklyHistorySnapshotService weeklyHistorySnapshotService;

    public HistoryController(AppDbContext _db, IWeeklyHistorySnapshotService _weeklyHistorySnapshotService)
    {
        db = _db;
        weeklyHistorySnapshotService = _weeklyHistorySnapshotService;
    }

    [HttpGet("weeks")]
    public async Task<ActionResult<List<WeeklyHistorySnapshotResponse>>> GetWeeks()
    {
        await weeklyHistorySnapshotService.BackfillMissingSnapshotsAsync();

        var snapshots = await db.WeeklyHistorySnapshots
            .AsNoTracking()
            .OrderByDescending(s => s.WeekStartDate)
            .ToListAsync();

        return Ok(snapshots.Select(MapSnapshot).ToList());
    }

    [HttpGet("weeks/{weekStartDate}")]
    public async Task<ActionResult<WeeklyHistorySnapshotResponse>> GetWeek(string weekStartDate)
    {
        if (!DateOnly.TryParseExact(weekStartDate, "yyyy-MM-dd", out var parsedWeekStartDate))
            return BadRequest("Week start date must use yyyy-MM-dd format.");

        await weeklyHistorySnapshotService.BackfillMissingSnapshotsAsync();

        var snapshot = await db.WeeklyHistorySnapshots
            .AsNoTracking()
            .FirstOrDefaultAsync(s => s.WeekStartDate == parsedWeekStartDate);

        if (snapshot is null)
            return NotFound();

        return Ok(MapSnapshot(snapshot));
    }

    private static WeeklyHistorySnapshotResponse MapSnapshot(WeeklyHistorySnapshot snapshot)
    {
        return new WeeklyHistorySnapshotResponse(
            snapshot.Id,
            snapshot.WeeklyPlanId,
            snapshot.WeekStartDate,
            snapshot.CreatedAt,
            snapshot.UpdatedAt,
            snapshot.Data);
    }
}
