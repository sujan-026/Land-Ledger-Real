# Land Ledger - Real Estate Tokenization Platform

A comprehensive Next.js 14 application for real estate tokenization and investment, built with modern React patterns and blockchain integration.

## 🚀 Features

### Core Functionality
- **Real Estate Tokenization**: Invest in tokenized real estate properties with fractional ownership
- **Web3 Integration**: Wallet connection support (MetaMask, WalletConnect, Coinbase)
- **User Authentication**: Email/password and wallet-based authentication
- **KYC System**: Know Your Customer verification with document upload
- **Portfolio Management**: Track investments, holdings, and returns
- **Secondary Trading**: Buy/sell tokens on secondary market
- **AI-Powered Suggestions**: Smart property recommendations
- **Wishlist System**: Save properties for later investment

### Pages & Routes
- `/` - Landing page with hero section and property showcase
- `/about` - About page with team information
- `/properties` - Marketplace with property listings and filters
- `/properties/[id]` - Property detail page with investment options
- `/valuation/[id]` - AI-powered property valuation reports
- `/dashboard` - User dashboard with portfolio overview
- `/wishlist` - Saved properties
- `/trade` - Secondary trading desk
- `/account/*` - User profile and settings (planned)
- `/admin` - Admin dashboard (planned)

### Technology Stack
- **Framework**: Next.js 14 with App Router
- **Styling**: Tailwind CSS + shadcn/ui components
- **State Management**: React Context API
- **Forms**: React Hook Form with Zod validation
- **Animations**: Framer Motion
- **Charts**: Recharts
- **Icons**: Lucide React
- **TypeScript**: Full TypeScript support

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd LandLedger
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the development server**
   ```bash
   npm run dev
   ```

4. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## 🏗️ Project Structure

```
LandLedger/
├── app/                    # Next.js 14 App Router
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout
│   ├── page.tsx          # Landing page
│   ├── about/            # About page
│   ├── properties/       # Property listings and details
│   ├── dashboard/        # User dashboard
│   ├── trade/           # Trading desk
│   ├── wishlist/        # Saved properties
│   ├── valuation/       # AI valuation reports
│   └── api/             # API routes
├── components/           # Reusable components
│   ├── ui/              # shadcn/ui components
│   └── Header.tsx       # Main navigation
├── contexts/            # React Context providers
│   ├── AuthContext.tsx
│   ├── PortfolioContext.tsx
│   └── WishlistContext.tsx
├── lib/                # Utilities and helpers
│   ├── utils.ts        # Common utilities
│   └── mockData.ts     # Mock data for development
├── types/              # TypeScript type definitions
└── public/            # Static assets
```

## 🎨 UI Components

The application uses a comprehensive set of UI components built with Radix UI and styled with Tailwind CSS:

- **Button**: Various button styles and sizes
- **Card**: Content containers with headers and footers
- **Dialog**: Modal dialogs for forms and confirmations
- **Input**: Form input fields with validation
- **Navigation**: Header with responsive menu

## 📊 Features Implemented

### ✅ Completed Features
- [x] Next.js 14 setup with TypeScript
- [x] Tailwind CSS and shadcn/ui integration
- [x] Context providers for state management
- [x] Complete page routing structure
- [x] Property listings and detail pages
- [x] User dashboard with portfolio overview
- [x] Trading desk for secondary market
- [x] AI valuation reports
- [x] Wishlist functionality
- [x] Responsive design
- [x] Mock data and API routes
- [x] Authentication flow
- [x] Investment flow
- [x] Charts and data visualization

### 🚧 Planned Features
- [ ] Web3 wallet integration
- [ ] KYC verification system
- [ ] Admin dashboard
- [ ] User profile and settings
- [ ] Real blockchain transactions
- [ ] Email notifications
- [ ] Advanced filtering and search
- [ ] Mobile app

## 🔐 Authentication

The application includes a mock authentication system:

- **Demo Credentials**:
  - Email: `user@example.com` or `admin@landledger.com`
  - Password: `password123`

- **Features**:
  - Email/password login
  - User registration
  - Wallet connection (mock)
  - Protected routes
  - User context management

## 📈 Mock Data

The application includes comprehensive mock data for development:

- **Properties**: 5 sample properties with different types and locations
- **Users**: Sample user accounts with different roles
- **Investments**: Portfolio data and transaction history
- **Trading Orders**: Buy/sell orders for secondary market
- **AI Suggestions**: Smart recommendations based on user behavior

## 🎯 Key Features Demo

### Property Investment Flow
1. Browse properties on `/properties`
2. View detailed property information
3. Check AI valuation report
4. Make investment decisions
5. Track portfolio performance

### Trading System
1. Access trading desk at `/trade`
2. View active properties and market data
3. Create buy/sell orders
4. Monitor order status
5. Track trading history

### Portfolio Management
1. View dashboard at `/dashboard`
2. Track total portfolio value and returns
3. Monitor individual property performance
4. View transaction history
5. Analyze portfolio composition

## 🚀 Deployment

The application is ready for deployment on platforms like:

- **Vercel** (recommended for Next.js)
- **Netlify**
- **AWS Amplify**
- **Railway**

### Environment Variables (for production)
```env
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=your-domain.com
DATABASE_URL=your-database-url
BLOCKCHAIN_RPC_URL=your-rpc-url
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons from [Lucide React](https://lucide.dev/)
- Charts from [Recharts](https://recharts.org/)
- Animations from [Framer Motion](https://www.framer.com/motion/)

---

**Land Ledger** - Democratizing real estate investment through blockchain technology.
