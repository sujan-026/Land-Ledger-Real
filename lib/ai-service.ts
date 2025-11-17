/**
 * AI Service Helper Functions
 * Calls the Python Flask AI service for property valuation
 */

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

export interface ValuationData {
  ai_score: number;
  confidence: number;
  estimated_value: number;
  value_range: {
    low: number;
    high: number;
  };
  factors: Array<{
    name: string;
    score: number;
    weight: number;
    impact: string;
  }>;
  market_comparisons: Array<{
    type: string;
    avgPrice: number;
    count: number;
  }>;
  price_history: Array<{
    month: string;
    price: number;
  }>;
  risk_factors: Array<{
    risk: string;
    level: string;
    description: string;
  }>;
  opportunities: string[];
  recommendations: string[];
}

export interface GenerateValuationResponse {
  success: boolean;
  valuation_id?: string;
  data?: ValuationData;
  error?: string;
  cached?: boolean;
}

/**
 * Check if AI service is available
 */
export async function checkAIServiceHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/health`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (!response.ok) return false;
    
    const data = await response.json();
    return data.status === 'ok' || data.ollama_connected === true;
  } catch (error) {
    console.error('AI service health check failed:', error);
    return false;
  }
}

/**
 * Generate property valuation via AI service
 * 
 * @param propertyId - Property UUID
 * @param force - Force regeneration even if exists
 * @returns Valuation data
 */
export async function generateValuation(
  propertyId: string,
  force: boolean = false
): Promise<GenerateValuationResponse> {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ property_id: propertyId, force }),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || `AI service returned ${response.status}`);
    }
    
    return await response.json();
  } catch (error) {
    console.error('Error calling AI service:', error);
    throw error;
  }
}

/**
 * Get existing valuation from AI service
 * 
 * @param propertyId - Property UUID
 * @returns Valuation data if exists
 */
export async function getValuationFromService(
  propertyId: string
): Promise<ValuationData | null> {
  try {
    const response = await fetch(`${AI_SERVICE_URL}/valuation/${propertyId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' },
    });
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      throw new Error(`AI service returned ${response.status}`);
    }
    
    const result = await response.json();
    return result.data || null;
  } catch (error) {
    console.error('Error fetching valuation from service:', error);
    return null;
  }
}

/**
 * Trigger valuation generation (non-blocking)
 * Used for automatic triggers (create/update property)
 * 
 * @param propertyId - Property UUID
 * @param force - Force regeneration
 */
export async function triggerValuationAsync(
  propertyId: string,
  force: boolean = false
): Promise<void> {
  // Fire and forget - don't wait for result
  generateValuation(propertyId, force).catch(error => {
    console.error(`Background valuation generation failed for ${propertyId}:`, error);
  });
}

