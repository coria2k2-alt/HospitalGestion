using HospitalGestion.Application.Common;
using HospitalGestion.Application.DTOs.Usuarios;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Interfaces.Repositories;
using HospitalGestion.Application.Interfaces.Security;
using HospitalGestion.Application.Interfaces.Services;
using HospitalGestion.Application.Mappings;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Services;

public class UsuarioService : IUsuarioService
{
    private const int LongitudMinimaPassword = 8;
    private const int MatriculaMaxLength = 50;
    private const int TelefonoContactoMaxLength = 30;

    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IRolRepository _rolRepository;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IEspecialidadRepository _especialidadRepository;

    public UsuarioService(
        IUsuarioRepository usuarioRepository,
        IRolRepository rolRepository,
        IPasswordHasher passwordHasher,
        IEspecialidadRepository especialidadRepository)
    {
        _usuarioRepository = usuarioRepository;
        _rolRepository = rolRepository;
        _passwordHasher = passwordHasher;
        _especialidadRepository = especialidadRepository;
    }

    public async Task<IReadOnlyList<UsuarioDto>> ObtenerTodosAsync(
        string? rol = null,
        EstadoUsuario? estado = null,
        string? busqueda = null,
        CancellationToken cancellationToken = default)
    {
        if (estado.HasValue && !Enum.IsDefined(estado.Value))
        {
            throw new ValidationException("El estado indicado no es válido.");
        }

        var usuarios = await _usuarioRepository.ObtenerTodosAsync(cancellationToken);
        var roles = await _rolRepository.ObtenerTodosAsync(cancellationToken);
        var rolesPorId = roles.ToDictionary(rol => rol.Id, rol => rol.Nombre);

        var rolBuscado = string.IsNullOrWhiteSpace(rol) ? null : rol.Trim();
        var textoBuscado = string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim();

        return usuarios
            .Select(usuario => new
            {
                Usuario = usuario,
                RolNombre = rolesPorId.GetValueOrDefault(usuario.RolId, string.Empty)
            })
            .Where(item => rolBuscado is null
                || string.Equals(item.RolNombre, rolBuscado, StringComparison.OrdinalIgnoreCase))
            .Where(item => !estado.HasValue || item.Usuario.Estado == estado.Value)
            .Where(item => textoBuscado is null
                || item.Usuario.Nombre.Contains(textoBuscado, StringComparison.OrdinalIgnoreCase)
                || item.Usuario.Apellido.Contains(textoBuscado, StringComparison.OrdinalIgnoreCase)
                || item.Usuario.Email.Contains(textoBuscado, StringComparison.OrdinalIgnoreCase)
                || item.Usuario.Dni.Contains(textoBuscado, StringComparison.OrdinalIgnoreCase))
            .Select(item => UsuarioMapper.ToDto(item.Usuario, item.RolNombre))
            .ToList();
    }

    public async Task<UsuarioDto> ObtenerPorIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken);

        return UsuarioMapper.ToDto(usuario, rol?.Nombre ?? string.Empty);
    }

    public async Task<PerfilUsuarioDto> ObtenerPerfilAsync(int id, CancellationToken cancellationToken = default)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken);

        return UsuarioMapper.ToPerfilDto(usuario, rol?.Nombre ?? string.Empty);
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

        if (!string.Equals(rol.Nombre, RolesSistema.Administrador, StringComparison.OrdinalIgnoreCase)
            && !string.Equals(rol.Nombre, RolesSistema.Medico, StringComparison.OrdinalIgnoreCase))
        {
            throw new ValidationException(
                "El alta administrativa solo permite usuarios con rol Administrador o Medico.");
        }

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

        await AsignarPerfilPorRolAsync(usuario, rol.Nombre, request, cancellationToken);

        var creado = await _usuarioRepository.AgregarAsync(usuario, cancellationToken);

        return UsuarioMapper.ToDto(creado, rol.Nombre);
    }

    public async Task<UsuarioDto> ActualizarAsync(
        int id,
        ActualizarUsuarioRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (!Enum.IsDefined(request.Estado))
        {
            throw new ValidationException("El estado indicado no es válido.");
        }

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        ValidarDatosBasicos(request.Nombre, request.Apellido, request.Email, request.Dni);

        var email = NormalizarEmail(request.Email);
        var dni = NormalizarDni(request.Dni);

        await ValidarUnicidadAsync(usuario, email, dni, cancellationToken);

        usuario.Nombre = request.Nombre.Trim();
        usuario.Apellido = request.Apellido.Trim();
        usuario.Email = email;
        usuario.Dni = dni;
        usuario.Estado = request.Estado;

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken);

        if (rol is not null)
        {
            await ActualizarPerfilPorRolAsync(usuario, rol.Nombre, request, cancellationToken);
        }

        await _usuarioRepository.ActualizarAsync(usuario, cancellationToken);

        return UsuarioMapper.ToDto(usuario, rol?.Nombre ?? string.Empty);
    }

    public async Task<PerfilUsuarioDto> ActualizarPerfilAsync(
        int id,
        ActualizarPerfilRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        ValidarDatosBasicos(request.Nombre, request.Apellido, request.Email, request.Dni);

        var email = NormalizarEmail(request.Email);
        var dni = NormalizarDni(request.Dni);

        await ValidarUnicidadAsync(usuario, email, dni, cancellationToken);

        usuario.Nombre = request.Nombre.Trim();
        usuario.Apellido = request.Apellido.Trim();
        usuario.Email = email;
        usuario.Dni = dni;

        var rol = await _rolRepository.ObtenerPorIdAsync(usuario.RolId, cancellationToken)
            ?? throw new NotFoundException("No se encontró el rol del usuario.");

        ActualizarPerfilPropio(usuario, rol.Nombre, request);

        await _usuarioRepository.ActualizarAsync(usuario, cancellationToken);

        return UsuarioMapper.ToPerfilDto(usuario, rol.Nombre);
    }

    public async Task CambiarEstadoAsync(
        int id,
        EstadoUsuario estado,
        CancellationToken cancellationToken = default)
    {
        if (!Enum.IsDefined(estado) || estado == EstadoUsuario.Pendiente)
        {
            throw new ValidationException("El estado indicado no es válido. Use Activo o Inactivo.");
        }

        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        usuario.Estado = estado;

        await _usuarioRepository.ActualizarAsync(usuario, cancellationToken);
    }

    public async Task EliminarAsync(int id, CancellationToken cancellationToken = default)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(id, cancellationToken)
            ?? throw new NotFoundException("No se encontró el usuario indicado.");

        await _usuarioRepository.EliminarAsync(usuario, cancellationToken);
    }

    private async Task ValidarUnicidadAsync(
        Usuario usuario,
        string email,
        string dni,
        CancellationToken cancellationToken)
    {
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
    }

    private async Task AsignarPerfilPorRolAsync(
        Usuario usuario,
        string nombreRol,
        CrearUsuarioRequestDto request,
        CancellationToken cancellationToken)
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

                ValidarLongitudMatricula(request.Matricula);
                var telefonoContacto = request.TelefonoContacto?.Trim() ?? string.Empty;
                ValidarLongitudTelefonoContacto(telefonoContacto);

                if (!request.EspecialidadId.HasValue)
                {
                    throw new ValidationException("La especialidad es obligatoria para un médico.");
                }

                var especialidad = await ObtenerEspecialidadAsignableAsync(
                    request.EspecialidadId.Value,
                    cancellationToken);

                usuario.Medico = new Medico
                {
                    Matricula = request.Matricula.Trim(),
                    TelefonoContacto = telefonoContacto,
                    EspecialidadId = especialidad.Id,
                    Especialidad = especialidad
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

    private async Task ActualizarPerfilPorRolAsync(
        Usuario usuario,
        string nombreRol,
        ActualizarUsuarioRequestDto request,
        CancellationToken cancellationToken)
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

                    ValidarLongitudMatricula(request.Matricula);
                    usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                    usuario.Medico.Matricula = request.Matricula.Trim();
                }

                if (request.TelefonoContacto is not null)
                {
                    var telefonoContacto = request.TelefonoContacto.Trim();
                    ValidarLongitudTelefonoContacto(telefonoContacto);
                    usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                    usuario.Medico.TelefonoContacto = telefonoContacto;
                }

                if (request.EspecialidadId.HasValue
                    && usuario.Medico?.EspecialidadId != request.EspecialidadId.Value)
                {
                    if (usuario.Medico is null && string.IsNullOrWhiteSpace(request.Matricula))
                    {
                        throw new ValidationException("La matrícula es obligatoria para un médico.");
                    }

                    var especialidad = await ObtenerEspecialidadAsignableAsync(
                        request.EspecialidadId.Value,
                        cancellationToken);

                    usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                    usuario.Medico.EspecialidadId = especialidad.Id;
                    usuario.Medico.Especialidad = especialidad;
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

    private static void ActualizarPerfilPropio(
        Usuario usuario,
        string nombreRol,
        ActualizarPerfilRequestDto request)
    {
        switch (nombreRol)
        {
            case RolesSistema.Administrador:
                if (string.IsNullOrWhiteSpace(request.Cargo))
                {
                    throw new ValidationException("El cargo es obligatorio para un administrador.");
                }

                usuario.Administrador ??= new Administrador { UsuarioId = usuario.Id };
                usuario.Administrador.Cargo = request.Cargo.Trim();
                break;

            case RolesSistema.Medico:
                if (string.IsNullOrWhiteSpace(request.Matricula))
                {
                    throw new ValidationException("La matrícula es obligatoria para un médico.");
                }

                usuario.Medico ??= new Medico { UsuarioId = usuario.Id };
                usuario.Medico.Matricula = request.Matricula.Trim();
                usuario.Medico.TelefonoContacto = request.TelefonoContacto?.Trim() ?? string.Empty;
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

                usuario.Paciente ??= new Paciente { UsuarioId = usuario.Id };
                usuario.Paciente.FechaNacimiento = request.FechaNacimiento.Value;
                usuario.Paciente.Direccion = request.Direccion?.Trim();
                usuario.Paciente.Telefono = request.Telefono?.Trim();
                usuario.Paciente.ObraSocial = request.ObraSocial?.Trim();
                usuario.Paciente.NumeroAfiliado = request.NumeroAfiliado?.Trim();
                break;

            default:
                throw new ValidationException($"Rol '{nombreRol}' no soportado.");
        }
    }

    private async Task<Especialidad> ObtenerEspecialidadAsignableAsync(
        int especialidadId,
        CancellationToken cancellationToken)
    {
        if (especialidadId <= 0)
        {
            throw new ValidationException("La especialidad indicada no es válida.");
        }

        var especialidad = await _especialidadRepository.ObtenerPorIdAsync(especialidadId, cancellationToken)
            ?? throw new NotFoundException("No se encontró la especialidad indicada.");

        if (!especialidad.Activa)
        {
            throw new ValidationException("La especialidad indicada no está activa.");
        }

        return especialidad;
    }

    private static void ValidarLongitudMatricula(string matricula)
    {
        if (matricula.Trim().Length > MatriculaMaxLength)
        {
            throw new ValidationException($"La matrícula no puede superar los {MatriculaMaxLength} caracteres.");
        }
    }

    private static void ValidarLongitudTelefonoContacto(string telefonoContacto)
    {
        if (telefonoContacto.Length > TelefonoContactoMaxLength)
        {
            throw new ValidationException(
                $"El teléfono de contacto no puede superar los {TelefonoContactoMaxLength} caracteres.");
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
