import { NextRequest, NextResponse } from 'next/server'
import { Property } from '@/types'
import { query } from '@/lib/database'
import { triggerValuationAsync } from '@/lib/ai-service'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    
    // Extract query parameters
    const search = searchParams.get('search')?.toLowerCase() || ''
    const category = searchParams.get('category') || 'all'
    const yieldMin = parseFloat(searchParams.get('yieldMin') || '0')
    const yieldMax = parseFloat(searchParams.get('yieldMax') || '100')
    const priceMin = parseFloat(searchParams.get('priceMin') || '0')
    const priceMax = parseFloat(searchParams.get('priceMax') || 'Infinity')
    const sortBy = searchParams.get('sortBy') || 'newest'
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    // Build SQL query
    let sqlQuery = `
      SELECT 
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
        COUNT(*) OVER() as total_count
      FROM properties
      WHERE 1=1
    `
    const queryParams: any[] = []
    let paramIndex = 1

    // Apply search filter
    if (search) {
      sqlQuery += ` AND (LOWER(title) LIKE $${paramIndex} OR LOWER(location) LIKE $${paramIndex})`
      queryParams.push(`%${search}%`)
      paramIndex++
    }

    // Apply category filter
    if (category !== 'all') {
      sqlQuery += ` AND property_type = $${paramIndex}`
      queryParams.push(category)
      paramIndex++
    }

    // Apply yield filter
    if (yieldMin > 0 || yieldMax < 100) {
      sqlQuery += ` AND expected_yield BETWEEN $${paramIndex} AND $${paramIndex + 1}`
      queryParams.push(yieldMin, yieldMax)
      paramIndex += 2
    }

    // Apply price filter
    if (priceMin > 0 || priceMax < Infinity) {
      sqlQuery += ` AND total_value BETWEEN $${paramIndex} AND $${paramIndex + 1}`
      queryParams.push(priceMin, priceMax)
      paramIndex += 2
    }

    // Apply sorting
    if (sortBy === 'newest') {
      sqlQuery += ` ORDER BY created_at DESC`
    } else if (sortBy === 'oldest') {
      sqlQuery += ` ORDER BY created_at ASC`
    } else if (sortBy === 'price_asc') {
      sqlQuery += ` ORDER BY total_value ASC`
    } else if (sortBy === 'price_desc') {
      sqlQuery += ` ORDER BY total_value DESC`
    } else if (sortBy === 'yield_desc') {
      sqlQuery += ` ORDER BY expected_yield DESC`
    } else {
      sqlQuery += ` ORDER BY created_at DESC`
    }

    // Apply pagination
    sqlQuery += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`
    queryParams.push(limit, offset)

    const result = await query(sqlQuery, queryParams)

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

    // Helper function to get fallback image based on property type
    const getFallbackImage = (propertyType: string, index: number = 0): string => {
      const baseUrl = 'https://images.unsplash.com/photo-'
      const images: Record<string, string[]> = {
        residential: [
          '1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
          '1502672260266-1c1ef2d93688?w=800&h=600&fit=crop',
          '1524293581269-a9a29a02aa24?w=800&h=600&fit=crop',
          '1560333550-cac221516629?w=800&h=600&fit=crop',
        ],
        commercial: [
          '1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
          '1497366216548-37526070297c?w=800&h=600&fit=crop',
          '1554118811-1e0d58224f24?w=800&h=600&fit=crop',
          '1582408921715-18e7806363c7?w=800&h=600&fit=crop',
        ],
        industrial: [
          '1586528116311-ad8dd3c8310d?w=800&h=600&fit=crop',
          '1587293852726-70cdb120d5ae?w=800&h=600&fit=crop',
          '1565610222536-ef125c59da2e?w=800&h=600&fit=crop',
          '1567942712680-ba6b6a481b2e?w=800&h=600&fit=crop',
        ],
      }
      const typeImages = images[propertyType] || images.residential
      return baseUrl + typeImages[index % typeImages.length]
    }

    // Transform the data to match the expected format
    const transformedProperties: Property[] = result.rows.map((property: any) => {
      let images = parseImages(property.images)
      
      // If no images, add fallback based on property type
      if (images.length === 0) {
        images = [getFallbackImage(property.property_type || 'residential', 0)]
      }
      
      return {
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
    })

    const total = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0

    return NextResponse.json({
      success: true,
      properties: transformedProperties,
      pagination: {
        total,
        limit,
        offset,
        hasMore: (offset + limit) < total,
      },
    })
  } catch (error) {
    console.error('Error fetching properties:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch properties',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Validate required fields
    if (!body.title || !body.description || !body.location) {
      return NextResponse.json(
        { error: 'Title, description, and location are required' },
        { status: 400 }
      )
    }

    // Insert new property into PostgreSQL
    const insertResult = await query(
      `INSERT INTO properties (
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
        documents
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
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
        created_at`,
      [
        body.title,
        body.description,
        body.location,
        body.images || [],
        body.totalValue || 0,
        body.tokenPrice || 0,
        body.totalTokens || 0,
        body.availableTokens || body.totalTokens || 0,
        body.expectedYield || 0,
        body.propertyType || 'residential',
        body.status || 'coming_soon',
        body.features || [],
        body.documents || []
      ]
    )

    const newProperty = insertResult.rows[0]

    // Transform the data to match the expected format
    const transformedProperty: Property = {
      id: newProperty.id,
      title: newProperty.title,
      images: Array.isArray(newProperty.images) ? newProperty.images : [],
      description: newProperty.description,
      location: newProperty.location, 
      totalValue: newProperty.total_value,
      tokenPrice: newProperty.token_price,
      totalTokens: newProperty.total_tokens,
      availableTokens: newProperty.available_tokens,
      expectedYield: newProperty.expected_yield,
      propertyType: newProperty.property_type,
      status: newProperty.status,
      features: newProperty.features || [],
      documents: newProperty.documents || [],
      createdAt: new Date(newProperty.created_at)
    }

    // Trigger AI valuation generation (non-blocking)
    if (newProperty.id) {
      console.log(`Triggering AI valuation for new property: ${newProperty.id}`)
      triggerValuationAsync(newProperty.id, false)
    }

    return NextResponse.json({
      success: true,
      data: transformedProperty
    }, { status: 201 })
  } catch (error) {
    console.error('Error creating property:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create property',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
