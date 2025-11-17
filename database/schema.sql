-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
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

-- Create index on email for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- Create index on wallet_address for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_wallet_address ON users(wallet_address);

-- Create index on kyc_status for filtering
CREATE INDEX IF NOT EXISTS idx_users_kyc_status ON users(kyc_status);

-- Create index on phone for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);

-- Insert some sample data
INSERT INTO users (email, name, phone, address, city, state, zip, country, wallet_address, kyc_status, is_admin) VALUES
('john.doe@example.com', 'John Doe', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x1234567890123456789012345678901234567890', 'verified', false),
('jane.smith@example.com', 'Jane Smith', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x2345678901234567890123456789012345678901', 'pending', false),
('admin@landledger.com', 'Admin User', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x3456789012345678901234567890123456789012', 'verified', true),
('alice.johnson@example.com', 'Alice Johnson', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x4567890123456789012345678901234567890123', 'verified', false),
('bob.wilson@example.com', 'Bob Wilson', '8861431302', '123 Main St', 'Anytown', 'CA', '12345', 'USA', '0x5678901234567890123456789012345678901234', 'rejected', false)
ON CONFLICT (email) DO NOTHING;

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_users_updated_at 
    BEFORE UPDATE ON users 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    property_id UUID NOT NULL,
    type VARCHAR(10) NOT NULL CHECK (type IN ('buy', 'sell')),
    tokens NUMERIC(18, 8) NOT NULL,
    price NUMERIC(18, 8) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
    tx_hash VARCHAR(66),
    block_number BIGINT,
    gas_used VARCHAR(50),
    confirmation_status VARCHAR(20) DEFAULT 'pending' CHECK (confirmation_status IN ('pending', 'confirmed', 'failed')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes on transactions table
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_property_id ON transactions(property_id);
CREATE INDEX IF NOT EXISTS idx_transactions_tx_hash ON transactions(tx_hash);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_created_at ON transactions(created_at);

-- Create trigger to automatically update updated_at for transactions
CREATE TRIGGER update_transactions_updated_at 
    BEFORE UPDATE ON transactions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create index on user_role for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_user_role ON users(user_role);
