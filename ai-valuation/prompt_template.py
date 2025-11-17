"""
Prompt template for Ollama AI property valuation
"""

def create_valuation_prompt(property_data):
    """
    Create a structured prompt for the AI model to generate property valuation
    
    Args:
        property_data: Dictionary containing property information
        
    Returns:
        str: Formatted prompt for the AI model
    """
    
    prompt = f"""You are an expert real estate AI analyst. Analyze the following property and provide a comprehensive valuation report.

PROPERTY INFORMATION:
- Title: {property_data.get('title', 'N/A')}
- Location: {property_data.get('location', 'N/A')}
- Property Type: {property_data.get('property_type', 'N/A')}
- Description: {property_data.get('description', 'N/A')}
- Total Value: ${property_data.get('total_value', 0):,.2f}
- Token Price: ${property_data.get('token_price', 0):,.2f}
- Total Tokens: {property_data.get('total_tokens', 0)}
- Available Tokens: {property_data.get('available_tokens', 0)}
- Expected Yield: {property_data.get('expected_yield', 0)}%
- Status: {property_data.get('status', 'N/A')}
- Features: {', '.join(property_data.get('features', [])) if property_data.get('features') else 'None listed'}

REQUIRED OUTPUT FORMAT (JSON):
Please provide your analysis in the following JSON format ONLY. Do not include any text outside the JSON structure:

{{
  "ai_score": <integer 0-100>,
  "confidence": <integer 0-100>,
  "estimated_value": <number>,
  "value_range": {{
    "low": <number>,
    "high": <number>
  }},
  "factors": [
    {{
      "name": "<factor name>",
      "score": <integer 0-100>,
      "weight": <integer 0-100>,
      "impact": "<Very Positive|Positive|Neutral|Negative|Very Negative>"
    }}
  ],
  "market_comparisons": [
    {{
      "type": "<comparison type>",
      "avgPrice": <number>,
      "count": <integer>
    }}
  ],
  "price_history": [
    {{
      "month": "<Month Year>",
      "price": <number>
    }}
  ],
  "risk_factors": [
    {{
      "risk": "<risk name>",
      "level": "<Low|Medium|High>",
      "description": "<description>"
    }}
  ],
  "opportunities": [
    "<opportunity 1>",
    "<opportunity 2>",
    ...
  ],
  "recommendations": [
    "<recommendation 1>",
    "<recommendation 2>",
    ...
  ]
}}

ANALYSIS GUIDELINES:
1. AI Score (0-100): Overall investment quality score based on all factors
2. Confidence (0-100): Your confidence level in this analysis
3. Estimated Value: Fair market value estimation
4. Value Range: Conservative low and high estimates
5. Factors: Analyze at least 5 key factors:
   - Location Score (consider area, accessibility, neighborhood)
   - Market Trends (current market conditions, demand/supply)
   - Property Condition (age, maintenance, features)
   - Rental Yield Potential (income generation capability)
   - Economic Indicators (local economy, employment, growth)
6. Market Comparisons: Provide 3 comparison categories:
   - Similar Properties (same type/area)
   - Neighborhood Average
   - City/Regional Average
7. Price History: Generate 6 historical data points showing price trends
8. Risk Factors: Identify 3-5 potential risks with severity levels
9. Opportunities: List 4-6 growth opportunities
10. Recommendations: Provide 3-5 actionable investment recommendations

Remember to respond ONLY with valid JSON, no additional text or explanation."""

    return prompt


def parse_ai_response(response_text):
    """
    Parse and validate AI model response
    
    Args:
        response_text: Raw response from AI model
        
    Returns:
        dict: Parsed and validated valuation data
    """
    import json
    import re
    
    # Try to extract JSON from response
    # Sometimes AI models wrap JSON in markdown code blocks
    json_match = re.search(r'```json\s*(.*?)\s*```', response_text, re.DOTALL)
    if json_match:
        json_str = json_match.group(1)
    else:
        # Try to find JSON object
        json_match = re.search(r'\{.*\}', response_text, re.DOTALL)
        if json_match:
            json_str = json_match.group(0)
        else:
            json_str = response_text
    
    try:
        data = json.loads(json_str)
        
        # Validate required fields
        required_fields = [
            'ai_score', 'confidence', 'estimated_value', 'value_range',
            'factors', 'market_comparisons', 'price_history', 
            'risk_factors', 'opportunities', 'recommendations'
        ]
        
        for field in required_fields:
            if field not in data:
                raise ValueError(f"Missing required field: {field}")
        
        return data
    except json.JSONDecodeError as e:
        raise ValueError(f"Invalid JSON response from AI: {e}")
    except Exception as e:
        raise ValueError(f"Error parsing AI response: {e}")

