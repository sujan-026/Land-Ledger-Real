import { NextRequest, NextResponse } from 'next/server'
import { getTransactionByHash, getExplorerUrl } from '@/lib/blockchain-simulator'

export async function GET(
  request: NextRequest,
  { params }: { params: { txHash: string } }
) {
  try {
    const txHash = params.txHash

    if (!txHash || !txHash.startsWith('0x')) {
      return NextResponse.json(
        { error: 'Invalid transaction hash' },
        { status: 400 }
      )
    }

    // Get transaction from database (simulated as blockchain lookup)
    const transaction = await getTransactionByHash(txHash)

    if (!transaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      transaction: {
        hash: transaction.hash,
        from: transaction.from,
        to: transaction.to,
        value: transaction.value,
        blockNumber: transaction.blockNumber,
        status: transaction.status,
        gasUsed: transaction.gasUsed,
        gasFee: transaction.gasFee,
        confirmations: transaction.confirmations,
        timestamp: transaction.timestamp,
        explorerUrl: getExplorerUrl(txHash)
      }
    })

  } catch (error) {
    console.error('Error fetching transaction:', error)
    return NextResponse.json(
      { 
        error: 'Failed to fetch transaction',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}
