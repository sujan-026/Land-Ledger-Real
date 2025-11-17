'use client'

import React from 'react'
import { useAccount, useDisconnect, useBalance, useChainId, useSwitchChain } from 'wagmi'
import { Button } from '@/components/ui/button'
import { Wallet, LogOut, CheckCircle, AlertCircle } from 'lucide-react'
import { web3Modal } from '@/lib/wallet'
import { formatAddress, formatBalance } from '@/lib/wallet'

export function WalletConnect() {
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { data: balance } = useBalance({ address })
  const chainId = useChainId()
  const { switchChain } = useSwitchChain()

  const handleConnect = () => {
    web3Modal.open()
  }

  const handleDisconnect = () => {
    disconnect()
  }

  if (!isConnected || !address) {
    return (
      <Button
        onClick={handleConnect}
        variant="outline"
        className="flex items-center space-x-2"
      >
        <Wallet className="h-4 w-4" />
        <span>Connect Wallet</span>
      </Button>
    )
  }

  return (
    <div className="flex items-center space-x-4">
      <div className="flex items-center space-x-2 text-sm">
        <CheckCircle className="h-4 w-4 text-green-500" />
        <span className="font-mono">{formatAddress(address)}</span>
      </div>
      
      {balance && (
        <div className="text-sm text-muted-foreground">
          {formatBalance(balance.value, balance.decimals)} {balance.symbol}
        </div>
      )}

      <div className="text-xs text-muted-foreground">
        Chain ID: {chainId}
      </div>

      <Button
        onClick={handleDisconnect}
        variant="ghost"
        size="sm"
        className="flex items-center space-x-2"
      >
        <LogOut className="h-4 w-4" />
        <span>Disconnect</span>
      </Button>
    </div>
  )
}

