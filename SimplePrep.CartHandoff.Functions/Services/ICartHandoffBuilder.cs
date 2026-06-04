namespace SimplePrep.CartHandoff.Functions.Services;

using SimplePrep.CartHandoff.Functions.Dtos;
public interface ICartHandoffBuilder
{
    public Task<CartHandoffResponse> BuildAsync(
        CartHandoffRequest request,
        CancellationToken cancellationToken
    );
    public bool CanHandle(string platform);

}