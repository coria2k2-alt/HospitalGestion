export default function WhatsAppButton({ whatsapp }) {
  if (!whatsapp) {
    return null
  }

  return (
    <a
      className="hospital-widget-button hospital-widget-button--whatsapp"
      href={whatsapp.url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Abrir WhatsApp del hospital en una pestaña nueva"
    >
      <svg
        className="hospital-widget-button-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        aria-hidden="true"
      >
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.4-5.4A8.5 8.5 0 1 1 21 11.5z" />
        <path d="M8.7 8.3c.6 3 3 5.4 6 6l1.2-1.6 1.8.9-.5 1.7c-4.3.5-8.2-3.4-7.7-7.7l1.7-.5.9 1.8-1.4.4z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  )
}
