import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    // Fetch all properties with their latest valuation status
    const result = await query(`
      SELECT 
        p.id,
        p.title,
        p.location,
        p.status,
        p.total_value,
        p.token_price,
        p.total_tokens,
        p.available_tokens,
        p.expected_yield,
        p.property_type,
        p.description,
        p.images,
        p.features,
        p.documents,
        p.created_at,
        pv.id as valuation_id,
        pv.ai_score,
        pv.confidence,
        pv.estimated_value,
        pv.created_at as valuation_created_at,
        pv.updated_at as valuation_updated_at
      FROM properties p
      LEFT JOIN LATERAL (
        SELECT id, ai_score, confidence, estimated_value, created_at, updated_at
        FROM property_valuations
        WHERE property_id = p.id
        ORDER BY created_at DESC
        LIMIT 1
      ) pv ON true
      ORDER BY p.created_at DESC
    `)

    const properties = result.rows.map((row: any) => ({
      id: row.id,
      title: row.title,
      location: row.location,
      status: row.status,
      totalValue: parseFloat(row.total_value || 0),
      tokenPrice: parseFloat(row.token_price || 0),
      totalTokens: parseFloat(row.total_tokens || 0),
      availableTokens: parseFloat(row.available_tokens || 0),
      expectedYield: parseFloat(row.expected_yield || 0),
      propertyType: row.property_type,
      description: row.description,
      images: row.images || [],
      features: row.features || [],
      documents: row.documents || [],
      createdAt: row.created_at,
      hasValuation: !!row.valuation_id,
      valuation: row.valuation_id ? {
        id: row.valuation_id,
        aiScore: row.ai_score,
        confidence: row.confidence,
        estimatedValue: parseFloat(row.estimated_value || 0),
        createdAt: row.valuation_created_at,
        updatedAt: row.valuation_updated_at
      } : null
    }))

    // Calculate stats
    const stats = {
      total: properties.length,
      withValuation: properties.filter(p => p.hasValuation).length,
      withoutValuation: properties.filter(p => !p.hasValuation).length
    }

    return NextResponse.json({
      success: true,
      properties,
      stats
    })
  } catch (error) {
    console.error('Error fetching properties with valuations:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch properties',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

