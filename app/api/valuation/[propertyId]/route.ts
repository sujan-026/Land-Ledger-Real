import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { generateValuation, checkAIServiceHealth } from '@/lib/ai-service'

export async function GET(
  request: NextRequest,
  { params }: { params: { propertyId: string } }
) {
  try {
    const propertyId = params.propertyId

    // Fetch valuation from database
    const result = await query(
      `SELECT 
        id,
        property_id,
        ai_score,
        confidence,
        estimated_value,
        value_range_low,
        value_range_high,
        factors,
        market_comparisons,
        price_history,
        risk_factors,
        opportunities,
        recommendations,
        created_at,
        updated_at
      FROM property_valuations
      WHERE property_id = $1
      ORDER BY created_at DESC
      LIMIT 1`,
      [propertyId]
    )

    // If valuation exists, return it
    if (result.rows.length > 0) {
      const valuation = result.rows[0]
      
      return NextResponse.json({
        success: true,
        data: {
          id: valuation.id,
          propertyId: valuation.property_id,
          aiScore: valuation.ai_score,
          confidence: valuation.confidence,
          estimatedValue: parseFloat(valuation.estimated_value),
          valueRange: {
            low: parseFloat(valuation.value_range_low),
            high: parseFloat(valuation.value_range_high)
          },
          factors: valuation.factors,
          marketComparisons: valuation.market_comparisons,
          priceHistory: valuation.price_history,
          riskFactors: valuation.risk_factors,
          opportunities: valuation.opportunities,
          recommendations: valuation.recommendations,
          createdAt: valuation.created_at,
          updatedAt: valuation.updated_at
        }
      })
    }

    // Valuation doesn't exist - check if we should generate it
    const serviceHealth = await checkAIServiceHealth()
    
    if (!serviceHealth) {
      return NextResponse.json(
        { 
          error: 'Valuation not found and AI service is not available',
          details: 'Please ensure the AI valuation service is running'
        },
        { status: 404 }
      )
    }

    // Verify property exists
    const propertyResult = await query(
      'SELECT id FROM properties WHERE id = $1',
      [propertyId]
    )

    if (propertyResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    // Generate valuation on-demand
    console.log(`Generating valuation on-demand for property: ${propertyId}`)
    
    try {
      const generationResult = await generateValuation(propertyId, false)
      
      if (!generationResult.success) {
        return NextResponse.json(
          { 
            error: 'Failed to generate valuation',
            details: generationResult.error,
            generating: true
          },
          { status: 202 } // Accepted - processing
        )
      }

      // Fetch the newly generated valuation
      const newResult = await query(
        `SELECT 
          id,
          property_id,
          ai_score,
          confidence,
          estimated_value,
          value_range_low,
          value_range_high,
          factors,
          market_comparisons,
          price_history,
          risk_factors,
          opportunities,
          recommendations,
          created_at,
          updated_at
        FROM property_valuations
        WHERE property_id = $1
        ORDER BY created_at DESC
        LIMIT 1`,
        [propertyId]
      )

      if (newResult.rows.length > 0) {
        const valuation = newResult.rows[0]
        
        return NextResponse.json({
          success: true,
          data: {
            id: valuation.id,
            propertyId: valuation.property_id,
            aiScore: valuation.ai_score,
            confidence: valuation.confidence,
            estimatedValue: parseFloat(valuation.estimated_value),
            valueRange: {
              low: parseFloat(valuation.value_range_low),
              high: parseFloat(valuation.value_range_high)
            },
            factors: valuation.factors,
            marketComparisons: valuation.market_comparisons,
            priceHistory: valuation.price_history,
            riskFactors: valuation.risk_factors,
            opportunities: valuation.opportunities,
            recommendations: valuation.recommendations,
            createdAt: valuation.created_at,
            updatedAt: valuation.updated_at
          }
        })
      }
    } catch (error) {
      console.error('Error generating valuation:', error)
      return NextResponse.json(
        { 
          error: 'Failed to generate valuation',
          details: error instanceof Error ? error.message : 'Unknown error',
          generating: true
        },
        { status: 202 }
      )
    }

    return NextResponse.json(
      { error: 'Valuation generation failed' },
      { status: 500 }
    )

  } catch (error) {
    console.error('Error fetching valuation:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch valuation',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

