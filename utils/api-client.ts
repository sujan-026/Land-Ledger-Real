/**
 * API Client utilities for authenticated requests
 */

/**
 * Get auth headers for API requests
 */
export function getAuthHeaders(): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
  const userData = typeof window !== 'undefined' ? localStorage.getItem('user_data') : null
  
  let userId = null
  if (userData) {
    try {
      const user = JSON.parse(userData)
      userId = user.id
    } catch (e) {
      console.error('Failed to parse user data:', e)
    }
  }

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  if (userId) {
    headers['x-user-id'] = userId
  }

  return headers
}

/**
 * Make authenticated API request
 */
export async function authenticatedFetch(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const authHeaders = getAuthHeaders()
  
  return fetch(url, {
    ...options,
    headers: {
      ...authHeaders,
      ...options.headers,
    },
  })
}


