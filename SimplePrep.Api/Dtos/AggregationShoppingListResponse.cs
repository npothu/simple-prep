using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record AggregationResultResponse(
    List<AggregatedStoreGroupResponse> Stores);
