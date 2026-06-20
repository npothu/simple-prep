using Microsoft.EntityFrameworkCore;
using Npgsql;
using SimplePrep.Api.Data;
using SimplePrep.Api.Domain;
using SimplePrep.Api.Services;
using SimplePrep.Api.Services.Aggregation;
using SimplePrep.Api.Services.History;
using Azure.Monitor.OpenTelemetry.AspNetCore;
using OpenTelemetry.Resources;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using SimplePrep.Api.Middleware;

var builder = WebApplication.CreateBuilder(args);
var tenantId = builder.Configuration["AzureAd:TenantId"]!;
var clientId = builder.Configuration["AzureAd:ClientId"]!;
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = $"https://panoprep.ciamlogin.com/{tenantId}/v2.0";
        options.Audience = clientId;
        options.MapInboundClaims = false;
    });
// Add services to the container.
const string FrontendCors = "FrontendCors";

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>();

if (allowedOrigins is null || allowedOrigins.Length == 0)
{
    throw new InvalidOperationException(
        "Cors:AllowedOrigins must contain at least one origin.");
}

builder.Services.AddCors(options =>
{
    options.AddPolicy(FrontendCors, policy =>
        policy
            .WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod());
});

builder.Services.AddHttpContextAccessor();
builder.Services.AddExceptionHandler<DatabaseUnavailableExceptionHandler>();
builder.Services.AddProblemDetails();
builder.Services.AddScoped<ICurrentUserService, CurrentUserService>();
builder.Services.AddControllers();
builder.Services.AddAuthorization(options =>
{
    options.FallbackPolicy = new Microsoft.AspNetCore.Authorization.AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();
});
builder.Services.AddScoped<IWeeklyAggregationService, WeeklyAggregationService>();
builder.Services.AddScoped<IAggregationCalculator, AggregationCalculator>();
builder.Services.AddScoped<IPersistedAggregationService, PersistedAggregationService>();
builder.Services.AddScoped<IWeeklyHistorySnapshotService, WeeklyHistorySnapshotService>();
builder.Services.AddHttpClient();
// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
builder.Services.AddOpenApi();
builder.Services.AddOpenTelemetry()
    .ConfigureResource(r => r.AddService("simpleprep-api"))
    .UseAzureMonitor();

var dataSourceBuilder = new NpgsqlDataSourceBuilder(builder.Configuration.GetConnectionString("Default"));
dataSourceBuilder.EnableDynamicJson();

builder.Services.AddSingleton(dataSourceBuilder.Build());

builder.Services.AddDbContext<AppDbContext>((sp, options) =>
{
    var dataSource = sp.GetRequiredService<NpgsqlDataSource>();
    options.UseNpgsql(dataSource);

    options.UseSeeding((context, _) =>
    {
        var stores = new[]
        {
            new Store { Id = new Guid("39cb6ce8-7b74-4a12-a13e-6066dcfa863f"), Name = "Instacart Kroger", Platform = Platform.Instacart },
            new Store { Id = new Guid("79d6a4cc-112c-43d5-8e65-4fc7991daba5"), Name = "Instacart Sprouts", Platform = Platform.Instacart },
            new Store { Id = new Guid("0c5a88c6-08f1-4d1e-acbd-48039d745d9b"), Name = "Instacart Publix", Platform = Platform.Instacart },
            new Store { Id = new Guid("f6b0b507-53f8-46bc-ba3f-efba2c3c4370"), Name = "Amazon Standard", Platform = Platform.AmazonStandard },
            new Store { Id = new Guid("8e69be87-2227-4abf-bf38-64e2d63f724a"), Name = "Amazon Fresh", Platform = Platform.AmazonFresh, Config = new StoreConfig("Amazon Fresh", "QW1hem9uIEZyZXNo") },
            new Store { Id = new Guid("421e2e10-7662-4f2b-921d-1023f479f076"), Name = "Amazon Wholefoods", Platform = Platform.AmazonWholefoods, Config = new StoreConfig("Whole Foods", "VUZHIFdob2xlIEZvb2Rz") }
        };

        foreach (var store in stores)
        {
            if (!context.Set<Store>().Any(existingStore => existingStore.Id == store.Id))
            {
                context.Set<Store>().Add(store);
            }
        }

        context.SaveChanges();
    });
    options.UseAsyncSeeding(async (context, _, ct) =>
    {
        var stores = new[]
        {
            new Store { Id = new Guid("39cb6ce8-7b74-4a12-a13e-6066dcfa863f"), Name = "Instacart Kroger", Platform = Platform.Instacart },
            new Store { Id = new Guid("79d6a4cc-112c-43d5-8e65-4fc7991daba5"), Name = "Instacart Sprouts", Platform = Platform.Instacart },
            new Store { Id = new Guid("0c5a88c6-08f1-4d1e-acbd-48039d745d9b"), Name = "Instacart Publix", Platform = Platform.Instacart },
            new Store { Id = new Guid("f6b0b507-53f8-46bc-ba3f-efba2c3c4370"), Name = "Amazon Standard", Platform = Platform.AmazonStandard },
            new Store { Id = new Guid("8e69be87-2227-4abf-bf38-64e2d63f724a"), Name = "Amazon Fresh", Platform = Platform.AmazonFresh, Config = new StoreConfig("Amazon Fresh", "QW1hem9uIEZyZXNo") },
            new Store { Id = new Guid("421e2e10-7662-4f2b-921d-1023f479f076"), Name = "Amazon Wholefoods", Platform = Platform.AmazonWholefoods, Config = new StoreConfig("Whole Foods", "VUZHIFdob2xlIEZvb2Rz") }
        };

        foreach (var store in stores)
        {
            if (!await context.Set<Store>().AnyAsync(existingStore => existingStore.Id == store.Id, ct))
            {
                context.Set<Store>().Add(store);
            }
        }

        context.SaveChanges();
    });
});


var app = builder.Build();

// Translates database-connectivity failures into a 503. Handled exceptions stop
// here, so genuine bugs still fall through to the developer exception page in dev.
app.UseExceptionHandler();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();
app.UseCors(FrontendCors);

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
