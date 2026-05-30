using System.ComponentModel.DataAnnotations;
namespace SimplePrep.Api.Dtos;

public record AggregatedStoreGroupResponse(
    Guid? StoreId,
    string StoreName,
    List<AggregatedItemResponse> Items);