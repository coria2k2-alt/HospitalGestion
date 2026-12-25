const MENSAJE_WHATSAPP = 'Hola, quisiera hacer una consulta sobre el hospital.'

export function normalizarNumeroWhatsApp(valor) {
  const digitos = String(valor ?? '').replace(/\D/g, '')

  if (digitos.length < 8 || digitos.length > 15) {
    return ''
  }

  return digitos
}

export function construirUrlWhatsApp(numero, mensaje = MENSAJE_WHATSAPP) {
  const numeroNormalizado = normalizarNumeroWhatsApp(numero)

  if (!numeroNormalizado) {
    return ''
  }

  return `https://wa.me/${numeroNormalizado}?text=${encodeURIComponent(mensaje)}`
}

export function getWhatsAppConfig() {
  const numero = normalizarNumeroWhatsApp(import.meta.env?.VITE_WHATSAPP_NUMBER)

  if (!numero) {
    return null
  }

  const url = construirUrlWhatsApp(numero)

  if (!url) {
    return null
  }

  return { numero, url }
}
