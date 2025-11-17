import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { generateValuation, checkAIServiceHealth } from '@/lib/ai-service'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { propertyId, force } = body

    if (!propertyId) {
      return NextResponse.json(
        { error: 'propertyId is required' },
        { status: 400 }
      )
    }

    // Check if AI service is available
    const serviceHealth = await checkAIServiceHealth()
    if (!serviceHealth) {
      return NextResponse.json(
        { 
          error: 'AI service is not available',
          details: 'Please ensure the AI valuation service is running'
        },
        { status: 503 }
      )
    }

    // Check if property exists
    const propertyResult = await query(
      'SELECT id, title FROM properties WHERE id = $1',
      [propertyId]
    )

    if (propertyResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    // Check if valuation already exists (unless force=true)
    if (!force) {
      const existingResult = await query(
        'SELECT id FROM property_valuations WHERE property_id = $1 ORDER BY created_at DESC LIMIT 1',
        [propertyId]
      )

      if (existingResult.rows.length > 0) {
        return NextResponse.json({
          success: true,
          message: 'Valuation already exists',
          cached: true,
          valuation_id: existingResult.rows[0].id
        })
      }
    }

    // Generate valuation via AI service
    console.log(`Generating valuation for property: ${propertyId}`)
    const result = await generateValuation(propertyId, force || false)

    if (!result.success) {
      return NextResponse.json(
        { 
          error: 'Failed to generate valuation',
          details: result.error
        },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      valuation_id: result.valuation_id,
      message: 'Valuation generated successfully'
    })

  } catch (error) {
    console.error('Error generating valuation:', error)
    return NextResponse.json(
      { 
        error: 'Failed to generate valuation',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

