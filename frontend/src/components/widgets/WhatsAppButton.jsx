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
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 11.6a8.4 8.4 0 0 1-12.3 7.5L4 21l1.7-4.4A8.4 8.4 0 1 1 21 11.6z" />
        <path d="M9.2 8.2h1.1l.9 2.2-1.2 1a6.4 6.4 0 0 0 2.6 2.6l1-1.2 2.2.9v1.1a1.4 1.4 0 0 1-1.5 1.4 8.2 8.2 0 0 1-6.5-6.5 1.4 1.4 0 0 1 1.4-1.5z" />
      </svg>
      <span className="sr-only">WhatsApp</span>
    </a>
  )
}
