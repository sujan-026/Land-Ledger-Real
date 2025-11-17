import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { WalletProvider } from '@/providers/WalletProvider'
import { AuthProvider } from '@/contexts/AuthContext'
import { PortfolioProvider } from '@/contexts/PortfolioContext'
import { WishlistProvider } from '@/contexts/WishlistContext'
const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Land Ledger - Real Estate Tokenization Platform',
  description: 'Invest in tokenized real estate properties with blockchain technology. Diversify your portfolio with fractional property ownership.',
  keywords: 'real estate, tokenization, blockchain, investment, property, fractional ownership',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <WalletProvider>
          <AuthProvider>
            <PortfolioProvider>
              <WishlistProvider>
                {children}
              </WishlistProvider>
            </PortfolioProvider>
          </AuthProvider>
        </WalletProvider>
      </body>
    </html>
  )
}
