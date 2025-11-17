import { NextRequest, NextResponse } from 'next/server'
import { TradeOrder } from '@/types'
import { query } from '@/lib/database'
import { requireAuth } from '@/lib/auth-middleware'

// PATCH /api/trade-orders/[id] - update order (currently supports status updates like cancel)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  // Use requireAuth wrapper
  return requireAuth(async (req: NextRequest, user) => {
    try {
      const body = await request.json()
      const { status } = body || {}

      if (!status) {
        return NextResponse.json(
          { error: 'status is required' },
          { status: 400 }
        )
      }

      // Verify user owns this order (unless admin)
      const orderCheck = await query(
        'SELECT user_id FROM trade_orders WHERE id = $1',
        [params.id]
      )

      if (orderCheck.rows.length === 0) {
        return NextResponse.json(
          { error: 'Trade order not found' },
          { status: 404 }
        )
      }

      if (!user.isAdmin && orderCheck.rows[0].user_id !== user.id) {
        return NextResponse.json(
          { error: 'Unauthorized. You can only update your own orders.' },
          { status: 403 }
        )
      }

    const updateData: any = { status }
    if (status === 'filled') {
      updateData.filled_at = new Date().toISOString()
    }

    const updateResult = await query(
      `UPDATE trade_orders 
       SET status = $1${status === 'filled' ? ', filled_at = NOW()' : ''}
       WHERE id = $2
       RETURNING *`,
      status === 'filled' ? [status, params.id] : [status, params.id]
    )

    if (updateResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Trade order not found' },
        { status: 404 }
      )
    }

    const data = updateResult.rows[0]

    const order: TradeOrder = {
      id: data.id,
      userId: data.user_id,
      propertyId: data.property_id,
      type: data.type,
      tokens: Number(data.tokens ?? 0),
      pricePerToken: Number(data.price_per_token ?? 0),
      totalValue: Number(data.total_value ?? 0),
      status: data.status,
      createdAt: data.created_at ? new Date(data.created_at) : new Date(),
    }

    return NextResponse.json({ success: true, order })
  } catch (error) {
    console.error('Error updating trade order:', error)
    return NextResponse.json(
      { error: 'Failed to update trade order', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
    }
  })(request)
}
