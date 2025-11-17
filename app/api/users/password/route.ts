import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { hashPassword, comparePassword } from '@/lib/password'
import { requireAuth } from '@/lib/auth-middleware'

export const PATCH = requireAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json()
    const { currentPassword, newPassword } = body

    if (!currentPassword || !newPassword) {
      return NextResponse.json(
        { error: 'Current password and new password are required' },
        { status: 400 }
      )
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: 'New password must be at least 6 characters long' },
        { status: 400 }
      )
    }

    // Verify current password
    const userResult = await query(
      'SELECT password_hash FROM "user" WHERE id = $1',
      [user.id]
    )

    if (userResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    const isPasswordValid = await comparePassword(currentPassword, userResult.rows[0].password_hash)
    
    if (!isPasswordValid) {
      return NextResponse.json(
        { error: 'Current password is incorrect' },
        { status: 401 }
      )
    }

    // Hash new password
    const newPasswordHash = await hashPassword(newPassword)

    // Update password
    await query(
      'UPDATE "user" SET password_hash = $1 WHERE id = $2',
      [newPasswordHash, user.id]
    )

    return NextResponse.json({
      success: true,
      message: 'Password updated successfully'
    })
  } catch (error) {
    console.error('Error updating password:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update password',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
})


