import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth-middleware'
import { simulateTradingSession, isSimulationRunning, getActiveSimulationId } from '@/lib/trading-simulator'

/**
 * POST /api/admin/trading-simulation
 * Start a new trading simulation
 */
export const POST = requireAuth(async (request: NextRequest, user) => {
  try {
    // Check if user is admin
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }
    
    // Check if a simulation is already running
    if (isSimulationRunning()) {
      return NextResponse.json(
        { 
          error: 'A trading simulation is already running',
          activeSimulationId: getActiveSimulationId()
        },
        { status: 409 }
      )
    }
    
    const body = await request.json()
    const { propertyIds, duration } = body
    
    // Validate input
    if (!propertyIds || !Array.isArray(propertyIds) || propertyIds.length === 0) {
      return NextResponse.json(
        { error: 'propertyIds is required and must be a non-empty array' },
        { status: 400 }
      )
    }
    
    if (propertyIds.length > 3) {
      return NextResponse.json(
        { error: 'Maximum 3 properties allowed per simulation' },
        { status: 400 }
      )
    }
    
    const durationSeconds = duration || 18
    
    if (durationSeconds < 10 || durationSeconds > 30) {
      return NextResponse.json(
        { error: 'Duration must be between 10 and 30 seconds' },
        { status: 400 }
      )
    }
    
    console.log(`[API] Starting trading simulation by admin ${user.id}`)
    console.log(`[API] Properties: ${propertyIds.join(', ')}`)
    console.log(`[API] Duration: ${durationSeconds}s`)
    
    // Start simulation (runs asynchronously)
    // Note: We don't await here because simulation runs in background
    const simulationPromise = simulateTradingSession(
      user.id,
      propertyIds,
      durationSeconds
    )
    
    // Return immediately with session ID
    // The simulation will complete in the background
    const result = await simulationPromise
    
    return NextResponse.json({
      success: true,
      message: 'Trading simulation completed',
      sessionId: result.sessionId,
      status: result.status,
      totalBotTrades: result.totalBotTrades,
      totalUserOrdersFilled: result.totalUserOrdersFilled,
      totalUserOrdersRejected: result.totalUserOrdersRejected,
      duration: result.duration
    })
    
  } catch (error) {
    console.error('[API] Error starting trading simulation:', error)
    return NextResponse.json(
      { 
        error: 'Failed to start trading simulation',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
})

/**
 * GET /api/admin/trading-simulation
 * Get current simulation status
 */
export const GET = requireAuth(async (request: NextRequest, user) => {
  try {
    // Check if user is admin
    if (!user.isAdmin) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }
    
    const isRunning = isSimulationRunning()
    const activeSimulationId = getActiveSimulationId()
    
    return NextResponse.json({
      success: true,
      isRunning,
      activeSimulationId
    })
    
  } catch (error) {
    console.error('[API] Error getting simulation status:', error)
    return NextResponse.json(
      { 
        error: 'Failed to get simulation status',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
})
