import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/types';
import { query } from '@/lib/database';
import { hashPassword } from '@/lib/password';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '@/lib/auth-middleware';

// GET /api/users - Fetch all users
export async function GET(request: NextRequest) {
  try {
    // Fetch users from PostgreSQL
    const result = await query(
      `SELECT 
        id,
        email,
        name,
        phone,
        address,
        city,
        state,
        zip,
        country,
        avatar,
        wallet_address,
        user_role,
        kyc_status,
        is_admin,
        created_at
      FROM "user"
      ORDER BY created_at DESC`
    );

    // Transform the data to match the expected format
    const transformedUsers: User[] = result.rows.map((user: any) => ({
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      address: user.address,
      city: user.city,
      state: user.state,
      zip: user.zip,
      country: user.country,
      avatar: user.avatar,
      walletAddress: user.wallet_address,
      userRole: user.user_role || 'buyer' as 'buyer' | 'seller' | 'both',
      kycStatus: user.kyc_status,
      isAdmin: user.is_admin,
      createdAt: new Date(user.created_at)
    }));

    return NextResponse.json({
      success: true,
      data: transformedUsers,
      count: transformedUsers.length
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json(
      { 
        error: 'Failed to fetch users',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, name, password, walletAddress, avatar, userRole } = body;

    // Validate required fields
    if (!email || !name) {
      return NextResponse.json(
        { error: 'Email and name are required' },
        { status: 400 }
      );
    }

    // Check if user already exists
    const existingUser = await query(
      'SELECT id FROM "user" WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }

    // If password is provided, hash it; otherwise generate a random one
    let passwordHash: string;
    if (password) {
      passwordHash = await hashPassword(password);
    } else {
      // Generate a random password if not provided (user will need to reset)
      passwordHash = await hashPassword(Math.random().toString(36).slice(-12) + Date.now().toString());
    }

    // Validate userRole
    const validRoles = ['buyer', 'seller', 'both'];
    const role = userRole && validRoles.includes(userRole) ? userRole : 'buyer';

    // Generate user ID
    const userId = uuidv4();

    // Insert new user into PostgreSQL
    const insertResult = await query(
      `INSERT INTO "user" (
        id,
        email,
        name,
        password_hash,
        wallet_address,
        avatar,
        user_role,
        kyc_status,
        is_admin
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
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
        avatar || null,
        role,
        'pending',
        false
      ]
    );

    const newUser = insertResult.rows[0];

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
    };

    return NextResponse.json({
      success: true,
      data: transformedUser,
      redirectTo: '/properties', // Redirect to properties page after user creation
      message: 'User created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Error creating user:', error);
    
    // Handle duplicate email error
    if (error instanceof Error && error.message.includes('duplicate key')) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }
    
    return NextResponse.json(
      { 
        error: 'Failed to create user',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PATCH /api/users - Update user profile
export const PATCH = requireAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json();
    const { userId, name, email, phone, address, city, state, zip, country } = body;

    // Security: Ensure user can only update their own profile
    if (userId !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized. You can only update your own profile.' },
        { status: 403 }
      );
    }

    // Build update query dynamically
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(name);
    }
    if (email !== undefined) {
      // Check if email is already taken by another user
      const emailCheck = await query(
        'SELECT id FROM "user" WHERE email = $1 AND id != $2',
        [email, userId]
      );
      if (emailCheck.rows.length > 0) {
        return NextResponse.json(
          { error: 'Email already in use by another account' },
          { status: 409 }
        );
      }
      updates.push(`email = $${paramIndex++}`);
      values.push(email);
    }
    if (phone !== undefined) {
      updates.push(`phone = $${paramIndex++}`);
      values.push(phone);
    }
    if (address !== undefined) {
      updates.push(`address = $${paramIndex++}`);
      values.push(address);
    }
    if (city !== undefined) {
      updates.push(`city = $${paramIndex++}`);
      values.push(city);
    }
    if (state !== undefined) {
      updates.push(`state = $${paramIndex++}`);
      values.push(state);
    }
    if (zip !== undefined) {
      updates.push(`zip = $${paramIndex++}`);
      values.push(zip);
    }
    if (country !== undefined) {
      updates.push(`country = $${paramIndex++}`);
      values.push(country);
    }

    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No fields to update' },
        { status: 400 }
      );
    }

    // Add user ID to values for WHERE clause
    values.push(userId);

    const updateQuery = `
      UPDATE "user" 
      SET ${updates.join(', ')}, updated_at = NOW()
      WHERE id = $${paramIndex}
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
        created_at
    `;

    const result = await query(updateQuery, values);

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const updatedUser = result.rows[0];

    const transformedUser: User = {
      id: updatedUser.id,
      email: updatedUser.email,
      name: updatedUser.name,
      avatar: updatedUser.avatar,
      phone: updatedUser.phone,
      address: updatedUser.address,
      city: updatedUser.city,
      state: updatedUser.state,
      zip: updatedUser.zip,
      country: updatedUser.country,
      walletAddress: updatedUser.wallet_address,
      userRole: updatedUser.user_role || 'buyer' as 'buyer' | 'seller' | 'both',
      kycStatus: updatedUser.kyc_status,
      isAdmin: updatedUser.is_admin,
      createdAt: new Date(updatedUser.created_at)
    };

    return NextResponse.json({
      success: true,
      user: transformedUser,
      message: 'Profile updated successfully'
    });

  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { 
        error: 'Failed to update profile',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
});
