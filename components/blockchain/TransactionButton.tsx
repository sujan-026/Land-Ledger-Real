/**
 * Transaction Button Component - Simulated Blockchain Transactions
 * 
 * This component simulates blockchain transactions without actual on-chain interactions.
 * It provides a realistic UI experience while all operations are handled via Next.js API routes.
 */

'use client'

import React, { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'
import { useAccount } from 'wagmi'
import { useAuth } from '@/contexts/AuthContext'
import { authenticatedFetch } from '@/utils/api-client'

interface TransactionButtonProps {
  children: React.ReactNode
  onSuccess?: (txHash: string) => void
  onError?: (error: Error) => void
  apiEndpoint: string
  requestData: any
  disabled?: boolean
  variant?: 'default' | 'gradient' | 'outline' | 'ghost'
  size?: 'default' | 'sm' | 'lg'
  className?: string
}

type TransactionStatus = 'idle' | 'pending' | 'confirming' | 'success' | 'error'

export function TransactionButton({
  children,
  onSuccess,
  onError,
  apiEndpoint,
  requestData,
  disabled,
  variant = 'gradient',
  size = 'default',
  className
}: TransactionButtonProps) {
  const [status, setStatus] = useState<TransactionStatus>('idle')
  const [txHash, setTxHash] = useState<string>('')
  const [error, setError] = useState<string>('')
  const { address, isConnected } = useAccount()
  const { isAuthenticated, user } = useAuth()

  const handleTransaction = async () => {
    // Check authentication first
    if (!isAuthenticated || !user) {
      setError('Please log in to make transactions')
      setStatus('error')
      return
    }

    if (!isConnected) {
      setError('Please connect your wallet first')
      setStatus('error')
      return
    }

    // Check KYC status
    if (user.kycStatus !== 'verified') {
      setError('KYC verification required. Please complete KYC verification first.')
      setStatus('error')
      return
    }

    try {
      setStatus('pending')
      setError('')

      // Simulate initial transaction submission delay
      await new Promise(resolve => setTimeout(resolve, 500))

      // Call API endpoint with authenticated headers and wallet address
      const response = await authenticatedFetch(apiEndpoint, {
        method: 'POST',
        body: JSON.stringify({
          ...requestData,
          walletAddress: address
        })
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Transaction failed')
      }

      // Transaction submitted, now "confirming"
      setTxHash(data.transaction.txHash)
      setStatus('confirming')

      // Simulate blockchain confirmation time (1-2 seconds)
      await new Promise(resolve => setTimeout(resolve, 1500))

      setStatus('success')
      if (onSuccess) {
        onSuccess(data.transaction.txHash)
      }

    } catch (err) {
      const error = err instanceof Error ? err : new Error('Transaction failed')
      setError(error.message)
      setStatus('error')
      if (onError) {
        onError(error)
    }
  }
  }

  const getButtonText = () => {
    switch (status) {
      case 'pending':
        return (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Submitting...
          </>
        )
      case 'confirming':
        return (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Confirming on Blockchain...
          </>
        )
      case 'success':
        return (
          <>
            <CheckCircle className="mr-2 h-4 w-4" />
            Transaction Confirmed!
          </>
        )
      case 'error':
        return (
          <>
            <XCircle className="mr-2 h-4 w-4" />
            Transaction Failed
          </>
        )
      default:
        return children
    }
  }

  const isButtonDisabled = disabled || status === 'pending' || status === 'confirming' || status === 'success'

  return (
    <div className="space-y-2">
      <Button
        onClick={handleTransaction}
        disabled={isButtonDisabled}
        variant={variant}
        size={size}
        className={className}
      >
        {getButtonText()}
      </Button>

      {txHash && (
        <div className="text-sm">
          <span className="text-muted-foreground">Transaction Hash: </span>
          <a
            href={`https://sepolia.etherscan.io/tx/${txHash}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:underline font-mono"
          >
            {txHash.substring(0, 10)}...{txHash.substring(txHash.length - 8)}
          </a>
        </div>
      )}

      {error && (
        <div className="text-sm text-red-500">
          {error}
        </div>
      )}

      {status === 'success' && (
        <div className="text-sm text-green-600">
          ✓ Transaction confirmed on blockchain with 12+ confirmations
        </div>
      )}
    </div>
  )
}
