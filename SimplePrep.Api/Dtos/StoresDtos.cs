using SimplePrep.Api.Domain;

namespace SimplePrep.Api.Dtos;

public record StoreResponse(
    Guid Id,
    string Name,
    Platform Platform);
