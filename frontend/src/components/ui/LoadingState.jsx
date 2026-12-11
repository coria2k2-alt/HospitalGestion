export default function LoadingState({ mensaje = 'Cargando...' }) {
  return (
    <div className="loading-state" role="status" aria-live="polite">
      <span className="loading-spinner" aria-hidden="true" />
      <span>{mensaje}</span>
    </div>
  )
}
