using Microsoft.Data.SqlClient;

namespace HospitalGestion.Infrastructure.Persistence;

public static class SqlServerErrorHelper
{
    private const int ViolacionUnicidad = 2601;
    private const int ViolacionClavePrimaria = 2627;
    private const int Deadlock = 1205;
    private const int ViolacionClaveForanea = 547;

    public static bool EsViolacionDeUnicidad(Exception? exception)
        => ObtenerNumeroSql(exception) is ViolacionUnicidad or ViolacionClavePrimaria;

    public static bool EsDeadlock(Exception? exception)
        => ObtenerNumeroSql(exception) == Deadlock;

    public static bool EsViolacionDeClaveForanea(Exception? exception)
        => ObtenerNumeroSql(exception) == ViolacionClaveForanea;

    private static int? ObtenerNumeroSql(Exception? exception)
    {
        while (exception is not null)
        {
            if (exception is SqlException sqlException)
            {
                return sqlException.Number;
            }

            exception = exception.InnerException;
        }

        return null;
    }
}
