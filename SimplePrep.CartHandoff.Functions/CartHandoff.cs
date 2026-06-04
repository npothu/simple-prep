using Microsoft.Azure.Functions.Worker;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using SimplePrep.CartHandoff.Functions.Dtos;



namespace SimplePrep.CartHandoff.Functions;

public class CartHandoff
{
    private readonly ILogger<CartHandoff> logger;
    private readonly CartHandoffService cartHandoffService;
    public CartHandoff(ILogger<CartHandoff> _logger, CartHandoffService _cartHandoffService)
    {
        logger = _logger;
        cartHandoffService = _cartHandoffService;
    }

    [Function("CartHandoff")]
    public async Task<IActionResult> Run([HttpTrigger(AuthorizationLevel.Function, "get", "post")] HttpRequest req)
    {
        logger.LogInformation("C# HTTP trigger function processed a request.");
        var cartHandoffRequest = await req.ReadFromJsonAsync<CartHandoffRequest>();
        if (cartHandoffRequest is null)
            return new BadRequestObjectResult("Request body is required.");

        CancellationToken cancellationToken = new CancellationToken();
        var response = await cartHandoffService.CreateHandoffAsync(cartHandoffRequest, cancellationToken);
        return new OkObjectResult(response);
    }

}
