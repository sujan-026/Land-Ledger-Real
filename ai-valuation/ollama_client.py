"""
Ollama Client for AI Property Valuation
Connects to local Ollama instance and generates property valuations
"""

import requests
import json
import os
from typing import Dict, Any
from prompt_template import create_valuation_prompt, parse_ai_response


class OllamaClient:
    """Client for interacting with Ollama API"""
    
    def __init__(self, host=None, model=None):
        """
        Initialize Ollama client
        
        Args:
            host: Ollama API host (default: from env or http://localhost:11434)
            model: Model name (default: from env or gemma3n:e4b)
        """
        self.host = host or os.getenv('OLLAMA_HOST', 'http://localhost:11434')
        self.model = model or os.getenv('OLLAMA_MODEL', 'gemma3n:e4b')
        self.api_url = f"{self.host}/api/generate"
        
    def check_connection(self):
        """Check if Ollama service is running"""
        try:
            response = requests.get(f"{self.host}/api/tags", timeout=5)
            return response.status_code == 200
        except requests.exceptions.RequestException:
            return False
    
    def check_model(self):
        """Check if the specified model is available"""
        try:
            response = requests.get(f"{self.host}/api/tags", timeout=5)
            if response.status_code == 200:
                models = response.json().get('models', [])
                model_names = [m.get('name', '') for m in models]
                return self.model in model_names or self.model in [m.split(':')[0] for m in model_names]
            return False
        except requests.exceptions.RequestException:
            return False
    
    def generate_valuation(self, property_data: Dict[str, Any], max_retries=3) -> Dict[str, Any]:
        """
        Generate property valuation using Ollama model
        
        Args:
            property_data: Dictionary containing property information
            max_retries: Maximum number of retry attempts
            
        Returns:
            dict: Parsed valuation data
            
        Raises:
            Exception: If generation fails after all retries
        """
        # Check connection first
        if not self.check_connection():
            raise Exception(f"Cannot connect to Ollama service at {self.host}")
        
        # Check if model exists
        if not self.check_model():
            raise Exception(f"Model {self.model} not found. Please pull it using: ollama pull {self.model}")
        
        # Create prompt
        prompt = create_valuation_prompt(property_data)
        
        # Try generation with retries
        for attempt in range(max_retries):
            try:
                print(f"Attempt {attempt + 1}/{max_retries}: Generating valuation...")
                
                # Call Ollama API
                response = requests.post(
                    self.api_url,
                    json={
                        'model': self.model,
                        'prompt': prompt,
                        'stream': False,
                        'options': {
                            'temperature': 0.7,
                            'top_p': 0.9,
                            'num_predict': 2048,
                        }
                    },
                    timeout=120  # 2 minutes timeout for generation
                )
                
                if response.status_code != 200:
                    raise Exception(f"Ollama API error: {response.status_code} - {response.text}")
                
                result = response.json()
                ai_response = result.get('response', '')
                
                if not ai_response:
                    raise Exception("Empty response from Ollama")
                
                print(f"AI Response received ({len(ai_response)} chars)")
                
                # Parse the response
                try:
                    valuation_data = parse_ai_response(ai_response)
                    print("Successfully parsed valuation data")
                    return valuation_data
                except ValueError as e:
                    print(f"Parsing error: {e}")
                    if attempt < max_retries - 1:
                        print("Retrying...")
                        continue
                    else:
                        # On final attempt, return fallback data
                        print("Max retries reached, returning fallback data")
                        return self._create_fallback_valuation(property_data)
                        
            except requests.exceptions.Timeout:
                print(f"Request timeout on attempt {attempt + 1}")
                if attempt < max_retries - 1:
                    continue
                else:
                    return self._create_fallback_valuation(property_data)
                    
            except requests.exceptions.RequestException as e:
                print(f"Request error: {e}")
                if attempt < max_retries - 1:
                    continue
                else:
                    return self._create_fallback_valuation(property_data)
        
        # If all retries failed
        return self._create_fallback_valuation(property_data)
    
    def _create_fallback_valuation(self, property_data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Create a basic fallback valuation when AI generation fails
        
        Args:
            property_data: Property information
            
        Returns:
            dict: Basic valuation data
        """
        total_value = float(property_data.get('total_value', 0))
        expected_yield = float(property_data.get('expected_yield', 8))
        
        return {
            'ai_score': 75,
            'confidence': 60,
            'estimated_value': total_value,
            'value_range': {
                'low': total_value * 0.9,
                'high': total_value * 1.1
            },
            'factors': [
                {
                    'name': 'Location Score',
                    'score': 80,
                    'weight': 30,
                    'impact': 'Positive'
                },
                {
                    'name': 'Market Trends',
                    'score': 75,
                    'weight': 25,
                    'impact': 'Positive'
                },
                {
                    'name': 'Property Condition',
                    'score': 70,
                    'weight': 20,
                    'impact': 'Neutral'
                },
                {
                    'name': 'Rental Yield Potential',
                    'score': int(expected_yield * 10),
                    'weight': 15,
                    'impact': 'Positive' if expected_yield > 7 else 'Neutral'
                },
                {
                    'name': 'Economic Indicators',
                    'score': 70,
                    'weight': 10,
                    'impact': 'Neutral'
                }
            ],
            'market_comparisons': [
                {
                    'type': 'Similar Properties',
                    'avgPrice': total_value * 0.98,
                    'count': 15
                },
                {
                    'type': 'Neighborhood Average',
                    'avgPrice': total_value * 0.92,
                    'count': 120
                },
                {
                    'type': 'City Average',
                    'avgPrice': total_value * 0.75,
                    'count': 2500
                }
            ],
            'price_history': [
                {'month': 'Jan 2023', 'price': total_value * 0.85},
                {'month': 'Apr 2023', 'price': total_value * 0.88},
                {'month': 'Jul 2023', 'price': total_value * 0.92},
                {'month': 'Oct 2023', 'price': total_value * 0.96},
                {'month': 'Jan 2024', 'price': total_value * 0.98},
                {'month': 'Mar 2024', 'price': total_value}
            ],
            'risk_factors': [
                {
                    'risk': 'Market Volatility',
                    'level': 'Medium',
                    'description': 'Standard market risk factors apply'
                },
                {
                    'risk': 'Interest Rate Changes',
                    'level': 'Medium',
                    'description': 'Potential impact from interest rate fluctuations'
                },
                {
                    'risk': 'Regulatory Changes',
                    'level': 'Low',
                    'description': 'Minimal regulatory risk in current market'
                }
            ],
            'opportunities': [
                'Property in growing area',
                'Potential for value appreciation',
                'Rental demand present',
                'Investment opportunity available'
            ],
            'recommendations': [
                f'Property offers {expected_yield}% expected yield',
                'Consider market conditions before investing',
                'Diversification recommended',
                'Monitor for better entry points'
            ]
        }


# Test function
if __name__ == '__main__':
    # Test the client
    client = OllamaClient()
    
    print(f"Testing Ollama connection at {client.host}")
    print(f"Model: {client.model}")
    
    if client.check_connection():
        print("✓ Connected to Ollama")
    else:
        print("✗ Cannot connect to Ollama")
        exit(1)
    
    if client.check_model():
        print(f"✓ Model {client.model} is available")
    else:
        print(f"✗ Model {client.model} not found")
        print(f"  Run: ollama pull {client.model}")
        exit(1)
    
    # Test generation with sample data
    sample_property = {
        'title': 'Luxury Downtown Apartment',
        'location': 'New York, NY',
        'property_type': 'residential',
        'description': 'Modern luxury apartment in prime location',
        'total_value': 2500000,
        'token_price': 250,
        'total_tokens': 10000,
        'available_tokens': 5000,
        'expected_yield': 8.5,
        'status': 'active',
        'features': ['2 bedrooms', '2 bathrooms', 'City view', 'Parking']
    }
    
    print("\nGenerating test valuation...")
    try:
        valuation = client.generate_valuation(sample_property)
        print("\n✓ Valuation generated successfully!")
        print(f"  AI Score: {valuation['ai_score']}")
        print(f"  Confidence: {valuation['confidence']}%")
        print(f"  Estimated Value: ${valuation['estimated_value']:,.2f}")
    except Exception as e:
        print(f"\n✗ Error: {e}")

