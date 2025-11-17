import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { hashPassword } from '@/lib/password'
import { User } from '@/types'
import { v4 as uuidv4 } from 'uuid'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, name, password, userRole, walletAddress } = body

    // Validate required fields
    if (!email || !name || !password) {
      return NextResponse.json(
        { error: 'Email, name, and password are required' },
        { status: 400 }
      )
    }

    // Validate password length
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    // Validate email format (basic check)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400 }
      )
    }

    // Validate userRole
    const validRoles = ['buyer', 'seller', 'both']
    const role = userRole && validRoles.includes(userRole) ? userRole : 'buyer'

    // Require wallet address for registration
    if (!walletAddress) {
      return NextResponse.json(
        { error: 'Wallet connection is required. Please connect your wallet before creating an account.' },
        { status: 400 }
      )
    }

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM "user" WHERE email = $1',
      [email]
    )

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Generate user ID
    const userId = uuidv4()

    // Insert new user into database
    const insertResult = await query(
      `INSERT INTO "user" (
        id,
        email,
        name,
        password_hash,
        wallet_address,
        user_role,
        kyc_status,
        is_admin
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING 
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
        created_at`,
      [
        userId,
        email,
        name,
        passwordHash,
        walletAddress || null,
        role,
        'pending',
        false
      ]
    )

    const newUser = insertResult.rows[0]

    // Transform the data to match the expected format
    const transformedUser: User = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      avatar: newUser.avatar,
      phone: newUser.phone,
      address: newUser.address,
      city: newUser.city,
      state: newUser.state,
      zip: newUser.zip,
      country: newUser.country,
      walletAddress: newUser.wallet_address,
      userRole: newUser.user_role || role as 'buyer' | 'seller' | 'both',
      kycStatus: newUser.kyc_status,
      isAdmin: newUser.is_admin,
      createdAt: new Date(newUser.created_at)
    }

    return NextResponse.json({
      success: true,
      user: transformedUser,
      redirectTo: '/properties', // Redirect to properties page after registration
      message: 'Registration successful'
    }, { status: 201 })

  } catch (error) {
    console.error('Error registering user:', error)
    
    // Handle duplicate email error (in case of race condition)
    if (error instanceof Error && error.message.includes('duplicate key')) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      )
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to register user',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
