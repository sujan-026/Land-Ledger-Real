import { createConfig, http } from 'wagmi'
import { sepolia, polygonAmoy } from 'wagmi/chains'
import { createWeb3Modal } from '@web3modal/wagmi/react'
import { walletConnect, injected } from 'wagmi/connectors'

// Get project ID from environment variables
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || ''

// Metadata for Web3Modal
const metadata = {
  name: 'LandLedger',
  description: 'Real Estate Tokenization Platform',
  url: typeof window !== 'undefined' ? window.location.origin : '',
  icons: ['https://avatars.githubusercontent.com/u/37784886']
}

// Configure chains
const chains = [sepolia, polygonAmoy] as const

// Create wagmi config
export const wagmiConfig = createConfig({
  chains,
  connectors: [
    walletConnect({ projectId, metadata, showQrModal: true }),
    injected({ shimDisconnect: true })
  ],
  transports: {
    [sepolia.id]: http(),
    [polygonAmoy.id]: http()
  },
  ssr: true
})

// Create Web3Modal instance with singleton pattern to prevent multiple initializations
// Use globalThis to persist across Fast Refresh in development
declare global {
  var __web3Modal: ReturnType<typeof createWeb3Modal> | undefined
}

function getWeb3ModalInstance() {
  // Check if already initialized (prevents multiple initializations during Fast Refresh)
  if (typeof window !== 'undefined' && globalThis.__web3Modal) {
    return globalThis.__web3Modal
  }
  
  const instance = createWeb3Modal({
    wagmiConfig,
    projectId,
    enableAnalytics: false,
    enableOnramp: false
  })
  
  if (typeof window !== 'undefined') {
    globalThis.__web3Modal = instance
  }
  
  return instance
}

// Export Web3Modal instance
export const web3Modal = getWeb3ModalInstance()

// Export chain IDs for easy access
export const CHAIN_IDS = {
  SEPOLIA: sepolia.id,
  POLYGON_AMOY: polygonAmoy.id
} as const

// Helper function to get current chain ID from environment
export const getDefaultChainId = (): number => {
  const envChainId = process.env.NEXT_PUBLIC_CHAIN_ID
  if (envChainId) {
    return parseInt(envChainId, 10)
  }
  return sepolia.id // Default to Sepolia
}

// Helper function to format address
export const formatAddress = (address: string): string => {
  if (!address) return ''
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

// Helper function to format balance
export const formatBalance = (balance: bigint, decimals: number = 18): string => {
  const divisor = BigInt(10 ** decimals)
  const whole = balance / divisor
  const fraction = balance % divisor
  const fractionStr = fraction.toString().padStart(decimals, '0')
  const trimmedFraction = fractionStr.replace(/0+$/, '')
  return trimmedFraction ? `${whole}.${trimmedFraction}` : whole.toString()
}

