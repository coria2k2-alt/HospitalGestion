const ROLE_CLAIM_TYPES = [
  'role',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
]

const NAME_IDENTIFIER_CLAIM_TYPES = [
  'nameid',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
]

const EMAIL_CLAIM_TYPES = [
  'email',
  'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
]

function decodeBase64Url(segment) {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/')
  const paddingLength = (4 - (base64.length % 4)) % 4
  const padded = base64 + '='.repeat(paddingLength)
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function readClaim(payload, claimTypes) {
  for (const claimType of claimTypes) {
    const value = payload[claimType]

    if (Array.isArray(value)) {
      const firstValue = value.find(
        (item) => typeof item === 'string' && item.trim(),
      )

      if (firstValue) {
        return firstValue
      }

      continue
    }

    if (typeof value === 'string' && value.trim()) {
      return value
    }

    if (typeof value === 'number') {
      return String(value)
    }
  }

  return ''
}

export function decodeTokenPayload(token) {
  if (typeof token !== 'string') {
    return null
  }

  const parts = token.split('.')
  if (parts.length !== 3) {
    return null
  }

  try {
    const payload = JSON.parse(decodeBase64Url(parts[1]))
    return payload && typeof payload === 'object' ? payload : null
  } catch {
    return null
  }
}

export function getTokenClaims(token) {
  const payload = decodeTokenPayload(token)
  if (!payload) {
    return null
  }

  const expiresAt = Number(payload.exp)

  return {
    payload,
    rol: readClaim(payload, ROLE_CLAIM_TYPES),
    email: readClaim(payload, EMAIL_CLAIM_TYPES),
    usuarioId: readClaim(payload, NAME_IDENTIFIER_CLAIM_TYPES),
    expiraEn: Number.isFinite(expiresAt) ? expiresAt : null,
  }
}

export function isTokenExpired(claims, now = Date.now()) {
  if (!claims?.expiraEn) {
    return false
  }

  return claims.expiraEn * 1000 <= now
}
