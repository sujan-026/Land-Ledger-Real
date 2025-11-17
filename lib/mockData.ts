import { Property, User, Investment, Transaction, Suggestion, TradeOrder } from '@/types'

export const mockProperties: Property[] = [
  {
    id: '1',
    title: 'Luxury Downtown Apartment Complex',
    description: 'Premium residential complex in the heart of downtown with modern amenities and excellent rental yield potential.',
    location: 'Manhattan, New York',
    images: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=800&h=600&fit=crop',
    ],
    totalValue: 2500000,
    tokenPrice: 500,
    totalTokens: 5000,
    availableTokens: 3200,
    expectedYield: 8.5,
    propertyType: 'residential',
    status: 'active',
    features: ['24/7 Security', 'Gym', 'Pool', 'Concierge', 'Parking'],
    documents: [
      { id: '1', name: 'Property Deed', type: 'legal', url: '/docs/deed.pdf', uploadedAt: new Date() },
      { id: '2', name: 'Inspection Report', type: 'technical', url: '/docs/inspection.pdf', uploadedAt: new Date() },
    ],
    createdAt: new Date('2024-01-01'),
  },
  {
    id: '2',
    title: 'Commercial Office Building',
    description: 'Modern office building with high-quality tenants and stable cash flow in prime business district.',
    location: 'Financial District, San Francisco',
    images: [
      'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1497366216548-37526070297c?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=800&h=600&fit=crop',
    ],
    totalValue: 5000000,
    tokenPrice: 1000,
    totalTokens: 5000,
    availableTokens: 2800,
    expectedYield: 7.2,
    propertyType: 'commercial',
    status: 'active',
    features: ['Prime Location', 'High-Grade Tenants', 'Modern Infrastructure', 'Parking Garage'],
    documents: [
      { id: '3', name: 'Lease Agreements', type: 'legal', url: '/docs/leases.pdf', uploadedAt: new Date() },
      { id: '4', name: 'Financial Statements', type: 'financial', url: '/docs/financials.pdf', uploadedAt: new Date() },
    ],
    createdAt: new Date('2024-01-15'),
  },
  {
    id: '3',
    title: 'Industrial Warehouse Complex',
    description: 'Large-scale logistics facility with long-term lease agreements and strategic location near major transportation hubs.',
    location: 'Logistics Hub, Chicago',
    images: [
      'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1565610222536-ef125c59da2e?w=800&h=600&fit=crop',
    ],
    totalValue: 8000000,
    tokenPrice: 800,
    totalTokens: 10000,
    availableTokens: 7500,
    expectedYield: 9.1,
    propertyType: 'industrial',
    status: 'active',
    features: ['Strategic Location', 'Long-term Leases', 'Modern Facilities', 'Rail Access'],
    documents: [
      { id: '5', name: 'Environmental Report', type: 'environmental', url: '/docs/environmental.pdf', uploadedAt: new Date() },
    ],
    createdAt: new Date('2024-02-01'),
  },
  {
    id: '4',
    title: 'Beachfront Resort Property',
    description: 'Exclusive beachfront resort with luxury amenities and strong vacation rental potential.',
    location: 'Miami Beach, Florida',
    images: [
      'https://images.unsplash.com/photo-1571003123894-1f0594d2b5d9?w=800&h=600&fit=crop',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=800&h=600&fit=crop',
    ],
    totalValue: 12000000,
    tokenPrice: 1200,
    totalTokens: 10000,
    availableTokens: 8900,
    expectedYield: 6.8,
    propertyType: 'commercial',
    status: 'active',
    features: ['Beachfront Location', 'Luxury Amenities', 'Restaurant', 'Spa', 'Marina'],
    documents: [
      { id: '6', name: 'Tourism License', type: 'legal', url: '/docs/tourism.pdf', uploadedAt: new Date() },
    ],
    createdAt: new Date('2024-02-15'),
  },
  {
    id: '5',
    title: 'Tech Campus Development',
    description: 'State-of-the-art technology campus designed for modern businesses with sustainable features.',
    location: 'Austin, Texas',
    images: [
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=800&h=600&fit=crop',
    ],
    totalValue: 15000000,
    tokenPrice: 750,
    totalTokens: 20000,
    availableTokens: 20000,
    expectedYield: 8.9,
    propertyType: 'commercial',
    status: 'coming_soon',
    features: ['LEED Certified', 'Fiber Connectivity', 'Flexible Spaces', 'Green Building'],
    documents: [],
    createdAt: new Date('2024-03-01'),
  },
]

export const mockUsers: User[] = [
  {
    id: '1',
    email: 'john.doe@example.com',
    name: 'John Doe',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face',
    walletAddress: '0x1234567890123456789012345678901234567890',
    kycStatus: 'verified',
    isAdmin: false,
    createdAt: new Date('2024-01-01'),
  },
  {
    id: '2',
    email: 'admin@landledger.com',
    name: 'Admin User',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face',
    walletAddress: '0x9876543210987654321098765432109876543210',
    kycStatus: 'verified',
    isAdmin: true,
    createdAt: new Date('2023-12-01'),
  },
]

export const mockSuggestions: Suggestion[] = [
  {
    id: '1',
    userId: '1',
    propertyId: '3',
    reason: 'Based on your investment in commercial properties and interest in high-yield opportunities, this industrial warehouse complex offers excellent diversification with a 9.1% expected yield.',
    confidence: 92,
    createdAt: new Date('2024-02-20'),
  },
  {
    id: '2',
    userId: '1',
    propertyId: '4',
    reason: 'Your portfolio shows strong performance in premium markets. This beachfront resort property offers exposure to the luxury hospitality sector with stable long-term growth potential.',
    confidence: 85,
    createdAt: new Date('2024-02-18'),
  },
  {
    id: '3',
    userId: '1',
    propertyId: '5',
    reason: 'Given the tech sector growth in Austin and your preference for modern commercial properties, this tech campus development aligns perfectly with emerging market trends.',
    confidence: 78,
    createdAt: new Date('2024-02-15'),
  },
]

export const mockTradeOrders: TradeOrder[] = [
  {
    id: '1',
    userId: '1',
    propertyId: '1',
    type: 'sell',
    tokens: 50,
    pricePerToken: 520,
    totalValue: 26000,
    status: 'open',
    createdAt: new Date('2024-02-25'),
  },
  {
    id: '2',
    userId: '2',
    propertyId: '1',
    type: 'buy',
    tokens: 100,
    pricePerToken: 510,
    totalValue: 51000,
    status: 'open',
    createdAt: new Date('2024-02-24'),
  },
  {
    id: '3',
    userId: '1',
    propertyId: '2',
    type: 'buy',
    tokens: 25,
    pricePerToken: 1050,
    totalValue: 26250,
    status: 'filled',
    createdAt: new Date('2024-02-20'),
  },
]

export const propertyCategories = [
  { id: 'all', name: 'All Properties', count: mockProperties.length },
  { id: 'residential', name: 'Residential', count: mockProperties.filter(p => p.propertyType === 'residential').length },
  { id: 'commercial', name: 'Commercial', count: mockProperties.filter(p => p.propertyType === 'commercial').length },
  { id: 'industrial', name: 'Industrial', count: mockProperties.filter(p => p.propertyType === 'industrial').length },
]

export const yieldRanges = [
  { id: 'all', name: 'All Yields', min: 0, max: 100 },
  { id: 'low', name: '0-5%', min: 0, max: 5 },
  { id: 'medium', name: '5-8%', min: 5, max: 8 },
  { id: 'high', name: '8%+', min: 8, max: 100 },
]

export const priceRanges = [
  { id: 'all', name: 'All Prices', min: 0, max: Infinity },
  { id: 'low', name: '$0 - $1M', min: 0, max: 1000000 },
  { id: 'medium', name: '$1M - $5M', min: 1000000, max: 5000000 },
  { id: 'high', name: '$5M+', min: 5000000, max: Infinity },
]
