using System.Text.Json.Serialization;
using HospitalGestion.API.Extensions;
using HospitalGestion.API.Middleware;
using HospitalGestion.API.OpenApi;

var builder = WebApplication.CreateBuilder(args);

if (builder.Environment.IsDevelopment())
{
    builder.Host.UseDefaultServiceProvider(options =>
    {
        options.ValidateOnBuild = true;
        options.ValidateScopes = true;
    });
}

builder.Services.AddOpenApi(options =>
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>());
builder.Services
    .AddControllers()
    .AddJsonOptions(options =>
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
builder.Services.AddProblemDetails();
builder.Services.AgregarCorsFrontend(builder.Configuration);

builder.Services
    .AgregarPersistencia(builder.Configuration)
    .AgregarServiciosAplicacion(builder.Configuration)
    .AgregarChatbot(builder.Configuration)
    .AgregarSeguridadJwt(builder.Configuration);
builder.Services.AgregarRateLimitingChatbot();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseStatusCodePages();
app.UseRouting();
app.UseCors(CorsExtensions.PolicyName);
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.UseSwaggerUI(options =>
        options.SwaggerEndpoint("/openapi/v1.json", "HospitalGestion API v1"));
}

app.MapControllers();

app.Run();

public partial class Program
{
}
