import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { comparePassword } from '@/lib/password'
import { User } from '@/types'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, password } = body

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      )
    }

    // Fetch user from database by email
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
        password_hash,
        created_at
      FROM "user"
      WHERE email = $1`,
      [email]
    )

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const userData = result.rows[0]

    // Verify password
    const isPasswordValid = await comparePassword(password, userData.password_hash)
    
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    // Transform the data to match the expected format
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
      userRole: userData.user_role || 'buyer' as 'buyer' | 'seller' | 'both',
      kycStatus: userData.kyc_status,
      isAdmin: userData.is_admin,
      createdAt: new Date(userData.created_at)
    }

    // Generate a session token (simple implementation)
    const token = `session_${user.id}_${Date.now()}_${uuidv4()}`
    
    return NextResponse.json({
      user,
      token,
      message: 'Login successful'
    })
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { error: 'Login failed', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405 }
  )
}
