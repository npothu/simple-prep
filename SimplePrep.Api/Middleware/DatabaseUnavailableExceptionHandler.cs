using System.Net.Sockets;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.Mvc;
using Npgsql;

namespace SimplePrep.Api.Middleware;

// Postgres being unreachable (container stopped, network blip) surfaces as an
// Npgsql/socket failure buried inside an EF call. Without this it reaches the
// client as an opaque 500 with a full stack trace, which reads like an app bug.
// Translating it to a 503 lets callers tell "the database is down" apart from a
// genuine error. SQL errors (PostgresException) are intentionally left alone so
// real bugs still surface normally.
public class DatabaseUnavailableExceptionHandler : IExceptionHandler
{
    private readonly ILogger<DatabaseUnavailableExceptionHandler> _logger;

    public DatabaseUnavailableExceptionHandler(ILogger<DatabaseUnavailableExceptionHandler> logger)
    {
        _logger = logger;
    }

    public async ValueTask<bool> TryHandleAsync(
        HttpContext httpContext,
        Exception exception,
        CancellationToken cancellationToken)
    {
        if (!IsDatabaseUnavailable(exception))
            return false;

        _logger.LogError(exception, "Database unavailable while handling {Path}.", httpContext.Request.Path);

        var problem = new ProblemDetails
        {
            Status = StatusCodes.Status503ServiceUnavailable,
            Title = "Database unavailable",
            Detail = "The service could not reach its database. Please try again shortly."
        };

        httpContext.Response.StatusCode = StatusCodes.Status503ServiceUnavailable;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }

    // Connection-level failures throw the base NpgsqlException (often wrapping a
    // SocketException or TimeoutException); SQL errors throw the PostgresException
    // subclass, which we deliberately skip.
    private static bool IsDatabaseUnavailable(Exception? exception)
    {
        for (var current = exception; current is not null; current = current.InnerException)
        {
            if (current is SocketException)
                return true;
            if (current is NpgsqlException and not PostgresException)
                return true;
        }

        return false;
    }
}
