# Misión del Proyecto — HospitalGestion

## Propósito
Sistema web integral para la gestión operativa y administrativa de un hospital, centralizando el control de acceso por roles (Administrador, Médico y Paciente) y la administración de sus perfiles y flujos clínicos.

## Alcance Principal
- **Autenticación y Seguridad:** Registro de pacientes, inicio de sesión con validación de estado y control de acceso basado en roles mediante JWT.
- **Gestión de Usuarios por Rol:** Administración centralizada de cuentas y perfiles diferenciados para Administradores, Médicos y Pacientes.
- **Arquitectura y Calidad:** Backend en .NET 9 bajo Clean Architecture (`Domain`, `Application`, `Infrastructure`, `API`) con Entity Framework Core y SQL Server, priorizando código mantenible, desacoplado y trazable mediante Spec-Driven Development.

## Fuente de Tareas Activa
El desglose de tareas, criterios de aceptación y estado de avance se gestionan en `docs/backlog-usuarios.md` y `docs/progreso.md`.