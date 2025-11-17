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

    // Step 1: Fetch only password_hash and id for verification (optimized query)
    const authResult = await query(
      `SELECT id, password_hash FROM "user" WHERE email = $1`,
      [email]
    )

    if (authResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }

    const { id: userId, password_hash } = authResult.rows[0]

    // Check if password_hash exists
    if (!password_hash) {
      return NextResponse.json(
        { error: 'Account not properly configured. Please contact support.' },
        { status: 401 }
      )
    }

    // Step 2: Verify password using bcrypt comparison
    console.log('🔐 Verifying password for:', email)
    console.log('   Password hash exists:', !!password_hash)
    console.log('   Password hash length:', password_hash?.length || 0)
    
    const isPasswordValid = await comparePassword(password, password_hash)
    
    console.log('   Password valid:', isPasswordValid)
    
    if (!isPasswordValid) {
      console.log('❌ Password verification failed for:', email)
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      )
    }
    
    console.log('✅ Password verified successfully for:', email)

    // Step 3: Password is valid, now fetch full user data
    const userResult = await query(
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

    const userData = userResult.rows[0]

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
