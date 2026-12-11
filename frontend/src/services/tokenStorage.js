const TOKEN_KEY = 'hg_token'

function getStorage() {
  if (typeof window === 'undefined') {
    return null
  }

  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function getToken() {
  const storage = getStorage()
  if (!storage) {
    return null
  }

  try {
    return storage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  const storage = getStorage()
  if (!storage) {
    return
  }

  try {
    storage.setItem(TOKEN_KEY, token)
  } catch {
    return
  }
}

export function clearToken() {
  const storage = getStorage()
  if (!storage) {
    return
  }

  try {
    storage.removeItem(TOKEN_KEY)
  } catch {
    return
  }
}

export function hasToken() {
  return Boolean(getToken())
}
