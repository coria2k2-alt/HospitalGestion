# syntax=docker/dockerfile:1

FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src

COPY src/HospitalGestion.Domain/HospitalGestion.Domain.csproj src/HospitalGestion.Domain/
COPY src/HospitalGestion.Application/HospitalGestion.Application.csproj src/HospitalGestion.Application/
COPY src/HospitalGestion.Infrastructure/HospitalGestion.Infrastructure.csproj src/HospitalGestion.Infrastructure/
COPY src/HospitalGestion.API/HospitalGestion.API.csproj src/HospitalGestion.API/

RUN dotnet restore src/HospitalGestion.API/HospitalGestion.API.csproj

COPY src/ src/
RUN dotnet publish src/HospitalGestion.API/HospitalGestion.API.csproj \
    -c Release \
    -o /app/publish \
    --no-restore \
    /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:9.0 AS runtime
WORKDIR /app

ENV ASPNETCORE_URLS=http://+:8080 \
    DOTNET_RUNNING_IN_CONTAINER=true

EXPOSE 8080

COPY --from=build /app/publish .
USER app

ENTRYPOINT ["dotnet", "HospitalGestion.API.dll"]
