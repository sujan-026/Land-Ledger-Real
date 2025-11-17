import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import { simulatePurchaseTransaction, checkKYCStatus } from '@/lib/blockchain-simulator'
import { requireKYC } from '@/lib/auth-middleware'

export const POST = requireKYC(async (request: NextRequest, user) => {
  try {
    const body = await request.json()
    const { propertyId, tokens, price, walletAddress } = body

    // Use authenticated user's ID (security: prevent user ID spoofing)
    const userId = user.id

    // Validate required fields
    if (!propertyId || !tokens || !price) {
      return NextResponse.json(
        { error: 'propertyId, tokens, and price are required' },
        { status: 400 }
      )
    }

    // Validate tokens and price
    if (tokens <= 0 || price <= 0) {
      return NextResponse.json(
        { error: 'Tokens and price must be greater than 0' },
        { status: 400 }
      )
    }

    // If wallet address provided, verify KYC on simulated blockchain
    if (walletAddress) {
      const isKYCVerified = await checkKYCStatus(walletAddress)
      if (!isKYCVerified) {
        return NextResponse.json(
          { error: 'Wallet address not KYC verified on blockchain. Please complete KYC verification.' },
          { status: 403 }
        )
      }
    }

    // Check property availability
    const propertyResult = await query(
      'SELECT available_tokens, token_price FROM properties WHERE id = $1',
      [propertyId]
    )

    if (propertyResult.rows.length === 0) {
      return NextResponse.json(
        { error: 'Property not found' },
        { status: 404 }
      )
    }

    const property = propertyResult.rows[0]
    if (Number(property.available_tokens) < tokens) {
      return NextResponse.json(
        { error: 'Insufficient tokens available for purchase' },
        { status: 400 }
      )
    }

    // Simulate blockchain purchase transaction
    const result = await simulatePurchaseTransaction(
      userId,
      propertyId,
      tokens,
      price,
      walletAddress
    )

    return NextResponse.json({
      success: true,
      transaction: {
        id: result.transaction.id,
        userId: userId,
        propertyId: propertyId,
        type: 'buy',
        tokens: tokens,
        price: price,
        status: 'completed',
        txHash: result.transaction.txHash,
        blockNumber: result.transaction.blockNumber,
        gasUsed: result.transaction.gasUsed,
        gasFee: result.transaction.gasFee,
        confirmations: result.transaction.confirmations,
        createdAt: result.transaction.timestamp,
        verified: true,
        message: 'Transaction confirmed on blockchain'
      }
    }, { status: 201 })

  } catch (error) {
    console.error('Error processing purchase:', error)
    return NextResponse.json(
      { 
        error: 'Failed to process purchase',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
})

