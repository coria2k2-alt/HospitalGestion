using System.Security.Claims;
using System.Text;
using HospitalGestion.API.Authorization;
using HospitalGestion.Application.Interfaces.Chatbot;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Security;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Interfaces.Time;
using HospitalGestion.Application.Security;
using HospitalGestion.Application.Services;
using HospitalGestion.Infrastructure.Chatbot;
using HospitalGestion.Infrastructure.Persistence;
using HospitalGestion.Infrastructure.Persistence.Repositories;
using HospitalGestion.Infrastructure.Security;
using HospitalGestion.Infrastructure.Time;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace HospitalGestion.API.Extensions;

public static class ServiceCollectionExtensions
{
    public static IServiceCollection AgregarPersistencia(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection");

        if (string.IsNullOrWhiteSpace(connectionString))
        {
            throw new InvalidOperationException(
                "Falta la cadena de conexión 'ConnectionStrings:DefaultConnection'.");
        }

        services.AddDbContext<AppDbContext>(options =>
            options.UseSqlServer(connectionString, sqlServer =>
                sqlServer.MigrationsAssembly(typeof(AppDbContext).Assembly.GetName().Name)));

        services.AddScoped<IUsuarioRepository, UsuarioRepository>();
        services.AddScoped<IRolRepository, RolRepository>();
        services.AddScoped<IEspecialidadRepository, EspecialidadRepository>();
        services.AddScoped<IDisponibilidadHorariaRepository, DisponibilidadHorariaRepository>();
        services.AddScoped<ITurnoRepository, TurnoRepository>();
        services.AddScoped<IMedicoRepository, MedicoRepository>();
        services.AddScoped<IPacienteRepository, PacienteRepository>();
        services.AddScoped<IAtencionMedicaRepository, AtencionMedicaRepository>();
        services.AddScoped<IEntradaHistoriaClinicaRepository, EntradaHistoriaClinicaRepository>();
        services.AddScoped<IRecetaMedicaRepository, RecetaMedicaRepository>();

        return services;
    }

    public static IServiceCollection AgregarServiciosAplicacion(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUsuarioService, UsuarioService>();
        services.AddScoped<IEspecialidadService, EspecialidadService>();
        services.AddScoped<IMedicoService, MedicoService>();
        services.AddScoped<IDisponibilidadHorariaService, DisponibilidadHorariaService>();
        services.AddScoped<ITurnoService, TurnoService>();
        services.AddScoped<IAtencionMedicaService, AtencionMedicaService>();
        services.AddScoped<IRecetaMedicaService, RecetaMedicaService>();
        services.AddScoped<IPasswordHasher, Pbkdf2PasswordHasher>();

        services.AddOptions<AgendaOptions>()
            .Bind(configuration.GetSection(AgendaOptions.SectionName))
            .Validate(
                options => !string.IsNullOrWhiteSpace(options.ZonaHoraria),
                "Agenda:ZonaHoraria es obligatoria.")
            .Validate(
                options =>
                {
                    try
                    {
                        ZonaHorariaResolver.Resolver(options.ZonaHoraria);
                        return true;
                    }
                    catch (InvalidOperationException)
                    {
                        return false;
                    }
                },
                "Agenda:ZonaHoraria no es una zona horaria válida.")
            .ValidateOnStart();

        services.AddScoped<IRelojHospitalario, RelojHospitalario>();

        return services;
    }

    public static IServiceCollection AgregarChatbot(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddOptions<ChatbotOptions>()
            .Bind(configuration.GetSection(ChatbotOptions.SectionName))
            .Validate(
                options => options.TimeoutSeconds is >= 1 and <= 30,
                "Chatbot:TimeoutSeconds debe estar entre 1 y 30.")
            .Validate(
                options => options.RateLimitPermits is >= 1 and <= 100,
                "Chatbot:RateLimitPermits debe estar entre 1 y 100.")
            .Validate(
                options => options.RateLimitWindowSeconds is >= 1 and <= 300,
                "Chatbot:RateLimitWindowSeconds debe estar entre 1 y 300.")
            .Validate(
                options => string.IsNullOrWhiteSpace(options.WebhookUrl)
                    || (Uri.TryCreate(options.WebhookUrl, UriKind.Absolute, out var uri)
                        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)),
                "Chatbot:WebhookUrl debe ser una URL absoluta http o https.")
            .Validate(
                options => string.IsNullOrWhiteSpace(options.ApiKey)
                    || !string.IsNullOrWhiteSpace(options.ApiKeyHeaderName),
                "Chatbot:ApiKeyHeaderName es obligatorio cuando se configura Chatbot:ApiKey.")
            .ValidateOnStart();

        services.AddScoped<ProveedorChatbotInstitucional>();
        services.AddHttpClient<ProveedorChatbotHttp>((serviceProvider, client) =>
        {
            var options = serviceProvider
                .GetRequiredService<IOptions<ChatbotOptions>>()
                .Value;
            client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
        });
        services.AddScoped<IProveedorChatbot>(serviceProvider =>
        {
            var options = serviceProvider
                .GetRequiredService<IOptions<ChatbotOptions>>()
                .Value;
            return string.IsNullOrWhiteSpace(options.WebhookUrl)
                ? serviceProvider.GetRequiredService<ProveedorChatbotInstitucional>()
                : serviceProvider.GetRequiredService<ProveedorChatbotHttp>();
        });
        services.AddScoped<IChatbotService, ChatbotService>();

        return services;
    }

    public static IServiceCollection AgregarSeguridadJwt(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .ValidateDataAnnotations()
            .Validate(
                options => Encoding.UTF8.GetByteCount(options.Key) >= 32,
                "Jwt:Key debe tener al menos 32 bytes para firmar con HS256.")
            .ValidateOnStart();

        var jwtOptions = configuration.GetSection(JwtOptions.SectionName).Get<JwtOptions>()
            ?? throw new InvalidOperationException("Falta la sección 'Jwt' en la configuración.");

        if (string.IsNullOrWhiteSpace(jwtOptions.Issuer)
            || string.IsNullOrWhiteSpace(jwtOptions.Audience)
            || string.IsNullOrWhiteSpace(jwtOptions.Key)
            || Encoding.UTF8.GetByteCount(jwtOptions.Key) < 32)
        {
            throw new InvalidOperationException(
                "Jwt:Issuer, Jwt:Audience y Jwt:Key (mínimo 32 bytes) son obligatorios.");
        }

        var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtOptions.Key));

        services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
            .AddJwtBearer(options =>
            {
                options.MapInboundClaims = false;
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true,
                    ValidateAudience = true,
                    ValidateLifetime = true,
                    ValidateIssuerSigningKey = true,
                    ValidIssuer = jwtOptions.Issuer,
                    ValidAudience = jwtOptions.Audience,
                    IssuerSigningKey = signingKey,
                    ClockSkew = TimeSpan.Zero,
                    NameClaimType = ClaimTypes.NameIdentifier,
                    RoleClaimType = ClaimTypes.Role
                };
            });

        services.AddAuthorization(options => PoliticasAutorizacion.Registrar(options));
        services.AddScoped<IJwtTokenGenerator, JwtTokenGenerator>();

        return services;
    }
}
