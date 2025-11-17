'use client'

import React, { useState, useMemo, useEffect } from 'react'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Header from '@/components/Header'
import { 
  Search, 
  Filter, 
  Globe, 
  ArrowRight, 
  Heart,
  TrendingUp,
  Building,
  MapPin,
  Coins,
  Loader2
} from 'lucide-react'
import { Property } from '@/types'
import { propertyCategories, yieldRanges, priceRanges } from '@/lib/mockData'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { useWishlist } from '@/contexts/WishlistContext'
import { useAuth } from '@/contexts/AuthContext'

// Helper function to get fallback image based on property type
const getFallbackImage = (propertyType: string): string => {
  const baseUrl = 'https://images.unsplash.com/photo-'
  const images: Record<string, string> = {
    residential: '1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
    commercial: '1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
    industrial: '1586528116311-ad8dd3c8310d?w=800&h=600&fit=crop',
  }
  return baseUrl + (images[propertyType] || images.residential)
}

export default function PropertiesPage() {
  const { isAuthenticated } = useAuth()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedYieldRange, setSelectedYieldRange] = useState('all')
  const [selectedPriceRange, setSelectedPriceRange] = useState('all')
  const [sortBy, setSortBy] = useState('newest')
  const [properties, setProperties] = useState<Property[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalCount, setTotalCount] = useState(0)

  // Fetch properties from API
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Build query parameters
        const params = new URLSearchParams()
        if (searchTerm) params.append('search', searchTerm)
        if (selectedCategory !== 'all') params.append('category', selectedCategory)
        if (selectedYieldRange !== 'all') {
          const yieldRange = yieldRanges.find(range => range.id === selectedYieldRange)
          if (yieldRange) {
            params.append('yieldMin', yieldRange.min.toString())
            params.append('yieldMax', yieldRange.max.toString())
          }
        }
        if (selectedPriceRange !== 'all') {
          const priceRange = priceRanges.find(range => range.id === selectedPriceRange)
          if (priceRange) {
            params.append('priceMin', priceRange.min.toString())
            params.append('priceMax', priceRange.max.toString())
          }
        }
        params.append('sortBy', sortBy)
        params.append('limit', '50')

        const response = await fetch(`/api/properties`)
        console.log(response)
        if (!response.ok) {
          setError('Failed to fetch properties')
          return
        }
        
        const data = await response.json()
        console.log(data)
        setProperties(data.properties || [])
        setTotalCount(data.pagination?.total || 0)
      } catch (err) {
        console.error('Error fetching properties:', err)
        setError('Failed to fetch properties')
      } finally {
        setLoading(false)
      }
    }

    fetchProperties()
  }, [searchTerm, selectedCategory, selectedYieldRange, selectedPriceRange, sortBy])

  const filteredProperties = useMemo(() => {
    return properties
  }, [properties])

  const handleWishlistToggle = async (propertyId: string) => {
    try {
      if (isInWishlist(propertyId)) {
        await removeFromWishlist(propertyId)
      } else {
        await addToWishlist(propertyId)
      }
    } catch (error) {
      console.error('Failed to update wishlist:', error)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-4">Investment Properties</h1>
          <p className="text-muted-foreground text-lg">
            Discover premium real estate investment opportunities from around the world.
          </p>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="text-center py-12">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Loading Properties...</h3>
            <p className="text-muted-foreground">Please wait while we fetch the latest properties.</p>
          </div>
        )}

        {/* Error State */}
        {error && !loading && (
          <div className="text-center py-12">
            <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">Error Loading Properties</h3>
            <p className="text-muted-foreground mb-4">{error}</p>
            <Button onClick={() => window.location.reload()}>Try Again</Button>
          </div>
        )}

        {/* Content - only show when not loading and no error */}
        {!loading && !error && (
          <>

        {/* Search and Filters */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
          <div className="lg:col-span-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search properties by name or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-muted-foreground" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <option value="newest">Newest First</option>
              <option value="yield_high">Highest Yield</option>
              <option value="yield_low">Lowest Yield</option>
              <option value="price_high">Highest Price</option>
              <option value="price_low">Lowest Price</option>
            </select>
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap gap-4 mb-8">
          <div>
            <label className="text-sm font-medium mb-2 block">Property Type</label>
            <div className="flex flex-wrap gap-2">
              {propertyCategories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedCategory(category.id)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedCategory === category.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  {category.name} ({category.count})
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Expected Yield</label>
            <div className="flex flex-wrap gap-2">
              {yieldRanges.map((range) => (
                <button
                  key={range.id}
                  onClick={() => setSelectedYieldRange(range.id)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedYieldRange === range.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  {range.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-2 block">Price Range</label>
            <div className="flex flex-wrap gap-2">
              {priceRanges.map((range) => (
                <button
                  key={range.id}
                  onClick={() => setSelectedPriceRange(range.id)}
                  className={`px-3 py-1 rounded-full text-sm transition-colors ${
                    selectedPriceRange === range.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted hover:bg-muted/80'
                  }`}
                >
                  {range.name}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Results Count */}
        <div className="mb-6">
          <p className="text-muted-foreground">
            Showing {filteredProperties.length} of {totalCount} properties
          </p>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property, index) => (
            <motion.div
              key={property.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="overflow-hidden hover:shadow-lg transition-shadow group">
                <div className="relative">
                  <img
                    src={property.images && property.images.length > 0 ? property.images[0] : getFallbackImage(property.propertyType)}
                    alt={property.title}
                    className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-300"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement
                      // Try fallback image
                      const fallback = getFallbackImage(property.propertyType)
                      if (target.src !== fallback) {
                        target.src = fallback
                      } else {
                        // Ultimate fallback - placeholder
                        target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23ddd" width="400" height="300"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="20" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3ENo Image%3C/text%3E%3C/svg%3E'
                      }
                    }}
                  />
                  
                  {/* Status Badge */}
                  <div className="absolute top-4 left-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      property.status === 'active' ? 'bg-green-500 text-white' :
                      property.status === 'sold_out' ? 'bg-red-500 text-white' :
                      'bg-yellow-500 text-white'
                    }`}>
                      {property.status === 'active' ? 'Available' :
                       property.status === 'sold_out' ? 'Sold Out' :
                       'Coming Soon'}
                    </span>
                  </div>

                  {/* Yield Badge */}
                  <div className="absolute top-4 right-4">
                    <span className="bg-primary text-primary-foreground px-2 py-1 rounded-full text-xs font-medium">
                      {formatPercentage(property.expectedYield).replace('+', '')} Yield
                    </span>
                  </div>

                  {/* Wishlist Button */}
                  {isAuthenticated && (
                    <button
                      onClick={() => handleWishlistToggle(property.id)}
                      className="absolute bottom-4 right-4 p-2 bg-background/80 backdrop-blur-sm rounded-full hover:bg-background transition-colors"
                    >
                      <Heart className={`h-4 w-4 ${
                        isInWishlist(property.id) ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
                      }`} />
                    </button>
                  )}
                </div>

                <CardHeader>
                  <CardTitle className="line-clamp-1">{property.title}</CardTitle>
                  <CardDescription className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    {property.location}
                  </CardDescription>
                </CardHeader>

                <CardContent>
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center">
                        <Building className="h-4 w-4 mr-1" />
                        Total Value
                      </span>
                      <span className="font-medium">{formatCurrency(property.totalValue)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center">
                        <Coins className="h-4 w-4 mr-1" />
                        Token Price
                      </span>
                      <span className="font-medium">{formatCurrency(property.tokenPrice)}</span>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground flex items-center">
                        <TrendingUp className="h-4 w-4 mr-1" />
                        Available
                      </span>
                      <span className="font-medium">{property.availableTokens.toLocaleString()} tokens</span>
                    </div>

                    {/* Progress Bar */}
                    <div className="w-full bg-muted rounded-full h-2">
                      <div 
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ 
                          width: `${((property.totalTokens - property.availableTokens) / property.totalTokens) * 100}%` 
                        }}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground text-center">
                      {Math.round(((property.totalTokens - property.availableTokens) / property.totalTokens) * 100)}% funded
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Link href={`/properties/${property.id}`} className="flex-1">
                      <Button className="w-full group">
                        View Details
                        <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {filteredProperties.length === 0 && (
          <div className="text-center py-12">
            <Building className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2">No properties found</h3>
            <p className="text-muted-foreground">
              Try adjusting your search criteria or filters to find more properties.
            </p>
          </div>
        )}
          </>
        )}
      </div>
    </div>
  )
}
