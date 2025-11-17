import { NextRequest, NextResponse } from 'next/server'
import { Property } from '@/types'
import { query } from '@/lib/database'
import { triggerValuationAsync } from '@/lib/ai-service'

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Fetch property from PostgreSQL
    const result = await query(
      `SELECT 
        id,
        title,
        description,
        location,
        images,
        total_value,
        token_price,
        total_tokens,
        available_tokens,
        expected_yield,
        property_type,
        status,
        features,
        documents,
        created_at
      FROM properties
      WHERE id = $1`,
      [params.id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    const property = result.rows[0]

    // Helper function to parse images array and clean URLs
    const parseImages = (images: any): string[] => {
      if (!images) return []
      
      let imageArray: string[] = []
      
      if (Array.isArray(images)) {
        imageArray = images
      } else if (typeof images === 'string') {
        try {
          // Try to parse as JSON first
          const parsed = JSON.parse(images)
          if (Array.isArray(parsed)) {
            imageArray = parsed
          } else {
            return []
          }
        } catch (e) {
          // If parsing fails, return empty array (don't treat as single URL)
          return []
        }
      } else {
        return []
      }
      
      // Clean and validate URLs
      return imageArray
        .filter((img): img is string => typeof img === 'string' && img.trim().length > 0)
        .map(img => {
          // Remove quotes and brackets if present
          let cleaned = img.trim()
          // Remove leading/trailing quotes
          cleaned = cleaned.replace(/^["']|["']$/g, '')
          // Remove brackets if present
          cleaned = cleaned.replace(/^\[|\]$/g, '')
          // Remove any remaining quotes
          cleaned = cleaned.replace(/^["']|["']$/g, '')
          return cleaned.trim()
        })
        .filter(img => {
          // Only keep valid HTTP/HTTPS URLs
          try {
            const url = new URL(img)
            return url.protocol === 'http:' || url.protocol === 'https:'
          } catch {
            return false
          }
        })
    }

    // Helper function to get fallback image
    const getFallbackImage = (propertyType: string): string => {
      const baseUrl = 'https://images.unsplash.com/photo-'
      const images: Record<string, string> = {
        residential: '1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
        commercial: '1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
        industrial: '1586528116311-ad8dd3c8310d?w=800&h=600&fit=crop',
      }
      return baseUrl + (images[propertyType] || images.residential)
    }

    let images = parseImages(property.images)
    if (images.length === 0) {
      images = [getFallbackImage(property.property_type || 'residential')]
    }

    // Transform the data to match the expected format
    const transformedProperty: Property = {
      id: property.id,
      title: property.title ?? 'Untitled Property',
      description: property.description ?? '',
      location: property.location ?? 'Unknown',
      images,
      totalValue: Number(property.total_value ?? 0),
      tokenPrice: Number(property.token_price ?? 0),
      totalTokens: Number(property.total_tokens ?? 0),
      availableTokens: Number(property.available_tokens ?? 0),
      expectedYield: Number(property.expected_yield ?? 0),
      propertyType: property.property_type ?? 'residential',
      status: property.status ?? 'coming_soon',
      features: Array.isArray(property.features) ? property.features : [],
      documents: Array.isArray(property.documents) ? property.documents : [],
      createdAt: property.created_at ? new Date(property.created_at) : new Date()
    }

    return NextResponse.json(transformedProperty)
  } catch (error) {
    console.error('Error fetching property:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch property',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    
    // Validate required fields
    if (!body.title || !body.description) {
      return NextResponse.json(
        { error: 'Title and description are required' },
        { status: 400 }
      )
    }

    // Update property in PostgreSQL
    const updateResult = await query(
      `UPDATE properties SET
        title = $1,
        description = $2,
        location = $3,
        images = $4,
        total_value = $5,
        token_price = $6,
        total_tokens = $7,
        available_tokens = $8,
        expected_yield = $9,
        property_type = $10,
        status = $11,
        features = $12,
        documents = $13,
        updated_at = NOW()
      WHERE id = $14
      RETURNING 
        id,
        title,
        description,
        location,
        images,
        total_value,
        token_price,
        total_tokens,
        available_tokens,
        expected_yield,
        property_type,
        status,
        features,
        documents,
        created_at,
        updated_at`,
      [
        body.title,
        body.description,
        body.location,
        body.images || [],
        body.totalValue,
        body.tokenPrice,
        body.totalTokens,
        body.availableTokens,
        body.expectedYield,
        body.propertyType,
        body.status,
        body.features || [],
        body.documents || [],
        params.id
      ]
    )

    if (updateResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    const updatedProperty = updateResult.rows[0]

    // Transform the data to match the expected format
    const transformedProperty: Property = {
      id: updatedProperty.id,
      title: updatedProperty.title,
      description: updatedProperty.description,
      location: updatedProperty.location,
      images: updatedProperty.images || [],
      totalValue: updatedProperty.total_value,
      tokenPrice: updatedProperty.token_price,
      totalTokens: updatedProperty.total_tokens,
      availableTokens: updatedProperty.available_tokens,
      expectedYield: updatedProperty.expected_yield,
      propertyType: updatedProperty.property_type,
      status: updatedProperty.status,
      features: updatedProperty.features || [],
      documents: updatedProperty.documents || [],
      createdAt: new Date(updatedProperty.created_at)
    }

    // Trigger AI valuation regeneration (non-blocking)
    console.log(`Triggering AI valuation regeneration for updated property: ${params.id}`)
    triggerValuationAsync(params.id, true) // force=true to regenerate

    return NextResponse.json(transformedProperty)
  } catch (error) {
    console.error('Error updating property:', error)
    return NextResponse.json(
      { 
        error: 'Failed to update property',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Delete property from PostgreSQL
    const result = await query(
      'DELETE FROM properties WHERE id = $1 RETURNING id',
      [params.id]
    )

    if (result.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ 
      success: true,
      message: 'Property deleted successfully' 
    })
  } catch (error) {
    console.error('Error deleting property:', error)
    return NextResponse.json(
      { 
        error: 'Failed to delete property',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
