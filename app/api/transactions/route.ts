import { NextRequest, NextResponse } from 'next/server'
import { Transaction } from '@/types'
import { query } from '@/lib/database'
import { requireAuth } from '@/lib/auth-middleware'

// GET /api/transactions
// Query params: userId, propertyId, type, status, limit, offset
export const GET = requireAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId') || undefined
    const propertyId = searchParams.get('propertyId') || undefined
    const type = searchParams.get('type') || undefined
    const status = searchParams.get('status') || undefined
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build SQL query
    let sqlQuery = `
      SELECT 
        id,
        user_id,
        property_id,
        type,
        tokens,
        price,
        status,
        tx_hash,
        block_number,
        gas_used,
        confirmation_status,
        created_at,
        COUNT(*) OVER() as total_count
      FROM transactions
      WHERE 1=1
    `
    const queryParams: any[] = []
    let paramIndex = 1

    // If userId is provided in query params, verify it matches authenticated user (unless admin)
    const requestedUserId = userId || user.id
    if (!user.isAdmin && requestedUserId !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized. You can only view your own transactions.' },
        { status: 403 }
      )
    }
    
    if (requestedUserId) {
      sqlQuery += ` AND user_id = $${paramIndex}`
      queryParams.push(requestedUserId)
      paramIndex++
    }

    if (propertyId) {
      sqlQuery += ` AND property_id = $${paramIndex}`
      queryParams.push(propertyId)
      paramIndex++
    }

    if (type) {
      sqlQuery += ` AND type = $${paramIndex}`
      queryParams.push(type)
      paramIndex++
    }

    if (status) {
      sqlQuery += ` AND status = $${paramIndex}`
      queryParams.push(status)
      paramIndex++
    }

    sqlQuery += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    queryParams.push(limit, offset)

    const result = await query(sqlQuery, queryParams)

    const transactions: Transaction[] = result.rows.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      propertyId: row.property_id,
      type: row.type,
      tokens: Number(row.tokens ?? 0),
      price: Number(row.price ?? 0),
      status: row.status,
      txHash: row.tx_hash || undefined,
      blockNumber: row.block_number ? Number(row.block_number) : undefined,
      gasUsed: row.gas_used || undefined,
      confirmationStatus: row.confirmation_status || undefined,
      createdAt: row.created_at ? new Date(row.created_at) : new Date(),
    }))

    const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0

    return NextResponse.json({
      success: true,
      transactions,
      pagination: {
        total,
        limit,
        offset,
        hasMore: (offset + limit) < total,
      },
    })
  } catch (error) {
    console.error('Error fetching transactions:', error)
    return NextResponse.json(
      { error: 'Failed to fetch transactions', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
})

