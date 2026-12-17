using HospitalGestion.Application.DTOs.Auth;
using HospitalGestion.Application.Exceptions;
using HospitalGestion.Application.Services;
using HospitalGestion.Domain.Entities;
using HospitalGestion.Domain.Enums;
using HospitalGestion.Tests.Application.Fakes;

namespace HospitalGestion.Tests.Application;

public class AuthServiceTests
{
    private static (AuthService Servicio, InMemoryUsuarioRepository Usuarios, FakeJwtTokenGenerator Jwt, FakePasswordHasher Hasher)
        CrearServicio(params Usuario[] usuarios)
    {
        var roles = new InMemoryRolRepository(
            DatosPrueba.RolAdministrador(),
            DatosPrueba.RolMedico(),
            DatosPrueba.RolPaciente());
        var usuariosRepo = new InMemoryUsuarioRepository(usuarios);
        var hasher = new FakePasswordHasher();
        var jwt = new FakeJwtTokenGenerator();
        var servicio = new AuthService(usuariosRepo, roles, hasher, jwt);
        return (servicio, usuariosRepo, jwt, hasher);
    }

    private static RegistroPacienteRequestDto RegistroValido() => new()
    {
        Nombre = " Ana ",
        Apellido = " Pérez ",
        Email = " Ana@Example.com ",
        Dni = " 12345678 ",
        Password = "Password123",
        FechaNacimiento = new DateTime(1990, 1, 1),
        Direccion = " Calle 1 ",
        Telefono = " 1155556666 ",
        ObraSocial = " Obra ",
        NumeroAfiliado = " AF-1 "
    };

    [Fact]
    public async Task RegistroPacienteAsync_DatosValidos_CreaPacienteNormalizadoYDevuelveToken()
    {
        var (servicio, usuarios, jwt, _) = CrearServicio();

        var respuesta = await servicio.RegistroPacienteAsync(RegistroValido());

        Assert.Equal(TipoRol.Paciente, respuesta.Rol);
        Assert.Equal("ana@example.com", respuesta.Email);
        Assert.Equal("Ana Pérez", respuesta.NombreCompleto);
        Assert.True(respuesta.UsuarioId > 0);
        Assert.Contains($"token-{respuesta.UsuarioId}-ana@example.com-{TipoRol.Paciente}", respuesta.Token);

        var usuario = Assert.Single(usuarios.Usuarios);
        Assert.Equal("Ana", usuario.Nombre);
        Assert.Equal("Pérez", usuario.Apellido);
        Assert.Equal("ana@example.com", usuario.Email);
        Assert.Equal("12345678", usuario.Dni);
        Assert.Equal("hash:Password123", usuario.PasswordHash);
        Assert.Equal(EstadoUsuario.Activo, usuario.Estado);
        Assert.NotNull(usuario.Paciente);
        Assert.Equal("Calle 1", usuario.Paciente!.Direccion);
        Assert.Equal("1155556666", usuario.Paciente.Telefono);
        Assert.Single(jwt.Llamadas);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("1234567")]
    public async Task RegistroPacienteAsync_PasswordInvalida_LanzaValidation(string password)
    {
        var (servicio, usuarios, _, _) = CrearServicio();
        var request = RegistroValido();
        request.Password = password;

        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(request));
        Assert.Empty(usuarios.Usuarios);
    }

    [Fact]
    public async Task RegistroPacienteAsync_CamposObligatoriosVacios_LanzaValidation()
    {
        var (servicio, _, _, _) = CrearServicio();

        var sinNombre = RegistroValido();
        sinNombre.Nombre = " ";
        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(sinNombre));

        var sinApellido = RegistroValido();
        sinApellido.Apellido = "";
        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(sinApellido));

        var sinEmail = RegistroValido();
        sinEmail.Email = "";
        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(sinEmail));

        var sinDni = RegistroValido();
        sinDni.Dni = " ";
        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(sinDni));

        var sinFecha = RegistroValido();
        sinFecha.FechaNacimiento = default;
        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(sinFecha));
    }

    [Fact]
    public async Task RegistroPacienteAsync_FechaNacimientoFutura_LanzaValidation()
    {
        var (servicio, _, _, _) = CrearServicio();
        var request = RegistroValido();
        request.FechaNacimiento = DateTime.UtcNow.Date.AddDays(1);

        await Assert.ThrowsAsync<ValidationException>(() => servicio.RegistroPacienteAsync(request));
    }

    [Fact]
    public async Task RegistroPacienteAsync_EmailDuplicado_LanzaConflict()
    {
        var rolPaciente = DatosPrueba.RolPaciente();
        var existente = DatosPrueba.Usuario(1, rolPaciente, email: "ana@example.com");
        var (servicio, _, _, _) = CrearServicio(existente);
        var request = RegistroValido();
        request.Email = "ANA@EXAMPLE.COM";

        await Assert.ThrowsAsync<ConflictException>(() => servicio.RegistroPacienteAsync(request));
    }

    [Fact]
    public async Task RegistroPacienteAsync_DniDuplicado_LanzaConflict()
    {
        var rolPaciente = DatosPrueba.RolPaciente();
        var existente = DatosPrueba.Usuario(1, rolPaciente, dni: "12345678");
        var (servicio, _, _, _) = CrearServicio(existente);

        await Assert.ThrowsAsync<ConflictException>(() => servicio.RegistroPacienteAsync(RegistroValido()));
    }

    [Fact]
    public async Task RegistroPacienteAsync_SinRolPacienteEnCatalogo_LanzaNotFound()
    {
        var roles = new InMemoryRolRepository(DatosPrueba.RolAdministrador());
        var usuarios = new InMemoryUsuarioRepository();
        var servicio = new AuthService(usuarios, roles, new FakePasswordHasher(), new FakeJwtTokenGenerator());

        await Assert.ThrowsAsync<NotFoundException>(() => servicio.RegistroPacienteAsync(RegistroValido()));
    }

    [Fact]
    public async Task LoginAsync_CredencialesValidas_DevuelveTokenYNormalizaEmail()
    {
        var rol = DatosPrueba.RolPaciente();
        var usuario = DatosPrueba.Usuario(7, rol, "Ana", "Pérez", "ana@example.com", "12345678");
        var (servicio, _, jwt, _) = CrearServicio(usuario);

        var respuesta = await servicio.LoginAsync(new LoginRequestDto
        {
            Email = " ANA@EXAMPLE.COM ",
            Password = "Password123"
        });

        Assert.Equal(7, respuesta.UsuarioId);
        Assert.Equal("ana@example.com", respuesta.Email);
        Assert.Equal("Ana Pérez", respuesta.NombreCompleto);
        Assert.Equal(TipoRol.Paciente, respuesta.Rol);
        Assert.Single(jwt.Llamadas);
    }

    [Theory]
    [InlineData("", "Password123")]
    [InlineData("ana@example.com", "")]
    public async Task LoginAsync_EmailOPasswordVacios_LanzaValidation(string email, string password)
    {
        var (servicio, _, _, _) = CrearServicio();

        await Assert.ThrowsAsync<ValidationException>(() =>
            servicio.LoginAsync(new LoginRequestDto { Email = email, Password = password }));
    }

    [Fact]
    public async Task LoginAsync_UsuarioInexistente_LanzaUnauthorized()
    {
        var (servicio, _, _, _) = CrearServicio();

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            servicio.LoginAsync(new LoginRequestDto { Email = "nadie@example.com", Password = "Password123" }));
    }

    [Fact]
    public async Task LoginAsync_PasswordIncorrecta_LanzaUnauthorized()
    {
        var rol = DatosPrueba.RolPaciente();
        var usuario = DatosPrueba.Usuario(1, rol, email: "ana@example.com");
        var (servicio, _, _, _) = CrearServicio(usuario);

        await Assert.ThrowsAsync<UnauthorizedException>(() =>
            servicio.LoginAsync(new LoginRequestDto { Email = "ana@example.com", Password = "Otra1234" }));
    }

    [Fact]
    public async Task LoginAsync_UsuarioInactivo_LanzaForbidden()
    {
        var rol = DatosPrueba.RolPaciente();
        var usuario = DatosPrueba.Usuario(1, rol, email: "ana@example.com", estado: EstadoUsuario.Inactivo);
        var (servicio, _, _, _) = CrearServicio(usuario);

        await Assert.ThrowsAsync<ForbiddenException>(() =>
            servicio.LoginAsync(new LoginRequestDto { Email = "ana@example.com", Password = "Password123" }));
    }
}
