'use client'

import React, { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import Header from '@/components/Header'
import { 
  ArrowLeft, 
  Heart, 
  Share2, 
  MapPin, 
  Building, 
  TrendingUp, 
  Coins,
  FileText,
  Download,
  Star,
  CheckCircle,
  Calculator,
  Wallet,
  Loader2
} from 'lucide-react'
import { Property } from '@/types'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { useWishlist } from '@/contexts/WishlistContext'
import { useAuth } from '@/contexts/AuthContext'
import { usePortfolio } from '@/contexts/PortfolioContext'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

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

const investmentSchema = z.object({
  tokens: z.number().min(1, 'Must invest in at least 1 token'),
  amount: z.number().min(1, 'Investment amount must be positive'),
})

type InvestmentForm = z.infer<typeof investmentSchema>

export default function PropertyDetailPage() {
  const params = useParams()
  const { isAuthenticated, user } = useAuth()
  const { addToWishlist, removeFromWishlist, isInWishlist } = useWishlist()
  const { addInvestment } = usePortfolio()
  const [selectedImage, setSelectedImage] = useState(0)
  const [isInvestDialogOpen, setIsInvestDialogOpen] = useState(false)
  const [investmentTokens, setInvestmentTokens] = useState(1)
  const [property, setProperty] = useState<Property | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Fetch property data from API
  useEffect(() => {
    const fetchProperty = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch(`/api/properties/${params.id}`)
        
        if (!response.ok) {
          if (response.status === 404) {
            setError('Property not found')
          } else {
            setError('Failed to fetch property')
          }
          return
        }
        
        const data = await response.json()
        setProperty(data)
      } catch (err) {
        console.error('Error fetching property:', err)
        setError('Failed to fetch property')
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchProperty()
    }
  }, [params.id])

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<InvestmentForm>({
    resolver: zodResolver(investmentSchema),
    defaultValues: {
      tokens: 1,
      amount: 0,
    },
  })

  const watchedTokens = watch('tokens')

  React.useEffect(() => {
    if (property) {
      setValue('amount', watchedTokens * property.tokenPrice)
    }
  }, [watchedTokens, property, setValue])

  // Initialize form with property data when it loads
  React.useEffect(() => {
    if (property) {
      setValue('tokens', 1)
      setValue('amount', property.tokenPrice)
    }
  }, [property, setValue])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Loading Property...</h1>
          <p className="text-muted-foreground">Please wait while we fetch the property details.</p>
        </div>
      </div>
    )
  }

  // Error state
  if (error || !property) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <h1 className="text-2xl font-bold mb-4">
            {error === 'Property not found' ? 'Property Not Found' : 'Error Loading Property'}
          </h1>
          <p className="text-muted-foreground mb-8">
            {error === 'Property not found' 
              ? "The property you're looking for doesn't exist."
              : "There was an error loading the property. Please try again."
            }
          </p>
          <Link href="/properties">
            <Button>Back to Properties</Button>
          </Link>
        </div>
      </div>
    )
  }

  const handleWishlistToggle = async () => {
    try {
      if (isInWishlist(property.id)) {
        await removeFromWishlist(property.id)
      } else {
        await addToWishlist(property.id)
      }
    } catch (error) {
      console.error('Failed to update wishlist:', error)
    }
  }

  const onInvest = async (data: InvestmentForm) => {
    if (!isAuthenticated || !user) {
      alert('Please log in to invest in properties')
      return
    }

    if (user.kycStatus !== 'verified') {
      alert('KYC verification required. Please complete KYC verification before investing.')
      setIsInvestDialogOpen(false)
      return
    }

    if (!user.walletAddress) {
      alert('Wallet connection required. Please connect your wallet before investing.')
      setIsInvestDialogOpen(false)
      return
    }

    try {
      // Call the purchase API endpoint
      const response = await fetch('/api/blockchain/purchase', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
          'x-user-id': user.id,
        },
        body: JSON.stringify({
          propertyId: property.id,
          tokens: data.tokens,
          price: data.amount,
          walletAddress: user.walletAddress,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Purchase failed')
      }

      // Update local portfolio
      await addInvestment({
        userId: user.id,
        propertyId: property.id,
        tokensOwned: data.tokens,
        purchasePrice: data.amount,
        currentValue: data.amount,
        purchaseDate: new Date(),
        returns: 0,
      })
      
      setIsInvestDialogOpen(false)
      alert(`Successfully purchased ${data.tokens} tokens! Transaction hash: ${result.transaction.txHash}`)
      
      // Refresh property data to update available tokens
      window.location.reload()
    } catch (error) {
      console.error('Investment failed:', error)
      alert(error instanceof Error ? error.message : 'Investment failed. Please try again.')
    }
  }

  const fundedPercentage = ((property.totalTokens - property.availableTokens) / property.totalTokens) * 100

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6">
          <Link href="/properties" className="flex items-center text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Properties
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            {/* Image Gallery */}
            <div className="mb-8">
              <div className="relative mb-4">
                <img
                  src={property.images && property.images.length > 0 ? property.images[selectedImage] : getFallbackImage(property.propertyType, selectedImage)}
                  alt={property.title}
                  className="w-full h-96 object-cover rounded-lg"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    const fallback = getFallbackImage(property.propertyType, selectedImage)
                    if (target.src !== fallback) {
                      target.src = fallback
                    } else {
                      target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="800" height="600"%3E%3Crect fill="%23ddd" width="800" height="600"/%3E%3Ctext fill="%23999" font-family="sans-serif" font-size="24" dy="10.5" font-weight="bold" x="50%25" y="50%25" text-anchor="middle"%3ENo Image Available%3C/text%3E%3C/svg%3E'
                    }
                  }}
                />
                
                {/* Status Badge */}
                <div className="absolute top-4 left-4">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                    property.status === 'active' ? 'bg-green-500 text-white' :
                    property.status === 'sold_out' ? 'bg-red-500 text-white' :
                    'bg-yellow-500 text-white'
                  }`}>
                    {property.status === 'active' ? 'Available' :
                     property.status === 'sold_out' ? 'Sold Out' :
                     'Coming Soon'}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="absolute top-4 right-4 flex gap-2">
                    <button
                      onClick={handleWishlistToggle}
                      className="p-2 bg-background/80 backdrop-blur-sm rounded-full hover:bg-background transition-colors"
                    >
                      <Heart className={`h-5 w-5 ${
                        isInWishlist(property.id) ? 'fill-red-500 text-red-500' : 'text-muted-foreground'
                      }`} />
                    </button>
                  <button className="p-2 bg-background/80 backdrop-blur-sm rounded-full hover:bg-background transition-colors">
                    <Share2 className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {/* Image Thumbnails */}
              {(property.images.length > 1 || property.images.length === 0) && (
                <div className="flex gap-2 overflow-x-auto">
                  {property.images.length > 0 ? (
                    property.images.map((image, index) => (
                      <button
                        key={index}
                        onClick={() => setSelectedImage(index)}
                        className={`flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 transition-colors ${
                          selectedImage === index ? 'border-primary' : 'border-transparent'
                        }`}
                      >
                        <img
                          src={image}
                          alt={`${property.title} ${index + 1}`}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.src = getFallbackImage(property.propertyType, index)
                          }}
                        />
                      </button>
                    ))
                  ) : (
                    // Show at least one thumbnail with fallback image
                    <button
                      onClick={() => setSelectedImage(0)}
                      className="flex-shrink-0 w-20 h-20 rounded-md overflow-hidden border-2 border-primary"
                    >
                      <img
                        src={getFallbackImage(property.propertyType, 0)}
                        alt={property.title}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Property Info */}
            <div className="space-y-6">
              <div>
                <h1 className="text-3xl font-bold mb-2">{property.title}</h1>
                <div className="flex items-center text-muted-foreground mb-4">
                  <MapPin className="h-4 w-4 mr-1" />
                  {property.location}
                </div>
                <p className="text-lg">{property.description}</p>
              </div>

              {/* Key Metrics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatCurrency(property.totalValue)}</div>
                    <p className="text-sm text-muted-foreground">Total Value</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatCurrency(property.tokenPrice)}</div>
                    <p className="text-sm text-muted-foreground">Token Price</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{formatPercentage(property.expectedYield).replace('+', '')}</div>
                    <p className="text-sm text-muted-foreground">Expected Yield</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-2xl font-bold">{property.availableTokens.toLocaleString()}</div>
                    <p className="text-sm text-muted-foreground">Available Tokens</p>
                  </CardContent>
                </Card>
              </div>

              {/* Funding Progress */}
              <Card>
                <CardHeader>
                  <CardTitle>Funding Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="w-full bg-muted rounded-full h-3 mb-4">
                    <div 
                      className="bg-primary h-3 rounded-full transition-all"
                      style={{ width: `${fundedPercentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>{Math.round(fundedPercentage)}% funded</span>
                    <span>{(property.totalTokens - property.availableTokens).toLocaleString()} / {property.totalTokens.toLocaleString()} tokens sold</span>
                  </div>
                </CardContent>
              </Card>

              {/* Features */}
              <Card>
                <CardHeader>
                  <CardTitle>Property Features</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {property.features.map((feature, index) => (
                      <div key={index} className="flex items-center">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                        <span className="text-sm">{feature}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Documents */}
              {property.documents.length > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Property Documents</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {property.documents.map((doc) => (
                        <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                          <div className="flex items-center">
                            <FileText className="h-4 w-4 mr-3 text-muted-foreground" />
                            <div>
                              <div className="font-medium">{doc.name}</div>
                              <div className="text-sm text-muted-foreground capitalize">{doc.type}</div>
                            </div>
                          </div>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>

          {/* Investment Panel */}
          <div className="lg:col-span-1">
            <div className="sticky top-24">
              <Card>
                <CardHeader>
                  <CardTitle>Investment Details</CardTitle>
                  <CardDescription>
                    Invest in this property starting from {formatCurrency(property.tokenPrice)}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Property Type</span>
                      <span className="font-medium capitalize">{property.propertyType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Expected Yield</span>
                      <span className="font-medium text-green-600">{formatPercentage(property.expectedYield).replace('+', '')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Min Investment</span>
                      <span className="font-medium">{formatCurrency(property.tokenPrice)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Total Tokens</span>
                      <span className="font-medium">{property.totalTokens.toLocaleString()}</span>
                    </div>
                  </div>

                  {property.status === 'active' ? (
                    isAuthenticated && user ? (
                      user.kycStatus === 'verified' ? (
                        <Dialog open={isInvestDialogOpen} onOpenChange={setIsInvestDialogOpen}>
                          <DialogTrigger asChild>
                            <Button className="w-full" variant="gradient" size="lg">
                              <Wallet className="mr-2 h-4 w-4" />
                              Invest Now
                            </Button>
                          </DialogTrigger>
                      ) : (
                        <div className="space-y-2">
                          <Button 
                            className="w-full" 
                            variant="gradient" 
                            size="lg"
                            disabled
                          >
                            <Wallet className="mr-2 h-4 w-4" />
                            KYC Verification Required
                          </Button>
                          <p className="text-sm text-muted-foreground text-center">
                            Please complete KYC verification to invest
                          </p>
                          <Link href="/kyc" className="block">
                            <Button variant="outline" className="w-full" size="sm">
                              Complete KYC
                            </Button>
                          </Link>
                        </div>
                      )
                    ) : (
                      <div className="space-y-2">
                        <Button 
                          className="w-full" 
                          variant="gradient" 
                          size="lg"
                          onClick={() => alert('Please log in to invest in properties')}
                        >
                          <Wallet className="mr-2 h-4 w-4" />
                          Login to Invest
                        </Button>
                        <p className="text-sm text-muted-foreground text-center">
                          You must be logged in to invest
                        </p>
                      </div>
                    )
                  ) : null}
                  
                  {/* Investment Dialog - Only shown when user is authenticated and KYC verified */}
                  {property.status === 'active' && isAuthenticated && user && user.kycStatus === 'verified' && (
                    <Dialog open={isInvestDialogOpen} onOpenChange={setIsInvestDialogOpen}>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Invest in {property.title}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit(onInvest)} className="space-y-6">
                          <div>
                            <label className="text-sm font-medium mb-2 block">Number of Tokens</label>
                            <Input
                              {...register('tokens', { valueAsNumber: true })}
                              type="number"
                              min="1"
                              max={property.availableTokens}
                              className={errors.tokens ? 'border-red-500' : ''}
                            />
                            {errors.tokens && (
                              <p className="text-red-500 text-sm mt-1">{errors.tokens.message}</p>
                            )}
                          </div>

                          <div>
                            <label className="text-sm font-medium mb-2 block">Investment Amount</label>
                            <Input
                              {...register('amount', { valueAsNumber: true })}
                              type="number"
                              disabled
                              className="bg-muted"
                            />
                          </div>

                          <div className="space-y-2 p-4 bg-muted rounded-lg">
                            <div className="flex justify-between text-sm">
                              <span>Token Price:</span>
                              <span>{formatCurrency(property.tokenPrice)}</span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span>Tokens:</span>
                              <span>{watchedTokens}</span>
                            </div>
                            <div className="flex justify-between font-medium">
                              <span>Total Investment:</span>
                              <span>{formatCurrency(watchedTokens * property.tokenPrice)}</span>
                            </div>
                          </div>

                          <Button type="submit" className="w-full" variant="gradient">
                            Confirm Investment
                          </Button>
                        </form>
                      </DialogContent>
                    </Dialog>
                  ) : property.status === 'sold_out' ? (
                    <Button className="w-full" disabled>
                      Sold Out
                    </Button>
                  ) : (
                    <Button className="w-full" disabled>
                      Coming Soon
                    </Button>
                  )}

                  <div className="text-center">
                    <Link href={`/valuation/${property.id}`} className="text-sm text-primary hover:underline">
                      View AI Valuation Report
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
