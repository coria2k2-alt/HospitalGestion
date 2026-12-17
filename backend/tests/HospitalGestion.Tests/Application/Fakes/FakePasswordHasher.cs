using HospitalGestion.Application.Interfaces.Security;

namespace HospitalGestion.Tests.Application.Fakes;

public class FakePasswordHasher : IPasswordHasher
{
    public string Hash(string password) => $"hash:{password}";

    public bool Verify(string password, string hash) => hash == Hash(password);
}
