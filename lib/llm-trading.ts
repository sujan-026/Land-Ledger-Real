/**
 * LLM Trading Service
 * Interfaces with AI service to generate realistic bot trading decisions
 * and determine user order outcomes
 */

import axios from 'axios'

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001'

interface Property {
  id: string
  title: string
  location: string
  totalValue: number
  tokenPrice: number
  totalTokens: number
  availableTokens: number
  expectedYield: number
  propertyType: string
}

interface BotTrader {
  id: string
  name: string
  tradingStyle: 'aggressive' | 'conservative' | 'balanced'
  winRate: number
}

interface UserOrder {
  id: string
  userId: string
  propertyId: string
  type: 'buy' | 'sell'
  tokens: number
  pricePerToken: number
  totalValue: number
}

interface BotTrade {
  type: 'buy' | 'sell'
  tokens: number
  pricePerToken: number
  reasoning: string
}

interface MarketContext {
  totalOrders: number
  buyOrders: number
  sellOrders: number
  averagePrice: number
  marketSentiment: 'bullish' | 'bearish' | 'neutral'
}

/**
 * Generate a bot trading decision using LLM
 */
export async function generateBotTrade(
  property: Property,
  botTrader: BotTrader,
  marketContext: MarketContext
): Promise<BotTrade> {
  try {
    // Create prompt for LLM
    const prompt = `You are ${botTrader.name}, a ${botTrader.tradingStyle} crypto property trader with a ${botTrader.winRate}% win rate.

Property Details:
- Name: ${property.title}
- Location: ${property.location}
- Current Token Price: $${property.tokenPrice}
- Available Tokens: ${property.availableTokens}
- Expected Yield: ${property.expectedYield}%
- Total Value: $${property.totalValue}

Market Context:
- Total Orders: ${marketContext.totalOrders}
- Buy Orders: ${marketContext.buyOrders}
- Sell Orders: ${marketContext.sellOrders}
- Average Price: $${marketContext.averagePrice}
- Sentiment: ${marketContext.marketSentiment}

Based on your ${botTrader.tradingStyle} trading style, decide whether to BUY or SELL tokens of this property.

Respond ONLY in this exact JSON format (no markdown, no code blocks):
{
  "action": "buy" or "sell",
  "tokens": number between 1 and 100,
  "price": number (slightly above or below market price),
  "reasoning": "brief explanation in 10-15 words"
}`

    // Call Ollama directly (bypassing Flask for speed)
    const response = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'gemma3n:e4b',
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.8,
          top_p: 0.9,
          num_predict: 256,
        }
      },
      { timeout: 30000 }
    )

    const aiResponse = response.data.response || ''
    
    // Parse LLM response
    const parsed = parseTradeDecision(aiResponse, property.tokenPrice)
    
    return {
      type: parsed.action,
      tokens: parsed.tokens,
      pricePerToken: parsed.price,
      reasoning: parsed.reasoning
    }
  } catch (error) {
    console.error('Error generating bot trade with LLM:', error)
    
    // Fallback: Generate random trade based on trading style
    return generateFallbackBotTrade(property, botTrader)
  }
}

/**
 * Determine if a user's order should be filled using LLM
 */
export async function determineUserOrderOutcome(
  userOrder: UserOrder,
  property: Property,
  botTrades: Array<BotTrade & { traderId: string; traderName: string }>,
  marketContext: MarketContext
): Promise<{ filled: boolean; reasoning: string }> {
  try {
    // Create prompt for LLM
    const prompt = `You are a market simulation engine determining if a user's trade order should be filled.

User Order:
- Type: ${userOrder.type.toUpperCase()}
- Tokens: ${userOrder.tokens}
- Price per Token: $${userOrder.pricePerToken}
- Total Value: $${userOrder.totalValue}

Property Details:
- Name: ${property.title}
- Current Token Price: $${property.tokenPrice}
- Available Tokens: ${property.availableTokens}
- Expected Yield: ${property.expectedYield}%

Market Activity (Last ${botTrades.length} trades):
${botTrades.map((t, i) => `${i+1}. ${t.traderName}: ${t.type.toUpperCase()} ${t.tokens} tokens @ $${t.pricePerToken} - ${t.reasoning}`).join('\n')}

Market Context:
- Sentiment: ${marketContext.marketSentiment}
- Buy Orders: ${marketContext.buyOrders}
- Sell Orders: ${marketContext.sellOrders}
- Average Price: $${marketContext.averagePrice}

Based on market conditions, trading activity, and realistic market dynamics, should this user's ${userOrder.type} order be FILLED or REJECTED?

Consider:
- Price competitiveness (is their price reasonable?)
- Market liquidity (are there matching orders?)
- Timing (did they get in early enough?)
- Market momentum

Respond ONLY in this exact JSON format (no markdown, no code blocks):
{
  "decision": "filled" or "rejected",
  "reasoning": "brief explanation in 15-20 words"
}`

    // Call Ollama directly (bypassing Flask for speed)
    const response = await axios.post(
      'http://localhost:11434/api/generate',
      {
        model: 'gemma3n:e4b',
        prompt: prompt,
        stream: false,
        options: {
          temperature: 0.7,
          top_p: 0.9,
          num_predict: 256,
        }
      },
      { timeout: 30000 }
    )

    const aiResponse = response.data.response || ''
    
    // Parse LLM response
    const parsed = parseOutcomeDecision(aiResponse)
    
    return {
      filled: parsed.decision === 'filled',
      reasoning: parsed.reasoning
    }
  } catch (error) {
    console.error('Error determining user order outcome with LLM:', error)
    
    // Fallback: Random decision with 60% fill rate
    const filled = Math.random() < 0.6
    return {
      filled,
      reasoning: filled 
        ? 'Order matched with available market liquidity'
        : 'Insufficient matching orders at requested price point'
    }
  }
}

/**
 * Parse LLM trade decision response
 */
function parseTradeDecision(response: string, basePrice: number): {
  action: 'buy' | 'sell'
  tokens: number
  price: number
  reasoning: string
} {
  try {
    // Try to extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        action: parsed.action === 'sell' ? 'sell' : 'buy',
        tokens: Math.max(1, Math.min(100, Number(parsed.tokens) || 10)),
        price: Math.max(1, Number(parsed.price) || basePrice),
        reasoning: String(parsed.reasoning || 'Market analysis').substring(0, 100)
      }
    }
  } catch (e) {
    console.error('Error parsing trade decision:', e)
  }
  
  // Fallback parsing
  const isSell = response.toLowerCase().includes('sell')
  return {
    action: isSell ? 'sell' : 'buy',
    tokens: Math.floor(Math.random() * 50) + 10,
    price: basePrice * (0.95 + Math.random() * 0.1),
    reasoning: 'Market opportunity identified'
  }
}

/**
 * Parse LLM outcome decision response
 */
function parseOutcomeDecision(response: string): {
  decision: 'filled' | 'rejected'
  reasoning: string
} {
  try {
    // Try to extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      
      return {
        decision: parsed.decision === 'filled' ? 'filled' : 'rejected',
        reasoning: String(parsed.reasoning || 'Market conditions evaluated').substring(0, 150)
      }
    }
  } catch (e) {
    console.error('Error parsing outcome decision:', e)
  }
  
  // Fallback parsing
  const isFilled = response.toLowerCase().includes('filled') || 
                   response.toLowerCase().includes('accept') ||
                   response.toLowerCase().includes('match')
  
  return {
    decision: isFilled ? 'filled' : 'rejected',
    reasoning: isFilled 
      ? 'Order conditions met in current market'
      : 'Market conditions did not favor order execution'
  }
}

/**
 * Generate fallback bot trade when LLM fails
 */
function generateFallbackBotTrade(
  property: Property,
  botTrader: BotTrader
): BotTrade {
  // Determine action based on trading style
  let buyProbability = 0.5
  
  if (botTrader.tradingStyle === 'aggressive') {
    buyProbability = 0.6 // More likely to buy
  } else if (botTrader.tradingStyle === 'conservative') {
    buyProbability = 0.4 // More likely to sell/hold
  }
  
  const isBuy = Math.random() < buyProbability
  
  // Generate tokens based on trading style
  let tokens: number
  if (botTrader.tradingStyle === 'aggressive') {
    tokens = Math.floor(Math.random() * 80) + 20 // 20-100
  } else if (botTrader.tradingStyle === 'conservative') {
    tokens = Math.floor(Math.random() * 30) + 5 // 5-35
  } else {
    tokens = Math.floor(Math.random() * 50) + 10 // 10-60
  }
  
  // Generate price variance based on trading style
  let priceVariance: number
  if (botTrader.tradingStyle === 'aggressive') {
    priceVariance = 0.95 + Math.random() * 0.15 // ±5-10%
  } else if (botTrader.tradingStyle === 'conservative') {
    priceVariance = 0.98 + Math.random() * 0.04 // ±2%
  } else {
    priceVariance = 0.96 + Math.random() * 0.08 // ±4%
  }
  
  const price = property.tokenPrice * priceVariance
  
  return {
    type: isBuy ? 'buy' : 'sell',
    tokens: Math.min(tokens, property.availableTokens),
    pricePerToken: Math.round(price * 100) / 100,
    reasoning: `${botTrader.tradingStyle} strategy: ${isBuy ? 'accumulating' : 'taking profits'} on ${property.title}`
  }
}
