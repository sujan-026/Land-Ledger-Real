-- =====================================================
-- Migration: Add property_valuations table
-- =====================================================
-- Run this to add the property_valuations table to existing database
-- =====================================================

-- Create property_valuations table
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

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_valuations_property_id ON property_valuations(property_id);
CREATE INDEX IF NOT EXISTS idx_valuations_created_at ON property_valuations(created_at);

-- Create trigger for auto-updating updated_at
DROP TRIGGER IF EXISTS update_property_valuations_updated_at ON property_valuations;
CREATE TRIGGER update_property_valuations_updated_at 
    BEFORE UPDATE ON property_valuations 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- END OF MIGRATION
-- =====================================================

