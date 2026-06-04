namespace SimplePrep.CartHandoff.Functions.Dtos;

public record CartHandoffResponse(
    string Platform,
    string HandoffType,
    Uri? Url,
    string? Method,
    Uri? ActionUrl,
    Dictionary<string, string>? Fields
);
