# Stage 1: Build Angular frontend
FROM node:22-alpine AS frontend-build
WORKDIR /src/saathi-frontend
COPY saathi-frontend/package*.json ./
RUN npm ci
COPY saathi-frontend/ ./
RUN npm run build

# Stage 2: Build and publish ASP.NET Core backend
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /src
COPY saathi-backend/saathi-backend.csproj saathi-backend/
RUN dotnet restore saathi-backend/saathi-backend.csproj
COPY saathi-backend/ saathi-backend/
RUN dotnet publish saathi-backend/saathi-backend.csproj -c Release -o /app/publish /p:UseAppHost=false

# Stage 3: Final single-container runtime serving SPA + API
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=backend-build /app/publish ./
COPY --from=frontend-build /src/saathi-frontend/dist/saathi-frontend/browser ./wwwroot

ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

CMD ["sh", "-c", "dotnet saathi-backend.dll --urls http://0.0.0.0:${PORT:-8080}"]
