export default function EmptyState({
  titulo,
  descripcion,
  accion,
  accionSecundaria,
  className = '',
  role,
}) {
  const clases = `clinica-empty empty-state${className ? ` ${className}` : ''}`

  return (
    <div className={clases} role={role}>
      {titulo && <p className="empty-state-title">{titulo}</p>}
      {descripcion && (
        <p className="empty-state-description">{descripcion}</p>
      )}
      {(accion || accionSecundaria) && (
        <div className="empty-state-actions">
          {accion}
          {accionSecundaria}
        </div>
      )}
    </div>
  )
}
