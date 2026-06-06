namespace SimplePrep.Api.Dtos;

public record StoreResponse(
    Guid Id,
    String Name,
    Platform Platform
);