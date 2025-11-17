import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { getSimulationStatus } from '@/lib/trading-simulator'

/**
 * GET /api/admin/trading-simulation/[sessionId]
 * Get details of a specific trading session
 */
export const GET = requireAuth(async (
  request: NextRequest, 
  user,
  context: { params: { sessionId: string } }
) => {
  try {
    // Check if user is admin
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }
    
    const { sessionId } = context.params
    
    if (!sessionId) {
      return NextResponse.json(
        { error: 'sessionId is required' },
        { status: 400 }
      )
    }
    
    const sessionData = await getSimulationStatus(sessionId)
    
    if (!sessionData) {
      return NextResponse.json(
        { error: 'Trading session not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json({
      success: true,
      session: sessionData
    })
    
  } catch (error) {
    console.error('[API] Error getting session details:', error)
    return NextResponse.json(
      { 
        error: 'Failed to get session details',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
})
