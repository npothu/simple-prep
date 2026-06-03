using System.ComponentModel.DataAnnotations;

namespace SimplePrep.Api.Dtos;

public record UpdateOrderStatusRequest([Required] string Status);
