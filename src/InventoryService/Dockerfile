FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["Shared/Grpc.Contracts/Grpc.Contracts.csproj", "Shared/Grpc.Contracts/"]
COPY ["InventoryService/Inventory.Domain/Inventory.Domain.csproj", "InventoryService/Inventory.Domain/"]
COPY ["InventoryService/Inventory.Application/Inventory.Application.csproj", "InventoryService/Inventory.Application/"]
COPY ["InventoryService/Inventory.Infrastructure/Inventory.Infrastructure.csproj", "InventoryService/Inventory.Infrastructure/"]
COPY ["InventoryService/Inventory.Api/Inventory.Api.csproj", "InventoryService/Inventory.Api/"]
RUN dotnet restore "InventoryService/Inventory.Api/Inventory.Api.csproj"
COPY . .
RUN dotnet publish "InventoryService/Inventory.Api/Inventory.Api.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 5001 5003
ENTRYPOINT ["dotnet", "Inventory.Api.dll"]
