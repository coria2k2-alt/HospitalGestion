using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Security;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;

namespace HospitalGestion.Application.Services;

public class UsuarioService : IUsuarioService
{
    private const int LongitudMinimaPassword = 8;

    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IRolRepository _rolRepository;
    private readonly IPasswordHasher _passwordHasher;

    public UsuarioService(
        IUsuarioRepository usuarioRepository,
        IRolRepository rolRepository,
        IPasswordHasher passwordHasher)
    {
        _usuarioRepository = usuarioRepository;
        _rolRepository = rolRepository;
        _passwordHasher = passwordHasher;
    }

    public async Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(CancellationToken cancellationToken = default)
    {
        var usuarios = await _usuarioRepository.ObtenerTodosAsync(cancellationToken);
        var roles = await _rolRepository.ObtenerTodosAsync(cancellationToken);
        var rolesPorId = roles.ToDictionary(rol => rol.Id, rol => rol.Nombre);

        return usuarios
            .Select(usuario => UsuarioMapper.ToDto(usuario, rolesPorId.GetValueOrDefault(usuario.RolId, string.Empty)))
            .ToList();
    }

    public async Task<UsuarioDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken);

        return UsuarioMapper.ToDto(usuario, rol?.Nombre ?? string.Empty);
    }

    public async Task<UsuarioDto> CrearAsync(CrearUsuarioRequestDto request, CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        ValidarDatosBasicos(request.Nombre, request.Apellido, request.Email, request.Dni);
        ValidarPassword(request.Password);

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

        var rol = await _rolRepository.ObtenerPorIdAsync(request.RolId, cancellationToken)
            ?? throw new NotFoundException("El rol indicado no existe.");

        var usuario = new Usuario
        {
            Nombre = request.Nombre.Trim(),
            Apellido = request.Apellido.Trim(),
            Email = email,
            Dni = dni,
            PasswordHash = _passwordHasher.Hash(request.Password),
            RolId = rol.Id,
            Rol = rol
        };

        AsignarPerfilPorRol(usuario, rol.Nombre, request);

        var creado = await _usuarioRepository.AgregarAsync(usuario, cancellationToken);

        return UsuarioMapper.ToDto(creado, rol.Nombre);
    }

    public async Task<UsuarioDto> ActualizarAsync(
        int id,
        ActualizarUsuarioRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        ValidarDatosBasicos(request.Nombre, request.Apellido, request.Email, request.Dni);

        var email = NormalizarEmail(request.Email);
        var dni = NormalizarDni(request.Dni);

        if (!string.Equals(email, usuario.Email, StringComparison.OrdinalIgnoreCase)
            && await _usuarioRepository.ExisteEmailAsync(email, cancellationToken))
        {
            throw new ConflictException("Ya existe un usuario con el email indicado.");
        }

        if (!string.Equals(dni, usuario.Dni, StringComparison.OrdinalIgnoreCase)
            && await _usuarioRepository.ExisteDniAsync(dni, cancellationToken))
        {
            throw new ConflictException("Ya existe un usuario con el DNI indicado.");
        }

        usuario.Nombre = request.Nombre.Trim();
        usuario.Apellido = request.Apellido.Trim();
        usuario.Email = email;
        usuario.Dni = dni;
        usuario.Estado = request.Estado;

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken);

        if (rol is not null)
        {
            ActualizarPerfilPorRol(usuario, rol.Nombre, request);
        }

        await _usuarioRepository.ActualizarAsync(usuario, cancellationToken);

        return UsuarioMapper.ToDto(usuario, rol?.Nombre ?? string.Empty);
    }

    public async Task EliminarAsync(int id, CancellationToken cancellationToken = default)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        await _usuarioRepository.EliminarAsync(usuario, cancellationToken);
    }

    private static void AsignarPerfilPorRol(Usuario usuario, string nombreRol, CrearUsuarioRequestDto request)
    {
        switch (nombreRol)
        {
            case RolesSistema.Administrador:
                if (string.IsNullOrWhiteSpace(request.Cargo))
                {
                    throw new ValidationException("El cargo es obligatorio para un administrador.");
                }

                usuario.Administrador = new Administrador { Cargo = request.Cargo.Trim() };
                break;

            case RolesSistema.Medico:
                if (string.IsNullOrWhiteSpace(request.Matricula))
                {
                    throw new ValidationException("La matrícula es obligatoria para un médico.");
                }

                usuario.Medico = new Medico
                {
                    Matricula = request.Matricula.Trim(),
                    TelefonoContacto = request.TelefonoContacto?.Trim() ?? string.Empty
                };
                break;

            case RolesSistema.Paciente:
                if (request.FechaNacimiento is null)
                {
                    throw new ValidationException("La fecha de nacimiento es obligatoria para un paciente.");
                }

                if (request.FechaNacimiento.Value.Date > DateTime.UtcNow.Date)
                {
                    throw new ValidationException("La fecha de nacimiento no puede ser futura.");
                }

                usuario.Paciente = new Paciente
                {
                    FechaNacimiento = request.FechaNacimiento.Value,
                    Direccion = request.Direccion?.Trim(),
                    Telefono = request.Telefono?.Trim(),
                    ObraSocial = request.ObraSocial?.Trim(),
                    NumeroAfiliado = request.NumeroAfiliado?.Trim()
                };
                break;

            default:
                throw new ValidationException($"Rol '{nombreRol}' no soportado.");
        }
    }

    private static void ActualizarPerfilPorRol(Usuario usuario, string nombreRol, ActualizarUsuarioRequestDto request)
    {
        switch (nombreRol)
        {
            case RolesSistema.Administrador:
                if (request.Cargo is not null)
                {
                    usuario.Administrador ??= new Administrador { UsuarioId = usuario.Id };
                    usuario.Administrador.Cargo = request.Cargo.Trim();
                }

                break;

            case RolesSistema.Medico:
                if (request.Matricula is not null)
                {
                    if (string.IsNullOrWhiteSpace(request.Matricula))
                    {
                        throw new ValidationException("La matrícula no puede estar vacía.");
                    }

                    usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                    usuario.Medico.Matricula = request.Matricula.Trim();
                }

                if (request.TelefonoContacto is not null)
                {
                    usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                    usuario.Medico.TelefonoContacto = request.TelefonoContacto.Trim();
                }

                break;

            case RolesSistema.Paciente:
                if (request.FechaNacimiento is not null)
                {
                    if (request.FechaNacimiento.Value.Date > DateTime.UtcNow.Date)
                    {
                        throw new ValidationException("La fecha de nacimiento no puede ser futura.");
                    }

                    usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                    usuario.Paciente.FechaNacimiento = request.FechaNacimiento.Value;
                }

                if (request.Direccion is not null)
                {
                    usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                    usuario.Paciente.Direccion = request.Direccion.Trim();
                }

                if (request.Telefono is not null)
                {
                    usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                    usuario.Paciente.Telefono = request.Telefono.Trim();
                }

                if (request.ObraSocial is not null)
                {
                    usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                    usuario.Paciente.ObraSocial = request.ObraSocial.Trim();
                }

                if (request.NumeroAfiliado is not null)
                {
                    usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                    usuario.Paciente.NumeroAfiliado = request.NumeroAfiliado.Trim();
                }

                break;
        }
    }

    private static void ValidarDatosBasicos(string nombre, string apellido, string email, string dni)
    {
        if (string.IsNullOrWhiteSpace(nombre))
        {
            throw new ValidationException("El nombre es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(apellido))
        {
            throw new ValidationException("El apellido es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(email))
        {
            throw new ValidationException("El email es obligatorio.");
        }

        if (string.IsNullOrWhiteSpace(dni))
        {
            throw new ValidationException("El DNI es obligatorio.");
        }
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
