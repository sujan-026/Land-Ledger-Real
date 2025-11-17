# Land Ledger - Project Summary

## 📋 Project Overview

**Land Ledger** is a comprehensive real estate tokenization platform that enables fractional ownership of properties through blockchain technology. The platform allows users to invest in real estate properties by purchasing tokens, track their portfolio, trade tokens on a secondary market, and manage their investments through a modern web interface.

---

## 🎯 Core Features

### 1. **Real Estate Tokenization**
- Fractional ownership of properties through ERC-20 tokens
- Each property is represented as a tokenized asset
- Users can purchase tokens representing shares in properties
- Transparent token pricing and availability tracking

### 2. **Web3 Integration**
- Wallet connection support (MetaMask, WalletConnect, Coinbase via Web3Modal)
- Blockchain transaction execution
- Smart contract integration for property tokenization
- Transaction history tracking with blockchain verification

### 3. **User Authentication & Authorization**
- Email/password authentication
- Wallet-based authentication
- Role-based access control (Buyer, Seller, Both, Admin)
- Session management

### 4. **KYC (Know Your Customer) System**
- Document upload and verification
- Support for multiple document types (Passport, Driver's License, National ID, Proof of Address)
- KYC status tracking (pending, verified, rejected)
- Required for buying/selling properties on the blockchain

### 5. **Property Management**
- Property listings with detailed information
- Property search and filtering
- Property detail pages with investment options
- Property status tracking (active, sold_out, coming_soon)
- Multiple property types (residential, commercial, industrial)

### 6. **Investment & Portfolio Management**
- Real-time portfolio tracking
- Investment performance analytics
- Portfolio composition charts
- Transaction history
- Returns calculation and visualization

### 7. **Secondary Trading Market**
- Buy/sell orders for property tokens
- Order book management
- Trade execution
- Market data visualization
- Order status tracking (open, filled, cancelled)

### 8. **Wishlist System**
- Save properties for later investment
- Track favorite properties
- Quick access to saved properties

### 9. **AI-Powered Features**
- Property valuation reports
- Smart property recommendations
- Investment suggestions based on user behavior

### 10. **User Dashboard**
- Portfolio overview with key metrics
- Performance charts and analytics
- Recent transactions
- Property holdings summary

---

## 🛠️ Tech Stack

### Frontend Framework
- **Next.js 14** (App Router) - React framework with server-side rendering
- **TypeScript** - Type-safe development
- **React 18.3** - UI library
- **Tailwind CSS** - Utility-first CSS framework

### UI Components & Libraries
- **shadcn/ui** - Pre-built component library
- **Radix UI** - Headless UI components (Dialog, Select, Dropdown, Toast, Tabs, etc.)
- **Framer Motion** - Animation library
- **Lucide React** - Icon library
- **Recharts** - Chart library for data visualization

### State Management
- **React Context API** - Global state management
  - AuthContext - User authentication state
  - PortfolioContext - Investment portfolio state
  - WishlistContext - Wishlist state

### Form Handling & Validation
- **React Hook Form** - Form management
- **Zod** - Schema validation
- **@hookform/resolvers** - Form validation integration

### Blockchain Integration
- **Ethers.js v6** - Ethereum interaction library
- **Wagmi v2** - React hooks for Ethereum
- **Viem** - TypeScript Ethereum library
- **Web3Modal** - Wallet connection UI
- **Hardhat** - Ethereum development environment
- **OpenZeppelin Contracts** - Secure smart contract libraries

### Backend & Database
- **PostgreSQL** - Relational database
- **pg** (node-postgres) - PostgreSQL client
- **Supabase** - Backend-as-a-Service (for some features)
- **Next.js API Routes** - Serverless API endpoints

### Development Tools
- **TypeScript** - Type safety
- **ESLint** - Code linting
- **PostCSS** - CSS processing
- **Autoprefixer** - CSS vendor prefixing

---

## 📚 Key Libraries & Dependencies

### Core Dependencies
```
@radix-ui/react-* - UI component primitives
@tanstack/react-query - Data fetching and caching
@hookform/resolvers - Form validation
class-variance-authority - Component variant management
clsx & tailwind-merge - Conditional styling utilities
ethers - Ethereum blockchain interaction
viem - TypeScript Ethereum library
wagmi - React hooks for Ethereum
@web3modal/wagmi - Wallet connection UI
framer-motion - Animation library
lucide-react - Icon library
recharts - Chart library
react-hook-form - Form management
zod - Schema validation
pg - PostgreSQL client
@supabase/supabase-js - Supabase client
```

### Development Dependencies
```
@nomicfoundation/hardhat-toolbox - Hardhat development tools
@openzeppelin/contracts - Secure smart contracts
hardhat - Ethereum development environment
typescript - TypeScript compiler
eslint - Code linting
tailwindcss - CSS framework
```

---

## 🧠 Core Logic & Architecture

### 1. **Blockchain Architecture**

#### Smart Contracts
- **LandRegistry.sol** - Main registry contract
  - Property creation and management
  - Token purchase and sale
  - KYC verification status
  - Token balance tracking
  - Admin functions

- **PropertyToken** - ERC-20 token contract
  - Represents shares in a property
  - Minting and burning of tokens
  - Token price management
  - Supply limits

#### Key Blockchain Functions:
```solidity
- createProperty() - Deploy new property token
- purchaseTokens() - Buy tokens (requires KYC)
- sellTokens() - Sell tokens back (requires KYC)
- setKYCStatus() - Admin KYC verification
- getTokenBalance() - Query user token balance
```

### 2. **Application Architecture**

#### Frontend Flow:
1. **User Authentication** → AuthContext manages user state
2. **Wallet Connection** → WalletProvider connects to Web3 wallets
3. **Property Browsing** → Fetches from API, displays with filters
4. **Investment Process** → KYC check → Blockchain transaction → Database update
5. **Portfolio Tracking** → Aggregates investments and transactions
6. **Trading** → Creates orders → Executes trades → Updates balances

#### Backend Flow:
1. **API Routes** → Handle HTTP requests
2. **Database Queries** → PostgreSQL for data persistence
3. **Blockchain Integration** → Smart contract interactions via Ethers.js
4. **Transaction Tracking** → Store blockchain transactions in database

### 3. **Data Flow**

```
User Action → Frontend Component → API Route → Database/Blockchain → Response → UI Update
```

### 4. **State Management Pattern**

- **Context Providers** - Global state (Auth, Portfolio, Wishlist)
- **React Query** - Server state caching and synchronization
- **Local State** - Component-specific state with useState
- **Form State** - Managed by React Hook Form

---

## 📄 Pages & Their Functions

### 1. **Landing Page (`/`)**
- **Function**: Marketing and onboarding
- **Features**:
  - Hero section with call-to-action
  - Platform statistics
  - Feature highlights
  - Featured properties showcase
  - Testimonials
  - Footer with navigation

### 2. **Properties Page (`/properties`)**
- **Function**: Property marketplace
- **Features**:
  - Property listings grid
  - Search functionality
  - Filtering (category, yield, price)
  - Sorting options
  - Wishlist toggle
  - Property cards with key information
  - Investment progress tracking

### 3. **Property Detail Page (`/properties/[id]`)**
- **Function**: Detailed property information and investment
- **Features**:
  - Property images gallery
  - Detailed property information
  - Investment form
  - Token price and availability
  - Expected yield information
  - Investment options
  - Related properties

### 4. **Dashboard (`/dashboard`)**
- **Function**: User portfolio overview
- **Features**:
  - Portfolio value statistics
  - Performance charts (line chart, pie chart)
  - Property holdings list
  - Recent transactions
  - Return percentage calculations
  - Portfolio composition breakdown

### 5. **Trading Desk (`/trade`)**
- **Function**: Secondary market trading
- **Features**:
  - Active properties list
  - Create buy/sell orders
  - Order book view
  - Recent trades
  - Order management (cancel, view status)
  - Market data display

### 6. **KYC Page (`/kyc`)**
- **Function**: Know Your Customer verification
- **Features**:
  - KYC status display
  - Document upload form
  - Document type selection
  - Uploaded documents list
  - Document status tracking (pending, approved, rejected)

### 7. **Wishlist (`/wishlist`)**
- **Function**: Saved properties management
- **Features**:
  - Saved properties list
  - Remove from wishlist
  - Quick navigation to property details
  - Wishlist statistics

### 8. **Valuation (`/valuation/[id]`)**
- **Function**: AI-powered property valuation
- **Features**:
  - Property valuation report
  - AI analysis and insights
  - Investment recommendations
  - Market trends

### 9. **About Page (`/about`)**
- **Function**: Company information
- **Features**:
  - Team information
  - Company story
  - Mission and values

### 10. **Users Page (`/users`)**
- **Function**: User management (Admin)
- **Features**:
  - User list with statistics
  - Search users
  - Filter by KYC status
  - User details display
  - Admin badges

### 11. **Account/Profile (`/account/profile`)**
- **Function**: User profile management
- **Features**:
  - Profile information display
  - Edit profile
  - Account settings

---

## 👥 User Roles

### 1. **Buyer**
- Can browse properties
- Can purchase property tokens (after KYC)
- Can view portfolio
- Can trade tokens on secondary market
- Can save properties to wishlist

### 2. **Seller**
- Can list properties for tokenization
- Can manage property listings
- Receives payment from token sales

### 3. **Both**
- Has all Buyer and Seller capabilities
- Can buy and sell properties

### 4. **Admin**
- Full platform access
- Can manage users
- Can verify/reject KYC documents
- Can manage properties
- Can update blockchain KYC status
- Can deactivate properties
- System administration

### Role-Based Access:
- **KYC Status**: Required for blockchain transactions (buy/sell)
- **Admin Flag**: Grants administrative privileges
- **User Role**: Determines available features (buyer/seller/both)

---

## 🗄️ Database

### Database System: **PostgreSQL**

### Database Schema Overview

#### 1. **users** Table
```sql
- id (UUID, Primary Key)
- email (VARCHAR, Unique, Not Null)
- name (VARCHAR, Not Null)
- avatar (TEXT)
- phone (VARCHAR)
- address, city, state, zip, country (VARCHAR)
- wallet_address (VARCHAR)
- user_role (VARCHAR: 'buyer', 'seller', 'both')
- kyc_status (VARCHAR: 'pending', 'verified', 'rejected')
- is_admin (BOOLEAN, Default: FALSE)
- created_at, updated_at (TIMESTAMP)
```

**Indexes:**
- idx_users_email
- idx_users_wallet_address
- idx_users_kyc_status
- idx_users_phone
- idx_users_user_role

**Triggers:**
- update_users_updated_at - Auto-updates updated_at timestamp

#### 2. **transactions** Table
```sql
- id (UUID, Primary Key)
- user_id (UUID, Foreign Key → users.id)
- property_id (UUID)
- type (VARCHAR: 'buy', 'sell')
- tokens (NUMERIC(18,8))
- price (NUMERIC(18,8))
- status (VARCHAR: 'pending', 'completed', 'failed')
- tx_hash (VARCHAR(66)) - Blockchain transaction hash
- block_number (BIGINT)
- gas_used (VARCHAR)
- confirmation_status (VARCHAR: 'pending', 'confirmed', 'failed')
- created_at, updated_at (TIMESTAMP)
```

**Indexes:**
- idx_transactions_user_id
- idx_transactions_property_id
- idx_transactions_tx_hash
- idx_transactions_status
- idx_transactions_type
- idx_transactions_created_at

**Triggers:**
- update_transactions_updated_at - Auto-updates updated_at timestamp

### Database Relationships:
- **users** → **transactions** (One-to-Many)
  - One user can have many transactions
  - Cascade delete: Deleting a user deletes their transactions

### Database Connection:
- **Connection Pool**: Using `pg.Pool` for connection management
- **Environment Variables**: 
  - DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
- **SSL**: Enabled in production, disabled in development

### Sample Data:
- Pre-populated with sample users (admin, buyers, sellers)
- Includes various KYC statuses for testing

---

## 🔄 Core Workflows

### 1. **Property Investment Flow**
```
1. User browses properties → /properties
2. Views property details → /properties/[id]
3. Checks KYC status → Must be 'verified'
4. Initiates investment → Fills investment form
5. Connects wallet → Web3Modal
6. Executes blockchain transaction → purchaseTokens()
7. Transaction recorded → Database updated
8. Portfolio updated → Dashboard reflects new investment
```

### 2. **KYC Verification Flow**
```
1. User visits → /kyc
2. Uploads documents → Document upload form
3. Documents stored → Database/file storage
4. Admin reviews → Admin dashboard
5. Status updated → 'verified' or 'rejected'
6. Blockchain KYC updated → Smart contract updated
7. User notified → Can now buy/sell
```

### 3. **Trading Flow**
```
1. User visits → /trade
2. Views active properties → Property list
3. Creates buy/sell order → Order form
4. Order stored → Database
5. Order matched/executed → Trade execution
6. Blockchain transaction → Token transfer
7. Balances updated → User portfolio updated
```

### 4. **Authentication Flow**
```
1. User login → /api/auth/login
2. Credentials verified → Database check
3. Session created → Token generated
4. User context updated → AuthContext
5. Protected routes accessible → Dashboard, etc.
```

---

## 🔐 Security Features

1. **KYC Verification** - Required for blockchain transactions
2. **Role-Based Access** - User roles control features
3. **Admin Protection** - Admin-only functions
4. **Wallet Verification** - Blockchain wallet connection
5. **Transaction Signing** - User must sign all blockchain transactions
6. **Input Validation** - Zod schemas validate all inputs
7. **SQL Injection Protection** - Parameterized queries

---

## 📊 Key Metrics & Analytics

- Portfolio value tracking
- Return percentage calculations
- Property performance metrics
- Transaction history
- Trading volume
- User statistics
- Property funding progress

---

## 🚀 Deployment Ready

- Environment variable configuration
- Production database setup
- SSL configuration
- Error handling
- Loading states
- Responsive design
- SEO optimized

---

## 📝 Summary

Land Ledger is a full-stack blockchain-based real estate tokenization platform that combines modern web technologies with Ethereum smart contracts. It enables fractional property ownership through tokenization, provides a comprehensive investment and trading platform, and includes robust user management and KYC verification systems. The platform is built with Next.js 14, PostgreSQL, and integrates with Ethereum blockchain for secure, transparent property token transactions.

