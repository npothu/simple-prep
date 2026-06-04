namespace SimplePrep.Api.Dtos;

public record CartHandoffResponse(
  String Platform,
  String HandoffType,
  String url
)