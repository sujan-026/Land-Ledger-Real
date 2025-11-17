/**
 * Admin Authentication Utilities
 * Helper functions to check admin status and protect admin routes
 */

import { User } from '@/types'

/**
 * Check if current user is admin from localStorage
 * This is a client-side check - server-side routes should verify via API
 */
export function isAdminClient(): boolean {
  if (typeof window === 'undefined') return false
  
  try {
    const userData = localStorage.getItem('user_data')
    if (!userData) return false
    
    const user: User = JSON.parse(userData)
    return user.isAdmin === true
  } catch (error) {
    return false
  }
}

/**
 * Get current user from localStorage
 */
export function getCurrentUser(): User | null {
  if (typeof window === 'undefined') return null
  
  try {
    const userData = localStorage.getItem('user_data')
    if (!userData) return null
    
    return JSON.parse(userData) as User
  } catch (error) {
    return null
  }
}

/**
 * Verify admin status via API (server-side)
 * Use this in API routes to verify admin access
 */
export async function verifyAdmin(request: Request): Promise<{ isAdmin: boolean; userId?: string }> {
  try {
    // Get auth token from request headers or cookies
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '') || 
                  request.headers.get('cookie')?.split('auth_token=')[1]?.split(';')[0]
    
    if (!token) {
      return { isAdmin: false }
    }

    // In a real implementation, you would:
    // 1. Decode/verify the token
    // 2. Fetch user from database
    // 3. Check is_admin flag
    
    // For now, we'll check localStorage on client-side
    // Server-side routes should check the database directly
    return { isAdmin: false }
  } catch (error) {
    return { isAdmin: false }
  }
}

