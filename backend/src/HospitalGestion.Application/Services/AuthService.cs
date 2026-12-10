using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Auth;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Security;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Services;

public class AuthService : IAuthService
{
    private const int LongitudMinimaPassword = 8;

    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IRolRepository _rolRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtTokenGenerator _jwtTokenGenerator;

    public AuthService(
        IUsuarioRepository usuarioRepository,
        IRolRepository rolRepository,
        IPasswordHasher passwordHasher,
        IJwtTokenGenerator jwtTokenGenerator)
    {
        _usuarioRepository = usuarioRepository;
        _rolRepository = rolRepository;
        _passwordHasher = passwordHasher;
        _jwtTokenGenerator = jwtTokenGenerator;
    }

    public async Task<AuthResponseDto> RegistroPacienteAsync(
        RegistroPacienteRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        ValidarPassword(request.Password);

        if (string.IsNullOrWhiteSpace(request.Nombre))
        {
            throw new ValidationException("El nombre es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(request.Apellido))
        {
            throw new ValidationException("El apellido es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(request.Email))
        {
            throw new ValidationException("El email es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(request.Dni))
        {
            throw new ValidationException("El DNI es obligatorio.");
        }

        if (request.FechaNacimiento == default)
        {
            throw new ValidationException("La fecha de nacimiento es obligatoria.");
        }

        if (request.FechaNacimiento.Date > DateTime.UtcNow.Date)
        {
            throw new ValidationException("La fecha de nacimiento no puede ser futura.");
        }

        var email = NormalizarEmail(request.Email);
        var dni = NormalizarDni(request.Dni);

        if (await _usuarioRepository.ExisteEmailAsync(email, cancellationToken))
        {
            throw new ConflictException("Ya existe un usuario con el email indicado.");
        }

        if (await _usuarioRepository.ExisteDniAsync(dni, cancellationToken))
        {
            throw new ConflictException("Ya existe un usuario con el DNI indicado.");
        }

        var rol = await _rolRepository.ObtenerPorNombreAsync(RolesSistema.Paciente, cancellationToken)
            ?? throw new NotFoundException("No existe el rol 'Paciente'.");

        var usuario = new Usuario
        {
            Nombre = request.Nombre.Trim(),
            Apellido = request.Apellido.Trim(),
            Email = email,
            Dni = dni,
            PasswordHash = _passwordHasher.Hash(request.Password),
            Estado = EstadoUsuario.Activo,
            FechaCreacion = DateTime.UtcNow,
            RolId = rol.Id,
            Rol = rol,
            Paciente = new Paciente
            {
                FechaNacimiento = request.FechaNacimiento,
                Direccion = request.Direccion?.Trim(),
                Telefono = request.Telefono?.Trim(),
                ObraSocial = request.ObraSocial?.Trim(),
                NumeroAfiliado = request.NumeroAfiliado?.Trim()
            }
        };

        var creado = await _usuarioRepository.AgregarAsync(usuario, cancellationToken);

        return ConstruirRespuesta(creado, rol);
    }

    public async Task<AuthResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Password))
        {
            throw new ValidationException("El email y la contraseña son obligatorios.");
        }

        var email = NormalizarEmail(request.Email);

        var usuario = await _usuarioRepository.ObtenerPorEmailAsync(email, cancellationToken)
            ?? throw new UnauthorizedException("Credenciales inválidas.");

        if (!_passwordHasher.Verify(request.Password, usuario.PasswordHash))
        {
            throw new UnauthorizedException("Credenciales inválidas.");
        }

        if (usuario.Estado != EstadoUsuario.Activo)
        {
            throw new ForbiddenException("El usuario no está habilitado para iniciar sesión.");
        }

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken)
            ?? throw new NotFoundException("No se encontró el rol del usuario.");

        return ConstruirRespuesta(usuario, rol);
    }

    private AuthResponseDto ConstruirRespuesta(Usuario usuario, Rol rol)
    {
        var tipoRol = RolesSistema.ATipoRol(rol.Nombre);

        return new AuthResponseDto
        {
            Token = _jwtTokenGenerator.GenerarToken(usuario.Id, usuario.Email, tipoRol),
            UsuarioId = usuario.Id,
            Email = usuario.Email,
            NombreCompleto = $"{usuario.Nombre} {usuario.Apellido}".Trim(),
            Rol = tipoRol
        };
    }

    private static void ValidarPassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password))
        {
            throw new ValidationException("La contraseña es obligatoria.");
        }

        if (password.Length < LongitudMinimaPassword)
        {
            throw new ValidationException($"La contraseña debe tener al menos {LongitudMinimaPassword} caracteres.");
        }
    }

    private static string NormalizarEmail(string email) => email.Trim().ToLowerInvariant();

    private static string NormalizarDni(string dni) => dni.Trim();
}
