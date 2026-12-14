using HospitalGestion.Domain.Enums;

namespace HospitalGestion.Application.Interfaces.Time;

public interface IRelojHospitalario
{
    DateTime AhoraUtc();
    DateTime AHoraLocal(DateTime utc);
    DateTime AUtc(DateOnly fecha, TimeOnly hora);
    DiaSemana ObtenerDiaLocal(DateTime utc);
}
