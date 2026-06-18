using System.Net.Sockets;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using Npgsql;
using SimplePrep.Api.Middleware;
using Xunit;

namespace SimplePrep.Api.Tests.Middleware;

public class DatabaseUnavailableExceptionHandlerTests
{
    private static readonly DatabaseUnavailableExceptionHandler Handler =
        new(NullLogger<DatabaseUnavailableExceptionHandler>.Instance);

    [Fact]
    public async Task Returns503_WhenConnectionRefused()
    {
        // Mirrors the real chain: EF wraps the Npgsql failure, which wraps the socket error.
        var exception = new InvalidOperationException(
            "transient failure",
            new NpgsqlException("Failed to connect", new SocketException((int)SocketError.ConnectionRefused)));
        var context = NewContext();

        var handled = await Handler.TryHandleAsync(context, exception, CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(StatusCodes.Status503ServiceUnavailable, context.Response.StatusCode);
    }

    [Fact]
    public async Task DoesNotHandle_PostgresSqlError()
    {
        // A SQL error (e.g. unique violation) is a real fault, not the DB being down.
        var exception = new PostgresException("duplicate key", "ERROR", "ERROR", "23505");
        var context = NewContext();

        var handled = await Handler.TryHandleAsync(context, exception, CancellationToken.None);

        Assert.False(handled);
    }

    [Fact]
    public async Task DoesNotHandle_UnrelatedException()
    {
        var context = NewContext();

        var handled = await Handler.TryHandleAsync(
            context, new InvalidOperationException("a genuine bug"), CancellationToken.None);

        Assert.False(handled);
    }

    private static DefaultHttpContext NewContext()
    {
        return new DefaultHttpContext { Response = { Body = new MemoryStream() } };
    }
}
