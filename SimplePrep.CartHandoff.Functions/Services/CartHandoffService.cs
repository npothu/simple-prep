using SimplePrep.CartHandoff.Functions.Dtos;
using SimplePrep.CartHandoff.Functions.Services;

public class CartHandoffService
{
    private readonly IEnumerable<ICartHandoffBuilder> builders;
    public CartHandoffService(IEnumerable<ICartHandoffBuilder> _builders)
    {
        builders = _builders;
    }

    public async Task<CartHandoffResponse> CreateHandoffAsync(
        CartHandoffRequest request,
        CancellationToken cancellationToken
    )
    {
        var builder = builders.FirstOrDefault(b => b.CanHandle(request.Platform));

        if (builder is null)
            throw new InvalidOperationException($"Unsupported Platform: {request.Platform}");

        return await builder.BuildAsync(request, cancellationToken);
    }
}