-- =====================================================
-- LandLedger Database Schema
-- PostgreSQL Database Setup Script
-- =====================================================
-- Database: landledger
-- Run this script to create all necessary tables
-- =====================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. USER TABLE
-- =====================================================
-- Note: Using 'user' (singular) to match API routes
CREATE TABLE IF NOT EXISTS "user" (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Hashed password using bcrypt
    avatar TEXT,
    phone VARCHAR(255),
    address VARCHAR(255),
    city VARCHAR(255),
    state VARCHAR(255),
    zip VARCHAR(255),
    country VARCHAR(255),
    wallet_address VARCHAR(255),
    user_role VARCHAR(20) DEFAULT 'buyer' CHECK (user_role IN ('buyer', 'seller', 'both')),
    kyc_status VARCHAR(20) DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'rejected')),
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for user table
CREATE INDEX IF NOT EXISTS idx_user_email ON "user"(email);
CREATE INDEX IF NOT EXISTS idx_user_wallet_address ON "user"(wallet_address);
CREATE INDEX IF NOT EXISTS idx_user_kyc_status ON "user"(kyc_status);
CREATE INDEX IF NOT EXISTS idx_user_phone ON "user"(phone);
CREATE INDEX IF NOT EXISTS idx_user_user_role ON "user"(user_role);

-- =====================================================
-- 2. PROPERTIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255) NOT NULL,
    images TEXT[], -- Array of image URLs
    total_value NUMERIC(18, 2) DEFAULT 0,
    token_price NUMERIC(18, 8) DEFAULT 0,
    total_tokens NUMERIC(18, 8) DEFAULT 0,
    available_tokens NUMERIC(18, 8) DEFAULT 0,
    expected_yield NUMERIC(5, 2) DEFAULT 0, -- Percentage
    property_type VARCHAR(50) DEFAULT 'residential' CHECK (property_type IN ('residential', 'commercial', 'industrial')),
    status VARCHAR(20) DEFAULT 'coming_soon' CHECK (status IN ('active', 'sold_out', 'coming_soon')),
    features TEXT[], -- Array of feature strings
    documents JSONB, -- Array of document objects
    owner_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
    seller_address VARCHAR(255), -- Wallet address of seller
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for properties table
CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status);
CREATE INDEX IF NOT EXISTS idx_properties_property_type ON properties(property_type);
CREATE INDEX IF NOT EXISTS idx_properties_owner_id ON properties(owner_id);
CREATE INDEX IF NOT EXISTS idx_properties_created_at ON properties(created_at);

-- =====================================================
-- 3. TRANSACTIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('buy', 'sell')),
    tokens NUMERIC(18, 8) NOT NULL,
    price NUMERIC(18, 8) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
    tx_hash VARCHAR(66), -- Blockchain transaction hash
    block_number BIGINT,
    gas_used VARCHAR(50),
    confirmation_status VARCHAR(20) DEFAULT 'pending' CHECK (confirmation_status IN ('pending', 'confirmed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for transactions table
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_property_id ON transactions(property_id);
CREATE INDEX IF NOT EXISTS idx_transactions_tx_hash ON transactions(tx_hash);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);

-- =====================================================
-- 4. TRADE ORDERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS trade_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('buy', 'sell')),
    tokens NUMERIC(18, 8) NOT NULL,
    price_per_token NUMERIC(18, 8) NOT NULL,
    total_value NUMERIC(18, 8) NOT NULL,
    status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'filled', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for trade_orders table
CREATE INDEX IF NOT EXISTS idx_trade_orders_user_id ON trade_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_trade_orders_property_id ON trade_orders(property_id);
CREATE INDEX IF NOT EXISTS idx_trade_orders_status ON trade_orders(status);
CREATE INDEX IF NOT EXISTS idx_trade_orders_type ON trade_orders(type);
CREATE INDEX IF NOT EXISTS idx_trade_orders_created_at ON trade_orders(created_at);

-- =====================================================
-- 5. KYC DOCUMENTS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS kyc_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL CHECK (type IN ('passport', 'driver_license', 'national_id', 'proof_of_address')),
    file_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    reviewed_by UUID REFERENCES "user"(id) ON DELETE SET NULL
);

-- Indexes for kyc_documents table
CREATE INDEX IF NOT EXISTS idx_kyc_documents_user_id ON kyc_documents(user_id);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_status ON kyc_documents(status);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_type ON kyc_documents(type);
CREATE INDEX IF NOT EXISTS idx_kyc_documents_uploaded_at ON kyc_documents(uploaded_at);

-- =====================================================
-- 6. INVESTMENTS TABLE (Portfolio)
-- =====================================================
CREATE TABLE IF NOT EXISTS investments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    tokens_owned NUMERIC(18, 8) NOT NULL DEFAULT 0,
    purchase_price NUMERIC(18, 2) NOT NULL,
    current_value NUMERIC(18, 2) NOT NULL,
    purchase_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    returns NUMERIC(18, 2) DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, property_id) -- One investment record per user per property
);

-- Indexes for investments table
CREATE INDEX IF NOT EXISTS idx_investments_user_id ON investments(user_id);
CREATE INDEX IF NOT EXISTS idx_investments_property_id ON investments(property_id);
CREATE INDEX IF NOT EXISTS idx_investments_purchase_date ON investments(purchase_date);

-- =====================================================
-- 7. WISHLIST TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS wishlist (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    added_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, property_id) -- Prevent duplicate wishlist entries
);

-- Indexes for wishlist table
CREATE INDEX IF NOT EXISTS idx_wishlist_user_id ON wishlist(user_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_property_id ON wishlist(property_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_added_at ON wishlist(added_at);

-- =====================================================
-- TRIGGER FUNCTION: Update updated_at timestamp
-- =====================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- =====================================================
-- TRIGGERS: Auto-update updated_at for all tables
-- =====================================================
DROP TRIGGER IF EXISTS update_user_updated_at ON "user";
CREATE TRIGGER update_user_updated_at 
    BEFORE UPDATE ON "user" 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_properties_updated_at ON properties;
CREATE TRIGGER update_properties_updated_at 
    BEFORE UPDATE ON properties 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_transactions_updated_at ON transactions;
CREATE TRIGGER update_transactions_updated_at 
    BEFORE UPDATE ON transactions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_trade_orders_updated_at ON trade_orders;
CREATE TRIGGER update_trade_orders_updated_at 
    BEFORE UPDATE ON trade_orders 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_investments_updated_at ON investments;
CREATE TRIGGER update_investments_updated_at 
    BEFORE UPDATE ON investments 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 8. PROPERTY VALUATIONS TABLE (AI-Generated)
-- =====================================================
CREATE TABLE IF NOT EXISTS property_valuations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    ai_score INTEGER NOT NULL,
    confidence INTEGER NOT NULL,
    estimated_value NUMERIC(18, 2) NOT NULL,
    value_range_low NUMERIC(18, 2) NOT NULL,
    value_range_high NUMERIC(18, 2) NOT NULL,
    factors JSONB NOT NULL, -- Array of valuation factors
    market_comparisons JSONB NOT NULL,
    price_history JSONB NOT NULL,
    risk_factors JSONB NOT NULL,
    opportunities TEXT[] NOT NULL,
    recommendations TEXT[] NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for property_valuations table
CREATE INDEX IF NOT EXISTS idx_valuations_property_id ON property_valuations(property_id);
CREATE INDEX IF NOT EXISTS idx_valuations_created_at ON property_valuations(created_at);

-- Trigger to automatically update updated_at for property_valuations
DROP TRIGGER IF EXISTS update_property_valuations_updated_at ON property_valuations;
CREATE TRIGGER update_property_valuations_updated_at 
    BEFORE UPDATE ON property_valuations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SAMPLE DATA (Optional - Comment out if not needed)
-- =====================================================

-- Insert sample users
-- Note: Password for all sample users is 'password123' (hashed with bcrypt)
-- You can change these passwords after registration or use the register API
-- Sample bcrypt hash for 'password123': $2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq
-- For production, use the register API to create users with proper password hashing
-- INSERT INTO "user" (email, name, password_hash, phone, address, city, state, zip, country, wallet_address, kyc_status, is_admin, user_role) VALUES
-- ('john.doe@example.com', 'John Doe', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x1234567890123456789012345678901234567890', 'verified', false, 'both'),
-- ('admin@landledger.com', 'Admin User', '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x3456789012345678901234567890123456789012', 'verified', true, 'both')
-- ON CONFLICT (email) DO NOTHING;

-- =====================================================
-- VERIFICATION QUERIES (Run these to verify tables)
-- =====================================================
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
-- SELECT COUNT(*) FROM "user";
-- SELECT COUNT(*) FROM properties;
-- SELECT COUNT(*) FROM transactions;
-- SELECT COUNT(*) FROM trade_orders;
-- SELECT COUNT(*) FROM kyc_documents;
-- SELECT COUNT(*) FROM investments;
-- SELECT COUNT(*) FROM wishlist;

-- =====================================================
-- END OF SCRIPT
-- =====================================================

