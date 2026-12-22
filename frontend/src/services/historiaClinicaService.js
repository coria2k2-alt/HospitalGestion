import { api, dedupeApiGet } from './api.js'

export async function listarHistoriaPorPaciente(pacienteId, { signal } = {}) {
  return api.get(`/historia-clinica/paciente/${pacienteId}`, { signal })
}

export function buscarPacientesHistoriaClinica({
  busqueda = '',
  pagina = 1,
  tamanoPagina = 10,
  signal,
} = {}) {
  const params = new URLSearchParams()
  const texto = (busqueda ?? '').trim()

  if (texto) {
    params.set('busqueda', texto)
  }

  params.set('pagina', String(pagina))
  params.set('tamanoPagina', String(tamanoPagina))

  return dedupeApiGet(
    `/historia-clinica/medico/pacientes?${params.toString()}`,
    { signal },
  )
}

export function obtenerHistoriaClinicaPaciente(pacienteId, { signal } = {}) {
  return dedupeApiGet(`/historia-clinica/medico/pacientes/${pacienteId}`, {
    signal,
  })
}

export async function listarHistoriaPorAtencion(atencionId, { signal } = {}) {
  return api.get(`/atenciones/${atencionId}/historia`, { signal })
}

export async function agregarEntradaHistoria(
  atencionId,
  { contenido },
  { signal } = {},
) {
  return api.post(
    `/atenciones/${atencionId}/historia`,
    { atencionMedicaId: atencionId, contenido },
    { signal },
  )
}
