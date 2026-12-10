# Roadmap del Proyecto

- **001-panel-usuarios (Prioridad actual):**
  - Entidades de identidad y actores (`Usuario`, `Rol`, `Administrador`, `Medico`, `Paciente`).
  - Casos de uso/servicios en `Application`, persistencia EF Core + SQL Server en `Infrastructure`, endpoints auth/usuarios en `API` y vistas base en `Frontend` (Bootstrap).
- **002-turnos-y-agenda:**
  - Entidades `Especialidad`, `Consultorio`, `DisponibilidadHoraria` y `Turno` siguiendo el mismo orden `Domain` -> `Application` -> `Infrastructure` -> `API` -> `Frontend`.
- **003-historia-clinica-y-recetas:**
  - Entidades `HistoriaClinica`, `ConsultaMedica` y `RecetaMedica` siguiendo el mismo orden por capas hasta la UI en Bootstrap.