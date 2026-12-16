import { api } from './api.js'

export async function listarHistoriaPorPaciente(pacienteId, { signal } = {}) {
  return api.get(`/historia-clinica/paciente/${pacienteId}`, { signal })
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
