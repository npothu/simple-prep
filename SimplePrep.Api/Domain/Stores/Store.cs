namespace SimplePrep.Api.Domain;

public class Store
{
    public Guid Id { get; set; }
    public required string Name { get; set; }
    public Platform Platform { get; set; }
    public StoreConfig? Config { get; set; }
}

public record StoreConfig(string? Brand, string? AlmBrandID);

public enum Platform
{
    Instacart,
    AmazonFresh,
    AmazonWholefoods,
    AmazonStandard
}
