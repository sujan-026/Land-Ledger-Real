"""
Flask API Service for AI Property Valuation
Accepts property data and returns AI-generated valuation
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import os
from dotenv import load_dotenv
from ollama_client import OllamaClient
import psycopg2
from psycopg2.extras import RealDictCursor, Json
import json

# Load environment variables
load_dotenv()

app = Flask(__name__)
CORS(app)  # Enable CORS for Next.js requests

# Initialize Ollama client
ollama_client = OllamaClient()

# Database configuration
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
                # Convert to dict and handle array types
                return dict(property_data)
            return None
    finally:
        conn.close()


def save_valuation(property_id, valuation_data):
    """Save valuation to database"""
    conn = get_db_connection()
    try:
        with conn.cursor() as cursor:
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


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    ollama_connected = ollama_client.check_connection()
    model_available = ollama_client.check_model()
    
    return jsonify({
        'status': 'ok' if ollama_connected and model_available else 'degraded',
        'ollama_connected': ollama_connected,
        'model_available': model_available,
        'model': ollama_client.model,
        'host': ollama_client.host
    })


@app.route('/generate', methods=['POST'])
def generate_valuation():
    """Generate property valuation"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        property_id = data.get('property_id') or data.get('propertyId')
        force = data.get('force', False)
        
        if not property_id:
            return jsonify({'error': 'property_id is required'}), 400
        
        print(f"Generating valuation for property: {property_id}")
        
        # Check if valuation already exists (unless force=true)
        if not force:
            conn = get_db_connection()
            try:
                with conn.cursor() as cursor:
                    cursor.execute("""
                        SELECT id FROM property_valuations 
                        WHERE property_id = %s 
                        ORDER BY created_at DESC 
                        LIMIT 1
                    """, (property_id,))
                    existing = cursor.fetchone()
                    if existing:
                        print(f"Valuation already exists for property {property_id}")
                        return jsonify({
                            'success': True,
                            'message': 'Valuation already exists',
                            'cached': True
                        })
            finally:
                conn.close()
        
        # Get property data
        property_data = get_property_data(property_id)
        
        if not property_data:
            return jsonify({'error': 'Property not found'}), 404
        
        print(f"Property data retrieved: {property_data['title']}")
        
        # Generate valuation using Ollama
        print("Calling Ollama for valuation...")
        valuation_data = ollama_client.generate_valuation(property_data)
        
        print(f"Valuation generated with score: {valuation_data['ai_score']}")
        
        # Save to database
        valuation_id = save_valuation(property_id, valuation_data)
        
        print(f"Valuation saved with ID: {valuation_id}")
        
        return jsonify({
            'success': True,
            'valuation_id': str(valuation_id),
            'data': valuation_data
        })
        
    except Exception as e:
        print(f"Error generating valuation: {e}")
        return jsonify({
            'error': 'Failed to generate valuation',
            'details': str(e)
        }), 500


@app.route('/valuation/<property_id>', methods=['GET'])
def get_valuation(property_id):
    """Get existing valuation for property"""
    try:
        conn = get_db_connection()
        try:
            with conn.cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT 
                        id,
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
                        recommendations,
                        created_at,
                        updated_at
                    FROM property_valuations
                    WHERE property_id = %s
                    ORDER BY created_at DESC
                    LIMIT 1
                """, (property_id,))
                valuation = cursor.fetchone()
                
                if not valuation:
                    return jsonify({'error': 'Valuation not found'}), 404
                
                # Format response
                response = dict(valuation)
                response['value_range'] = {
                    'low': float(response['value_range_low']),
                    'high': float(response['value_range_high'])
                }
                del response['value_range_low']
                del response['value_range_high']
                
                return jsonify({
                    'success': True,
                    'data': response
                })
        finally:
            conn.close()
            
    except Exception as e:
        print(f"Error retrieving valuation: {e}")
        return jsonify({
            'error': 'Failed to retrieve valuation',
            'details': str(e)
        }), 500


if __name__ == '__main__':
    port = int(os.getenv('FLASK_PORT', 5001))
    host = os.getenv('FLASK_HOST', '0.0.0.0')
    debug = os.getenv('FLASK_DEBUG', 'False').lower() == 'true'
    
    print(f"Starting AI Valuation Service on {host}:{port}")
    print(f"Ollama: {ollama_client.host}")
    print(f"Model: {ollama_client.model}")
    print(f"Database: {DATABASE_URL.split('@')[1] if '@' in DATABASE_URL else 'configured'}")
    
    app.run(host=host, port=port, debug=debug)

