namespace SimplePrep.Api.Domain;
public class Store
{
    public Guid Id {get; set;}
    public required string Name {get; set;}
    public Platform Platform {get; set;}
    public StoreConfig? Config {get; set;}
}