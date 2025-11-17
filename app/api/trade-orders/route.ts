import { NextRequest, NextResponse } from 'next/server'
import { TradeOrder } from '@/types'
import { query } from '@/lib/database'
import { requireAuth } from '@/lib/auth-middleware'

// GET /api/trade-orders
// Query params: status, userId, propertyId, limit, offset
export const GET = requireAuth(async (request: NextRequest, user) => {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || undefined
    const userId = searchParams.get('userId') || undefined
    const propertyId = searchParams.get('propertyId') || undefined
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
        price_per_token,
        total_value,
        status,
        created_at,
        COUNT(*) OVER() as total_count
      FROM trade_orders
      WHERE 1=1
    `
    const queryParams: any[] = []
    let paramIndex = 1

    if (status) {
      sqlQuery += ` AND status = $${paramIndex}`
      queryParams.push(status)
      paramIndex++
    }

    // If userId is provided in query params, verify it matches authenticated user (unless admin)
    const requestedUserId = userId || user.id
    if (!user.isAdmin && requestedUserId !== user.id) {
      return NextResponse.json(
        { error: 'Unauthorized. You can only view your own orders.' },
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

    sqlQuery += ` ORDER BY created_at DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    queryParams.push(limit, offset)

    const result = await query(sqlQuery, queryParams)

    const orders: TradeOrder[] = result.rows.map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      propertyId: row.property_id,
      type: row.type,
      tokens: Number(row.tokens ?? 0),
      pricePerToken: Number(row.price_per_token ?? 0),
      totalValue: Number(row.total_value ?? 0),
      status: row.status,
      createdAt: row.created_at ? new Date(row.created_at) : new Date(),
    }))

    const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0

    return NextResponse.json({
      success: true,
      orders,
      pagination: {
        total,
        limit,
        offset,
        hasMore: (offset + limit) < total,
      },
    })
  } catch (error) {
    console.error('Error fetching trade orders:', error)
    return NextResponse.json(
      { error: 'Failed to fetch trade orders', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
})

// POST /api/trade-orders
export const POST = requireAuth(async (request: NextRequest, user) => {
  try {
    const body = await request.json()
    const { userId, propertyId, type, tokens, pricePerToken } = body || {}

    // Use authenticated user's ID (security: prevent user ID spoofing)
    const authenticatedUserId = user.id

    if (!propertyId || !type || !tokens || !pricePerToken) {
      return NextResponse.json(
        { error: 'propertyId, type, tokens, pricePerToken are required' },
        { status: 400 }
      )
    }

    // Verify user has KYC verification
    if (user.kycStatus !== 'verified') {
      return NextResponse.json(
        { error: 'KYC verification required. Please complete KYC verification before trading.' },
        { status: 403 }
      )
    }

    // Verify wallet is connected
    if (!user.walletAddress) {
      return NextResponse.json(
        { error: 'Wallet connection required. Please connect your wallet before trading.' },
        { status: 403 }
      )
    }

    const totalValue = Number(tokens) * Number(pricePerToken)

    const insertResult = await query(
      `INSERT INTO trade_orders (
        user_id,
        property_id,
        type,
        tokens,
        price_per_token,
        total_value,
        status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *`,
      [
        authenticatedUserId,
        propertyId,
        type,
        tokens,
        pricePerToken,
        totalValue,
        'open'
      ]
    )

    const data = insertResult.rows[0]

    const created: TradeOrder = {
      id: data.id,
      userId: data.user_id,
      propertyId: data.property_id,
      type: data.type,
      tokens: Number(data.tokens ?? 0),
      pricePerToken: Number(data.price_per_token ?? 0),
      totalValue: Number(data.total_value ?? totalValue),
      status: data.status,
      createdAt: data.created_at ? new Date(data.created_at) : new Date(),
    }

    return NextResponse.json({ success: true, order: created }, { status: 201 })
  } catch (error) {
    console.error('Error creating trade order:', error)
    return NextResponse.json(
      { error: 'Failed to create trade order', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
})
