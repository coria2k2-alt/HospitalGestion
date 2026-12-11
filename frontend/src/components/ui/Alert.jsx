const VARIANT_ROLE = {
  error: 'alert',
  warning: 'alert',
  success: 'status',
  info: 'status',
}

export default function Alert({ variant = 'info', title, children }) {
  return (
    <div className={`alert alert--${variant}`} role={VARIANT_ROLE[variant]}>
      {title && <strong className="alert-title">{title}</strong>}
      {children && <p className="alert-message">{children}</p>}
    </div>
  )
}
