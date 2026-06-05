using Microsoft.Azure.Functions.Worker.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using SimplePrep.CartHandoff.Functions.Services;

var builder = FunctionsApplication.CreateBuilder(args);
builder.ConfigureFunctionsWebApplication();
builder.Services.AddScoped<ICartHandoffBuilder, AmazonGroceryHandoffBuilder>();
builder.Services.AddScoped<ICartHandoffBuilder, InstacartHandoffBuilder>();
builder.Services.AddScoped<CartHandoffService>();

// builder.Services.AddOpenTelemetry()
//     .UseFunctionsWorkerDefaults()
//     .UseAzureMonitorExporter();

builder.Build().Run();
