import { NextRequest, NextResponse } from 'next/server'
import { query } from './database'
import { User } from '@/types'

/**
 * Extract user ID from request headers (set by frontend after login)
 * In production, this should validate a JWT token
 */
export async function getAuthenticatedUser(request: NextRequest): Promise<{ user: User | null; error: string | null }> {
  try {
    // Get auth token from Authorization header or cookie
    const authHeader = request.headers.get('authorization')
    const token = authHeader?.replace('Bearer ', '') || request.cookies.get('auth_token')?.value

    if (!token) {
      return { user: null, error: 'Authentication required. Please log in.' }
    }

    // In production, validate JWT token here
    // For now, we'll get user ID from a custom header set by frontend
    const userId = request.headers.get('x-user-id')

    if (!userId) {
      return { user: null, error: 'User ID not found in request' }
    }

    // Fetch user from database
    const result = await query(
      `SELECT 
        id,
        email,
        name,
        avatar,
        phone,
        address,
        city,
        state,
        zip,
        country,
        wallet_address,
        user_role,
        kyc_status,
        is_admin,
        created_at
      FROM "user"
      WHERE id = $1`,
      [userId]
    )

    if (result.rows.length === 0) {
      return { user: null, error: 'User not found' }
    }

    const userData = result.rows[0]

    const user: User = {
      id: userData.id,
      email: userData.email,
      name: userData.name,
      avatar: userData.avatar,
      phone: userData.phone,
      address: userData.address,
      city: userData.city,
      state: userData.state,
      zip: userData.zip,
      country: userData.country,
      walletAddress: userData.wallet_address,
      userRole: userData.user_role || 'buyer',
      kycStatus: userData.kyc_status,
      isAdmin: userData.is_admin,
      createdAt: new Date(userData.created_at)
    }

    return { user, error: null }
  } catch (error) {
    console.error('Auth middleware error:', error)
    return { user: null, error: 'Authentication failed' }
  }
}

/**
 * Middleware wrapper to require authentication
 */
export function requireAuth(handler: (request: NextRequest, user: User) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const { user, error } = await getAuthenticatedUser(request)

    if (!user || error) {
      return NextResponse.json(
        { error: error || 'Authentication required' },
        { status: 401 }
      )
    }

    return handler(request, user)
  }
}

/**
 * Middleware wrapper to require authentication AND KYC verification
 */
export function requireKYC(handler: (request: NextRequest, user: User) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const { user, error } = await getAuthenticatedUser(request)

    if (!user || error) {
      return NextResponse.json(
        { error: error || 'Authentication required' },
        { status: 401 }
      )
    }

    if (user.kycStatus !== 'verified') {
      return NextResponse.json(
        { error: 'KYC verification required. Please complete KYC verification before making transactions.' },
        { status: 403 }
      )
    }

    return handler(request, user)
  }
}

/**
 * Middleware wrapper to require seller role
 */
export function requireSeller(handler: (request: NextRequest, user: User) => Promise<NextResponse>) {
  return async (request: NextRequest) => {
    const { user, error } = await getAuthenticatedUser(request)

    if (!user || error) {
      return NextResponse.json(
        { error: error || 'Authentication required' },
        { status: 401 }
      )
    }

    if (user.userRole !== 'seller' && user.userRole !== 'both') {
      return NextResponse.json(
        { error: 'Seller role required. Please update your profile to enable selling.' },
        { status: 403 }
      )
    }

    if (user.kycStatus !== 'verified') {
      return NextResponse.json(
        { error: 'KYC verification required for sellers. Please complete seller KYC verification.' },
        { status: 403 }
      )
    }

    return handler(request, user)
  }
}


