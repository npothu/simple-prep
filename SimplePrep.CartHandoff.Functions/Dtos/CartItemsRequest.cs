using System.ComponentModel.DataAnnotations;
namespace SimplePrep.CartHandoff.Functions.Dtos;

public record CartItemRequest(
    [Required, StringLength(200)] string Name,
    [Range(0.000, 100000.00)] decimal Quantity,
    [Required, StringLength(50)] string Unit
);
