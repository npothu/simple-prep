# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY ["SimplePrep.Api.csproj", "./"]
RUN dotnet restore "SimplePrep.Api.csproj"

COPY . .
RUN dotnet publish "SimplePrep.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

# Container Apps ingress forwards plain HTTP to this port.
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

ENTRYPOINT ["dotnet", "SimplePrep.Api.dll"]
