import { getNombreDia } from '../../services/disponibilidadesService.js'

export default function AgendaFranjasTabla({
  disponibilidades,
  onEditar,
  onCambiarEstado,
  cambiandoId,
  deshabilitarEdicion = false,
}) {
  return (
    <div className="clinica-table-wrapper">
      <table className="clinica-table">
        <caption className="clinica-sr-only">
          Franjas horarias de tu agenda médica
        </caption>
        <thead>
          <tr>
            <th scope="col">Día</th>
            <th scope="col">Especialidad</th>
            <th scope="col">Horario</th>
            <th scope="col">Estado</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {disponibilidades.map((disponibilidad) => {
            const procesando =
              Number(cambiandoId) === Number(disponibilidad.id)

            return (
              <tr key={disponibilidad.id}>
                <td>{getNombreDia(disponibilidad.dia)}</td>
                <td>{disponibilidad.especialidadNombre || '—'}</td>
                <td>
                  {disponibilidad.horaInicio} a {disponibilidad.horaFin} h
                </td>
                <td>
                  <span
                    className={`status-badge status-badge--${
                      disponibilidad.activa ? 'activo' : 'inactivo'
                    }`}
                  >
                    {disponibilidad.activa ? 'Activa' : 'Inactiva'}
                  </span>
                </td>
                <td>
                  <div className="clinica-actions">
                    <button
                      type="button"
                      className="perfil-button perfil-button--ghost clinica-button--small"
                      onClick={() => onEditar(disponibilidad)}
                      disabled={procesando || deshabilitarEdicion}
                    >
                      Editar
                    </button>
                    <button
                      type="button"
                      className={`perfil-button clinica-button--small ${
                        disponibilidad.activa
                          ? 'clinica-button--danger'
                          : 'perfil-button--primary'
                      }`}
                      onClick={() => onCambiarEstado(disponibilidad)}
                      disabled={procesando}
                    >
                      {procesando
                        ? 'Procesando...'
                        : disponibilidad.activa
                          ? 'Desactivar'
                          : 'Activar'}
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
