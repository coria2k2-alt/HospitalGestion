using System.Security.Cryptography;
using HospitalGestion.Application.Interfaces.Security;

namespace HospitalGestion.Application.Security;

public class Pbkdf2PasswordHasher : IPasswordHasher
{
    private const string Algoritmo = "PBKDF2";
    private const char Separador = '$';
    private const int Iteraciones = 100_000;
    private const int TamanoSalt = 16;
    private const int TamanoHash = 32;
    private static readonly HashAlgorithmName AlgoritmoHash = HashAlgorithmName.SHA256;

    public string Hash(string password)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(password);

        var salt = RandomNumberGenerator.GetBytes(TamanoSalt);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iteraciones, AlgoritmoHash, TamanoHash);

        return string.Join(
            Separador,
            Algoritmo,
            Iteraciones,
            Convert.ToBase64String(salt),
            Convert.ToBase64String(hash));
    }

    public bool Verify(string password, string hash)
    {
        if (string.IsNullOrWhiteSpace(password) || string.IsNullOrWhiteSpace(hash))
        {
            return false;
        }

        var partes = hash.Split(Separador);
        if (partes.Length != 4 || partes[0] != Algoritmo)
        {
            return false;
        }

        if (!int.TryParse(partes[1], out var iteraciones))
        {
            return false;
        }

        byte[] salt;
        byte[] hashEsperado;
        try
        {
            salt = Convert.FromBase64String(partes[2]);
            hashEsperado = Convert.FromBase64String(partes[3]);
        }
        catch (FormatException)
        {
            return false;
        }

        var hashCalculado = Rfc2898DeriveBytes.Pbkdf2(password, salt, iteraciones, AlgoritmoHash, hashEsperado.Length);

        return CryptographicOperations.FixedTimeEquals(hashCalculado, hashEsperado);
    }
}
