'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useAccount } from 'wagmi'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Building2, 
  User, 
  Settings, 
  LogOut, 
  Wallet, 
  Heart, 
  BarChart3,
  Menu,
  X,
  CheckCircle
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
})

const signupSchema = loginSchema.extend({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  userRole: z.enum(['buyer', 'seller', 'both']),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
})

type LoginForm = z.infer<typeof loginSchema>
type SignupForm = z.infer<typeof signupSchema>

export default function Header() {
  const { user, isAuthenticated, login, register, logout, connectWallet, isConnecting, walletAddress } = useAuth()
  const { isConnected, address } = useAccount()
  const [isAuthOpen, setIsAuthOpen] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login')
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  })

  const {
    register: registerSignup,
    handleSubmit: handleSignupSubmit,
    formState: { errors: signupErrors },
  } = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
  })

  const onLogin = async (data: LoginForm) => {
    try {
      await login(data.email, data.password)
      setIsAuthOpen(false)
    } catch (error) {
      console.error('Login failed:', error)
    }
  }

  const onSignup = async (data: SignupForm) => {
    try {
      // Check if wallet is connected
      if (!isConnected || !address) {
        alert('Please connect your wallet first to create an account. Wallet connection is required for all users.')
        // Try to connect wallet
        await handleConnectWallet()
        return
      }
      
      await register(data.email, data.password, data.name, data.userRole)
      setIsAuthOpen(false)
    } catch (error) {
      console.error('Signup failed:', error)
    }
  }

  const handleConnectWallet = async () => {
    try {
      await connectWallet()
    } catch (error) {
      console.error('Wallet connection failed:', error)
    }
  }

  const navigation = [
    { name: 'Properties', href: '/properties' },
    // Only show Trade if user is authenticated
    ...(isAuthenticated ? [{ name: 'Trade', href: '/trade' }] : []),
    // Show Profile in main nav if authenticated
    ...(isAuthenticated ? [{ name: 'Profile', href: '/account/profile' }] : []),
    { name: 'About', href: '/about' },
  ]
  
  // Admin navigation (only shown to admins)
  const adminNavigation = user?.isAdmin ? [
    { name: 'Admin', href: '/admin', icon: Settings },
  ] : []

  const userMenuItems = [
    // Show Admin Dashboard for admins, regular Dashboard for regular users
    ...(user?.isAdmin 
      ? [{ name: 'Admin Dashboard', href: '/admin', icon: Settings }]
      : [{ name: 'Dashboard', href: '/dashboard', icon: BarChart3 }]
    ),
    { name: 'Profile', href: '/account/profile', icon: User },
    { name: 'Wishlist', href: '/wishlist', icon: Heart },
    { name: 'Settings', href: '/account/settings', icon: Settings },
  ]

  return (
    <header className="sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <Building2 className="h-8 w-8 text-primary" />
            <span className="text-xl font-bold gradient-text">Land Ledger</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                {item.name}
              </Link>
            ))}
            {user?.isAdmin && (
              <Link
                href="/admin"
                className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
              >
                <Settings className="h-4 w-4" />
                Admin
              </Link>
            )}
          </nav>

          {/* Desktop Auth/User Menu */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated && user ? (
              <>
                {!user.walletAddress && !walletAddress && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleConnectWallet}
                    disabled={isConnecting}
                    className="flex items-center space-x-2"
                  >
                    <Wallet className="h-4 w-4" />
                    <span>{isConnecting ? 'Connecting...' : 'Connect Wallet'}</span>
                  </Button>
                )}
                {walletAddress && (
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Wallet className="h-4 w-4" />
                    <span className="hidden lg:inline font-mono">
                      {walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}
                    </span>
                  </div>
                )}
                
                <div className="relative group">
                  <Button variant="ghost" className="flex items-center space-x-2">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="h-6 w-6 rounded-full"
                      />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                    <span className="hidden lg:inline">{user.name}</span>
                  </Button>
                  
                  {/* Dropdown Menu */}
                  <div className="absolute right-0 mt-2 w-56 bg-background border rounded-md shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                    <div className="py-1">
                      <div className="px-4 py-2 text-xs text-muted-foreground border-b">
                        <div className="font-medium text-foreground">{user.name}</div>
                        <div className="mt-1 capitalize">Role: {user.userRole}</div>
                        {user.walletAddress && (
                          <div className="mt-1 text-xs font-mono truncate">
                            {user.walletAddress.slice(0, 6)}...{user.walletAddress.slice(-4)}
                          </div>
                        )}
                      </div>
                      {userMenuItems.map((item) => (
                        <Link
                          key={item.name}
                          href={item.href}
                          className="flex items-center px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent"
                        >
                          <item.icon className="h-4 w-4 mr-3" />
                          {item.name}
                        </Link>
                      ))}
                      <hr className="my-1" />
                      <button
                        onClick={logout}
                        className="flex items-center w-full px-4 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-accent"
                      >
                        <LogOut className="h-4 w-4 mr-3" />
                        Sign Out
                      </button>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <Dialog open={isAuthOpen} onOpenChange={setIsAuthOpen}>
                <DialogTrigger asChild>
                  <Button variant="gradient">Sign In</Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-md">
                  <div className="space-y-6">
                    <div className="text-center">
                      <h2 className="text-2xl font-bold">
                        {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                      </h2>
                      <p className="text-muted-foreground mt-2">
                        {authMode === 'login' 
                          ? 'Sign in to your Land Ledger account' 
                          : 'Join the future of real estate investment'
                        }
                      </p>
                    </div>

                    {authMode === 'login' ? (
                      <form onSubmit={handleLoginSubmit(onLogin)} className="space-y-4">
                        <div>
                          <Input
                            {...registerLogin('email')}
                            type="email"
                            placeholder="Email address"
                            className={loginErrors.email ? 'border-red-500' : ''}
                          />
                          {loginErrors.email && (
                            <p className="text-red-500 text-sm mt-1">{loginErrors.email.message}</p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...registerLogin('password')}
                            type="password"
                            placeholder="Password"
                            className={loginErrors.password ? 'border-red-500' : ''}
                          />
                          {loginErrors.password && (
                            <p className="text-red-500 text-sm mt-1">{loginErrors.password.message}</p>
                          )}
                        </div>
                        <Button type="submit" className="w-full" variant="gradient">
                          Sign In
                        </Button>
                      </form>
                    ) : (
                      <form onSubmit={handleSignupSubmit(onSignup)} className="space-y-4">
                        <div>
                          <Input
                            {...registerSignup('name')}
                            type="text"
                            placeholder="Full name"
                            className={signupErrors.name ? 'border-red-500' : ''}
                          />
                          {signupErrors.name && (
                            <p className="text-red-500 text-sm mt-1">{signupErrors.name.message}</p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...registerSignup('email')}
                            type="email"
                            placeholder="Email address"
                            className={signupErrors.email ? 'border-red-500' : ''}
                          />
                          {signupErrors.email && (
                            <p className="text-red-500 text-sm mt-1">{signupErrors.email.message}</p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...registerSignup('password')}
                            type="password"
                            placeholder="Password"
                            className={signupErrors.password ? 'border-red-500' : ''}
                          />
                          {signupErrors.password && (
                            <p className="text-red-500 text-sm mt-1">{signupErrors.password.message}</p>
                          )}
                        </div>
                        <div>
                          <Input
                            {...registerSignup('confirmPassword')}
                            type="password"
                            placeholder="Confirm password"
                            className={signupErrors.confirmPassword ? 'border-red-500' : ''}
                          />
                          {signupErrors.confirmPassword && (
                            <p className="text-red-500 text-sm mt-1">{signupErrors.confirmPassword.message}</p>
                          )}
                        </div>
                        <div>
                          <label className="text-sm font-medium mb-2 block">Account Type</label>
                          <select
                            {...registerSignup('userRole')}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            defaultValue="buyer"
                          >
                            <option value="buyer">Buyer</option>
                            <option value="seller">Seller</option>
                            <option value="both">Both (Buyer & Seller)</option>
                          </select>
                          {signupErrors.userRole && (
                            <p className="text-red-500 text-sm mt-1">{signupErrors.userRole.message}</p>
                          )}
                        </div>
                        
                        {/* Wallet Connection Notice */}
                        {!isConnected && (
                          <div className="p-3 bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg">
                            <div className="flex items-start gap-2">
                              <Wallet className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                                  Wallet Connection Required
                                </p>
                                <p className="text-xs text-blue-700 dark:text-blue-300 mt-1">
                                  Please connect your wallet to create an account. This is required for all users.
                                </p>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="mt-2"
                                  onClick={handleConnectWallet}
                                >
                                  <Wallet className="h-4 w-4 mr-2" />
                                  Connect Wallet
                                </Button>
                              </div>
                            </div>
                          </div>
                        )}

                        {isConnected && address && (
                          <div className="p-3 bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg">
                            <div className="flex items-center gap-2">
                              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
                              <div className="flex-1">
                                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                                  Wallet Connected
                                </p>
                                <p className="text-xs text-green-700 dark:text-green-300 font-mono">
                                  {address.slice(0, 6)}...{address.slice(-4)}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        <Button 
                          type="submit" 
                          className="w-full" 
                          variant="gradient"
                          disabled={!isConnected || !address}
                        >
                          {!isConnected ? 'Connect Wallet First' : 'Create Account'}
                        </Button>
                        <p className="text-xs text-center text-muted-foreground">
                          After registration, you'll be prompted to complete KYC verification to enable transactions.
                        </p>
                      </form>
                    )}

                    <div className="text-center">
                      <button
                        onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                        className="text-sm text-muted-foreground hover:text-foreground"
                      >
                        {authMode === 'login' 
                          ? "Don't have an account? Sign up" 
                          : 'Already have an account? Sign in'
                        }
                      </button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile Menu */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="md:hidden border-t"
            >
              <div className="py-4 space-y-4">
                {navigation.map((item) => (
                  <Link
                    key={item.name}
                    href={item.href}
                    className="block text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    {item.name}
                  </Link>
                ))}
                {user?.isAdmin && (
                  <Link
                    href="/admin"
                    className="block text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    <Settings className="h-4 w-4" />
                    Admin
                  </Link>
                )}
                
                {isAuthenticated && user ? (
                  <div className="space-y-2 pt-4 border-t">
                    {userMenuItems.map((item) => (
                      <Link
                        key={item.name}
                        href={item.href}
                        className="flex items-center text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        <item.icon className="h-4 w-4 mr-3" />
                        {item.name}
                      </Link>
                    ))}
                    <button
                      onClick={() => {
                        logout()
                        setIsMobileMenuOpen(false)
                      }}
                      className="flex items-center text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <LogOut className="h-4 w-4 mr-3" />
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <div className="pt-4 border-t">
                    <Button
                      variant="gradient"
                      className="w-full"
                      onClick={() => {
                        setIsAuthOpen(true)
                        setIsMobileMenuOpen(false)
                      }}
                    >
                      Sign In
                    </Button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
