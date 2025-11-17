'use client'

import React, { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import Header from '@/components/Header'
import { 
  ArrowLeft, 
  Brain, 
  TrendingUp, 
  MapPin, 
  Building, 
  Star,
  CheckCircle,
  AlertTriangle,
  Download,
  Share2,
  Loader2
} from 'lucide-react'
import { Property } from '@/types'
import { formatCurrency, formatPercentage } from '@/lib/utils'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'

// Mock AI valuation data
const valuationData = {
  aiScore: 87,
  confidence: 92,
  estimatedValue: 2650000,
  valueRange: {
    low: 2400000,
    high: 2900000,
  },
  factors: [
    { name: 'Location Score', score: 95, weight: 30, impact: 'Very Positive' },
    { name: 'Market Trends', score: 82, weight: 25, impact: 'Positive' },
    { name: 'Property Condition', score: 88, weight: 20, impact: 'Positive' },
    { name: 'Rental Yield Potential', score: 85, weight: 15, impact: 'Positive' },
    { name: 'Economic Indicators', score: 75, weight: 10, impact: 'Neutral' },
  ],
  marketComparisons: [
    { type: 'Similar Properties', avgPrice: 2580000, count: 12 },
    { type: 'Neighborhood Average', avgPrice: 2420000, count: 156 },
    { type: 'City Average', avgPrice: 1950000, count: 2847 },
  ],
  priceHistory: [
    { month: 'Jan 2023', price: 2300000 },
    { month: 'Apr 2023', price: 2350000 },
    { month: 'Jul 2023', price: 2420000 },
    { month: 'Oct 2023', price: 2480000 },
    { month: 'Jan 2024', price: 2500000 },
    { month: 'Mar 2024', price: 2650000 },
  ],
  riskFactors: [
    { risk: 'Market Volatility', level: 'Low', description: 'Stable market conditions with low volatility' },
    { risk: 'Interest Rate Changes', level: 'Medium', description: 'Potential impact from interest rate fluctuations' },
    { risk: 'Regulatory Changes', level: 'Low', description: 'Minimal regulatory risk in current market' },
  ],
  opportunities: [
    'Strong rental demand in the area',
    'Upcoming infrastructure developments',
    'Growing tech sector employment',
    'Limited supply of similar properties',
  ],
  recommendations: [
    'Property is fairly valued at current price',
    'Strong investment potential with 8.5% expected yield',
    'Consider long-term hold strategy',
    'Monitor interest rate environment',
  ],
}

export default function ValuationPage() {
  const params = useParams()
  const [property, setProperty] = useState<Property | null>(null)
  const [valuation, setValuation] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generating, setGenerating] = useState(false)

  // Fetch property and valuation data from API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)
        
        // Fetch property data
        const propertyResponse = await fetch(`/api/properties/${params.id}`)
        
        if (!propertyResponse.ok) {
          if (propertyResponse.status === 404) {
            setError('Property not found')
          } else {
            setError('Failed to fetch property')
          }
          return
        }
        
        const propertyData = await propertyResponse.json()
        setProperty(propertyData)
        
        // Fetch valuation data
        const valuationResponse = await fetch(`/api/valuation/${params.id}`)
        
        if (valuationResponse.status === 202) {
          // Valuation is being generated
          setGenerating(true)
          // Poll for valuation every 5 seconds
          const pollInterval = setInterval(async () => {
            const pollResponse = await fetch(`/api/valuation/${params.id}`)
            if (pollResponse.ok) {
              const valuationData = await pollResponse.json()
              if (valuationData.success && valuationData.data) {
                setValuation(valuationData.data)
                setGenerating(false)
                clearInterval(pollInterval)
              }
            }
          }, 5000)
          
          // Stop polling after 2 minutes
          setTimeout(() => clearInterval(pollInterval), 120000)
        } else if (valuationResponse.ok) {
          const valuationData = await valuationResponse.json()
          if (valuationData.success && valuationData.data) {
            setValuation(valuationData.data)
          }
        }
        
      } catch (err) {
        console.error('Error fetching data:', err)
        setError('Failed to fetch data')
      } finally {
        setLoading(false)
      }
    }

    if (params.id) {
      fetchData()
    }
  }, [params.id])

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-4">Loading Valuation...</h1>
          <p className="text-muted-foreground">Please wait while we fetch the property details.</p>
        </div>
      </div>
    )
  }

  // Generating state
  if (generating) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <div className="container mx-auto px-4 py-20 text-center">
          <Brain className="h-12 w-12 text-primary mx-auto mb-4 animate-pulse" />
          <h1 className="text-2xl font-bold mb-4">Generating AI Valuation...</h1>
          <p className="text-muted-foreground mb-4">
            Our AI model is analyzing the property. This may take 1-2 minutes.
          </p>
          <div className="max-w-md mx-auto">
            <div className="w-full bg-muted rounded-full h-2">
              <div className="bg-primary h-2 rounded-full animate-pulse" style={{ width: '60%' }} />
            </div>
          </div>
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
              ? "The property valuation you're looking for doesn't exist."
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

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600'
    if (score >= 60) return 'text-yellow-600'
    return 'text-red-600'
  }

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low': return 'text-green-600 bg-green-100'
      case 'Medium': return 'text-yellow-600 bg-yellow-100'
      case 'High': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  // Use real valuation data if available, otherwise use mock data
  const valuationData = valuation ? {
    aiScore: valuation.aiScore,
    confidence: valuation.confidence,
    estimatedValue: valuation.estimatedValue,
    valueRange: valuation.valueRange,
    factors: valuation.factors,
    marketComparisons: valuation.marketComparisons,
    priceHistory: valuation.priceHistory,
    riskFactors: valuation.riskFactors,
    opportunities: valuation.opportunities,
    recommendations: valuation.recommendations
  } : {
    // Fallback mock data if valuation is not available
    aiScore: 75,
    confidence: 60,
    estimatedValue: property?.totalValue || 0,
    valueRange: {
      low: (property?.totalValue || 0) * 0.9,
      high: (property?.totalValue || 0) * 1.1,
    },
    factors: [
      { name: 'Location Score', score: 80, weight: 30, impact: 'Positive' },
      { name: 'Market Trends', score: 75, weight: 25, impact: 'Positive' },
      { name: 'Property Condition', score: 70, weight: 20, impact: 'Neutral' },
      { name: 'Rental Yield Potential', score: 80, weight: 15, impact: 'Positive' },
      { name: 'Economic Indicators', score: 70, weight: 10, impact: 'Neutral' },
    ],
    marketComparisons: [
      { type: 'Similar Properties', avgPrice: (property?.totalValue || 0) * 0.98, count: 15 },
      { type: 'Neighborhood Average', avgPrice: (property?.totalValue || 0) * 0.92, count: 120 },
      { type: 'City Average', avgPrice: (property?.totalValue || 0) * 0.75, count: 2500 },
    ],
    priceHistory: [
      { month: 'Jan 2023', price: (property?.totalValue || 0) * 0.85 },
      { month: 'Apr 2023', price: (property?.totalValue || 0) * 0.88 },
      { month: 'Jul 2023', price: (property?.totalValue || 0) * 0.92 },
      { month: 'Oct 2023', price: (property?.totalValue || 0) * 0.96 },
      { month: 'Jan 2024', price: (property?.totalValue || 0) * 0.98 },
      { month: 'Mar 2024', price: property?.totalValue || 0 },
    ],
    riskFactors: [
      { risk: 'Market Volatility', level: 'Medium', description: 'Standard market risk factors apply' },
      { risk: 'Interest Rate Changes', level: 'Medium', description: 'Potential impact from interest rate fluctuations' },
      { risk: 'Regulatory Changes', level: 'Low', description: 'Minimal regulatory risk in current market' },
    ],
    opportunities: [
      'Property in growing area',
      'Potential for value appreciation',
      'Rental demand present',
      'Investment opportunity available',
    ],
    recommendations: [
      `Property offers ${property?.expectedYield || 8}% expected yield`,
      'Consider market conditions before investing',
      'Diversification recommended',
      'Monitor for better entry points',
    ],
  }

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6">
          <Link href={`/properties/${property.id}`} className="flex items-center text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4 mr-1" />
            Back to Property
          </Link>
        </div>

        {/* Header */}
        <div className="flex justify-between items-start mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-4">AI Valuation Report</h1>
            <div className="flex items-center text-muted-foreground mb-2">
              <MapPin className="h-4 w-4 mr-1" />
              {property.location}
            </div>
            <h2 className="text-xl font-semibold">{property.title}</h2>
          </div>
          
          <div className="flex gap-2">
            <Button variant="outline">
              <Share2 className="h-4 w-4 mr-2" />
              Share
            </Button>
            <Button variant="outline">
              <Download className="h-4 w-4 mr-2" />
              Download PDF
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* AI Score Overview */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Brain className="h-5 w-5 mr-2 text-primary" />
                    AI Valuation Score
                  </CardTitle>
                  <CardDescription>
                    Our AI model analyzed 50+ factors to generate this comprehensive valuation
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-primary mb-2">{valuationData.aiScore}</div>
                      <div className="text-sm text-muted-foreground">AI Score</div>
                      <div className="flex items-center justify-center mt-2">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} className={`h-4 w-4 ${i < 4 ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'}`} />
                        ))}
                      </div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-4xl font-bold text-green-600 mb-2">{valuationData.confidence}%</div>
                      <div className="text-sm text-muted-foreground">Confidence Level</div>
                      <div className="text-xs text-green-600 mt-1">High Confidence</div>
                    </div>
                    
                    <div className="text-center">
                      <div className="text-2xl font-bold mb-2">{formatCurrency(valuationData.estimatedValue)}</div>
                      <div className="text-sm text-muted-foreground">Estimated Value</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        Range: {formatCurrency(valuationData.valueRange.low)} - {formatCurrency(valuationData.valueRange.high)}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Valuation Factors */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Valuation Factors</CardTitle>
                  <CardDescription>Key factors influencing the property valuation</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {valuationData.factors.map((factor, index) => (
                      <div key={factor.name} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium">{factor.name}</span>
                            <span className={`text-sm font-medium ${getScoreColor(factor.score)}`}>
                              {factor.score}/100
                            </span>
                          </div>
                          <div className="w-full bg-muted rounded-full h-2 mb-2">
                            <div 
                              className="bg-primary h-2 rounded-full transition-all"
                              style={{ width: `${factor.score}%` }}
                            />
                          </div>
                          <div className="flex justify-between text-sm text-muted-foreground">
                            <span>Weight: {factor.weight}%</span>
                            <span className={getScoreColor(factor.score)}>{factor.impact}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Price History Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Price History</CardTitle>
                  <CardDescription>Historical price trends for this property type in the area</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={valuationData.priceHistory}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
                      <Tooltip formatter={(value) => [formatCurrency(value as number), 'Estimated Value']} />
                      <Line 
                        type="monotone" 
                        dataKey="price" 
                        stroke="#3b82f6" 
                        strokeWidth={2}
                        dot={{ fill: '#3b82f6', strokeWidth: 2 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>

            {/* Market Comparisons */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Market Comparisons</CardTitle>
                  <CardDescription>How this property compares to similar properties in the market</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={valuationData.marketComparisons}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="type" />
                      <YAxis tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`} />
                      <Tooltip formatter={(value) => [formatCurrency(value as number), 'Average Price']} />
                      <Bar dataKey="avgPrice" fill="#3b82f6" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Risk Assessment */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Risk Assessment</CardTitle>
                  <CardDescription>Potential risks to consider</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {valuationData.riskFactors.map((risk, index) => (
                      <div key={risk.risk} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-medium text-sm">{risk.risk}</span>
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRiskColor(risk.level)}`}>
                            {risk.level}
                          </span>
                        </div>
                        <p className="text-xs text-muted-foreground">{risk.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Opportunities */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.5 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Growth Opportunities</CardTitle>
                  <CardDescription>Factors that could drive value appreciation</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {valuationData.opportunities.map((opportunity, index) => (
                      <div key={index} className="flex items-start">
                        <CheckCircle className="h-4 w-4 text-green-500 mr-2 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{opportunity}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* AI Recommendations */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.6 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>AI Recommendations</CardTitle>
                  <CardDescription>Investment guidance based on analysis</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {valuationData.recommendations.map((recommendation, index) => (
                      <div key={index} className="flex items-start">
                        <Brain className="h-4 w-4 text-primary mr-2 mt-0.5 flex-shrink-0" />
                        <span className="text-sm">{recommendation}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Investment Action */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, delay: 0.7 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle>Investment Action</CardTitle>
                  <CardDescription>Ready to invest in this property?</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center p-4 bg-green-50 rounded-lg border border-green-200">
                      <TrendingUp className="h-8 w-8 text-green-600 mx-auto mb-2" />
                      <div className="text-sm font-medium text-green-800">Investment Recommended</div>
                      <div className="text-xs text-green-600">Based on AI analysis</div>
                    </div>
                    
                    <div className="space-y-2">
                      <Link href={`/properties/${property.id}`}>
                        <Button className="w-full" variant="gradient">
                          View Property Details
                        </Button>
                      </Link>
                      <Link href="/dashboard">
                        <Button className="w-full" variant="outline">
                          View Portfolio
                        </Button>
                      </Link>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* Disclaimer */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="mt-12"
        >
          <Card className="bg-yellow-50 border-yellow-200">
            <CardContent className="pt-6">
              <div className="flex items-start">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mr-3 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-yellow-800">
                  <strong>Disclaimer:</strong> This AI-powered valuation is for informational purposes only and should not be considered as professional financial advice. Property values can fluctuate based on market conditions, and past performance does not guarantee future results. Please consult with qualified professionals before making investment decisions.
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  )
}
