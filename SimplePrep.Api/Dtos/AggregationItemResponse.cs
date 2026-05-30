using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record AggregatedItemResponse(
    string Name,
    decimal Quantity,
    string Unit,
    string? ProductLine,
    List<string> SourceTags);