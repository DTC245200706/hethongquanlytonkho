FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["Shared/Grpc.Contracts/Grpc.Contracts.csproj", "Shared/Grpc.Contracts/"]
COPY ["OrderService/Order.Domain/Order.Domain.csproj", "OrderService/Order.Domain/"]
COPY ["OrderService/Order.Application/Order.Application.csproj", "OrderService/Order.Application/"]
COPY ["OrderService/Order.Infrastructure/Order.Infrastructure.csproj", "OrderService/Order.Infrastructure/"]
COPY ["OrderService/Order.Api/Order.Api.csproj", "OrderService/Order.Api/"]
RUN dotnet restore "OrderService/Order.Api/Order.Api.csproj"
COPY . .
RUN dotnet publish "OrderService/Order.Api/Order.Api.csproj" -c Release -o /app/publish

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .
EXPOSE 5002
ENTRYPOINT ["dotnet", "Order.Api.dll"]
