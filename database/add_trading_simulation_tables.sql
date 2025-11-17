-- =====================================================
-- Trading Simulation Tables
-- Add tables for simulated trading system
-- =====================================================

-- =====================================================
-- 1. SIMULATED TRADERS TABLE (Bot Traders)
-- =====================================================
CREATE TABLE IF NOT EXISTS simulated_traders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    wallet_address VARCHAR(255) UNIQUE NOT NULL,
    trading_style VARCHAR(20) CHECK (trading_style IN ('aggressive', 'conservative', 'balanced')) DEFAULT 'balanced',
    avatar TEXT,
    win_rate NUMERIC(5, 2) DEFAULT 50.0, -- Percentage of successful trades
    total_trades INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for simulated traders
CREATE INDEX IF NOT EXISTS idx_simulated_traders_trading_style ON simulated_traders(trading_style);

-- =====================================================
-- 2. TRADING SESSIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS trading_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    started_by_admin_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
    start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    end_time TIMESTAMP WITH TIME ZONE,
    duration_seconds INTEGER NOT NULL,
    status VARCHAR(20) DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed')),
    properties_traded UUID[], -- Array of property IDs
    total_bot_trades INTEGER DEFAULT 0,
    total_user_orders_filled INTEGER DEFAULT 0,
    total_user_orders_rejected INTEGER DEFAULT 0,
    outcome_summary JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for trading sessions
CREATE INDEX IF NOT EXISTS idx_trading_sessions_status ON trading_sessions(status);
CREATE INDEX IF NOT EXISTS idx_trading_sessions_started_by ON trading_sessions(started_by_admin_id);
CREATE INDEX IF NOT EXISTS idx_trading_sessions_start_time ON trading_sessions(start_time);

-- Trigger for trading sessions updated_at
DROP TRIGGER IF EXISTS update_trading_sessions_updated_at ON trading_sessions;
CREATE TRIGGER update_trading_sessions_updated_at 
    BEFORE UPDATE ON trading_sessions 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 3. SIMULATED TRADES TABLE (Bot Trading Activity)
-- =====================================================
CREATE TABLE IF NOT EXISTS simulated_trades (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES trading_sessions(id) ON DELETE CASCADE,
    trader_id UUID NOT NULL REFERENCES simulated_traders(id) ON DELETE CASCADE,
    property_id UUID NOT NULL REFERENCES properties(id) ON DELETE CASCADE,
    type VARCHAR(10) NOT NULL CHECK (type IN ('buy', 'sell')),
    tokens NUMERIC(18, 8) NOT NULL,
    price_per_token NUMERIC(18, 8) NOT NULL,
    total_value NUMERIC(18, 8) NOT NULL,
    executed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    llm_reasoning TEXT -- Store LLM's decision reasoning
);

-- Indexes for simulated trades
CREATE INDEX IF NOT EXISTS idx_simulated_trades_session_id ON simulated_trades(session_id);
CREATE INDEX IF NOT EXISTS idx_simulated_trades_trader_id ON simulated_trades(trader_id);
CREATE INDEX IF NOT EXISTS idx_simulated_trades_property_id ON simulated_trades(property_id);
CREATE INDEX IF NOT EXISTS idx_simulated_trades_executed_at ON simulated_trades(executed_at);

-- =====================================================
-- ALTER TABLE TO ADD MISSING COLUMNS (if needed)
-- =====================================================
DO $$ 
BEGIN
    -- Add win_rate column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'simulated_traders' AND column_name = 'win_rate') THEN
        ALTER TABLE simulated_traders ADD COLUMN win_rate NUMERIC(5, 2) DEFAULT 50.0;
    END IF;
    
    -- Add total_trades column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'simulated_traders' AND column_name = 'total_trades') THEN
        ALTER TABLE simulated_traders ADD COLUMN total_trades INTEGER DEFAULT 0;
    END IF;
END $$;

-- =====================================================
-- PRE-POPULATE SIMULATED TRADERS
-- =====================================================
INSERT INTO simulated_traders (name, wallet_address, trading_style, win_rate, total_trades) VALUES
('AlgoTrader_Alpha', '0xBot1111111111111111111111111111111111111', 'aggressive', 65.0, 0),
('ValueInvestor_Beta', '0xBot2222222222222222222222222222222222222', 'conservative', 72.0, 0),
('MarketMaker_Gamma', '0xBot3333333333333333333333333333333333333', 'balanced', 58.0, 0),
('QuickFlip_Delta', '0xBot4444444444444444444444444444444444444', 'aggressive', 55.0, 0),
('LongTerm_Epsilon', '0xBot5555555555555555555555555555555555555', 'conservative', 68.0, 0),
('DayTrader_Zeta', '0xBot6666666666666666666666666666666666666', 'aggressive', 52.0, 0),
('Whale_Theta', '0xBot7777777777777777777777777777777777777', 'balanced', 70.0, 0),
('SmartMoney_Iota', '0xBot8888888888888888888888888888888888888', 'conservative', 75.0, 0)
ON CONFLICT (wallet_address) DO NOTHING;

-- =====================================================
-- VERIFICATION
-- =====================================================
-- SELECT COUNT(*) FROM simulated_traders;
-- SELECT COUNT(*) FROM trading_sessions;
-- SELECT COUNT(*) FROM simulated_trades;
