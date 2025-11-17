#!/usr/bin/env python3
"""
Standalone script to generate property valuation
Can be called directly from Next.js using child_process.exec

Usage:
    python generate_valuation.py <property_id> [--force]
"""

import sys
import os
import argparse
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from dotenv import load_dotenv
from ollama_client import OllamaClient

# Load environment variables
load_dotenv()

DATABASE_URL = os.getenv('DATABASE_URL', 'postgresql://sujanp:root123@localhost:5432/landledger')


def get_db_connection():
    """Create database connection"""
    return psycopg2.connect(DATABASE_URL)


def get_property_data(property_id):
    """Fetch property data from database"""
    conn = get_db_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cursor:
            cursor.execute("""
                SELECT 
                    id,
                    title,
                    description,
                    location,
                    total_value,
                    token_price,
                    total_tokens,
                    available_tokens,
                    expected_yield,
                    property_type,
                    status,
                    features
                FROM properties
                WHERE id = %s
            """, (property_id,))
            property_data = cursor.fetchone()
            
            if property_data:
                return dict(property_data)
            return None
    finally:
        conn.close()


def check_existing_valuation(property_id):
    """Check if valuation already exists"""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute("""
                SELECT id FROM property_valuations 
                WHERE property_id = %s 
                ORDER BY created_at DESC 
                LIMIT 1
            """, (property_id,))
            result = cursor.fetchone()
            return result is not None
    finally:
        conn.close()


def save_valuation(property_id, valuation_data):
    """Save valuation to database"""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
            # Delete old valuations for this property (keep only latest)
            cursor.execute("""
                DELETE FROM property_valuations 
                WHERE property_id = %s
            """, (property_id,))
            
            # Insert new valuation
            cursor.execute("""
                INSERT INTO property_valuations (
                    property_id,
                    ai_score,
                    confidence,
                    estimated_value,
                    value_range_low,
                    value_range_high,
                    factors,
                    market_comparisons,
                    price_history,
                    risk_factors,
                    opportunities,
                    recommendations
                ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
                RETURNING id
            """, (
                property_id,
                valuation_data['ai_score'],
                valuation_data['confidence'],
                valuation_data['estimated_value'],
                valuation_data['value_range']['low'],
                valuation_data['value_range']['high'],
                Json(valuation_data['factors']),
                Json(valuation_data['market_comparisons']),
                Json(valuation_data['price_history']),
                Json(valuation_data['risk_factors']),
                valuation_data['opportunities'],
                valuation_data['recommendations']
            ))
            valuation_id = cursor.fetchone()[0]
            conn.commit()
            return valuation_id
    finally:
        conn.close()


def main():
    parser = argparse.ArgumentParser(description='Generate AI property valuation')
    parser.add_argument('property_id', help='Property ID (UUID)')
    parser.add_argument('--force', action='store_true', help='Force regeneration even if exists')
    args = parser.parse_args()
    
    property_id = args.property_id
    force = args.force
    
    try:
        print(f"Generating valuation for property: {property_id}")
        
        # Check if valuation already exists
        if not force and check_existing_valuation(property_id):
            print(f"✓ Valuation already exists for property {property_id}")
            print("  Use --force to regenerate")
            return 0
        
        # Get property data
        property_data = get_property_data(property_id)
        
        if not property_data:
            print(f"✗ Error: Property {property_id} not found")
            return 1
        
        print(f"Property: {property_data['title']}")
        print(f"Location: {property_data['location']}")
        
        # Initialize Ollama client
        ollama_client = OllamaClient()
        
        # Check Ollama connection
        if not ollama_client.check_connection():
            print(f"✗ Error: Cannot connect to Ollama at {ollama_client.host}")
            return 1
        
        if not ollama_client.check_model():
            print(f"✗ Error: Model {ollama_client.model} not found")
            print(f"  Run: ollama pull {ollama_client.model}")
            return 1
        
        print(f"Using model: {ollama_client.model}")
        print("Generating AI valuation... (this may take a minute)")
        
        # Generate valuation
        valuation_data = ollama_client.generate_valuation(property_data)
        
        print(f"AI Score: {valuation_data['ai_score']}/100")
        print(f"Confidence: {valuation_data['confidence']}%")
        print(f"Estimated Value: ${valuation_data['estimated_value']:,.2f}")
        
        # Save to database
        valuation_id = save_valuation(property_id, valuation_data)
        
        print(f"✓ Valuation saved successfully (ID: {valuation_id})")
        return 0
        
    except Exception as e:
        print(f"✗ Error: {e}")
        import traceback
        traceback.print_exc()
        return 1


if __name__ == '__main__':
    sys.exit(main())

