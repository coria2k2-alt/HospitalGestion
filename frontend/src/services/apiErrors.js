export function getFieldErrors(error) {
  if (!error?.errors || typeof error.errors !== 'object') {
    return {}
  }

  return Object.entries(error.errors).reduce((fields, [key, value]) => {
    const field = key.charAt(0).toLowerCase() + key.slice(1)
    const message = Array.isArray(value) ? value[0] : value

    if (typeof message === 'string' && message.trim()) {
      fields[field] = message
    }

    return fields
  }, {})
}
