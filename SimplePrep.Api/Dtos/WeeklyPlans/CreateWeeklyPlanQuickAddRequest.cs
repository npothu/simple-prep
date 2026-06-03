using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record CreateWeeklyPlanQuickAddRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.001, 10000)] decimal Quantity,
    [Required, StringLength(50)] string Unit,
    [StringLength(200)] string? ProductLine,
    [Required] Guid StoreId);
