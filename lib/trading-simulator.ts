/**
 * Trading Simulation Service
 * Core logic for simulating realistic trading activity with bot traders
 */

import { query, getClient } from './database'
import { generateBotTrade, determineUserOrderOutcome } from './llm-trading'

interface SimulatedTrader {
  id: string
  name: string
  walletAddress: string
  tradingStyle: 'aggressive' | 'conservative' | 'balanced'
  winRate: number
  totalTrades: number
}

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

interface UserOrder {
  id: string
  userId: string
  propertyId: string
  type: 'buy' | 'sell'
  tokens: number
  pricePerToken: number
  totalValue: number
  status: string
  createdAt: Date
}

interface SimulationResult {
  sessionId: string
  status: 'completed' | 'failed'
  totalBotTrades: number
  totalUserOrdersFilled: number
  totalUserOrdersRejected: number
  botTrades: any[]
  userOrderOutcomes: any[]
  duration: number
}

// In-memory session tracking to prevent concurrent simulations
let activeSimulation: string | null = null

/**
 * Main function to simulate a trading session
 */
export async function simulateTradingSession(
  adminUserId: string,
  propertyIds: string[],
  durationSeconds: number = 18
): Promise<SimulationResult> {
  const startTime = Date.now()

  // Prevent concurrent simulations
  if (activeSimulation) {
    throw new Error('A trading simulation is already running. Please wait for it to complete.')
  }

  const client = await getClient()
  
  try {
    await client.query('BEGIN')
    
    // Create trading session
    const sessionResult = await client.query(
      `INSERT INTO trading_sessions (
        started_by_admin_id,
        duration_seconds,
        status,
        properties_traded
      ) VALUES ($1, $2, $3, $4)
      RETURNING id`,
      [adminUserId, durationSeconds, 'running', propertyIds]
    )
    
    const sessionId = sessionResult.rows[0].id
    activeSimulation = sessionId
    
    console.log(`[Trading Simulation] Started session ${sessionId}`)
    
    // Fetch properties
    const properties = await fetchProperties(client, propertyIds)
    
    if (properties.length === 0) {
      throw new Error('No properties found for simulation')
    }
    
    // Fetch simulated traders (3-5 random traders)
    const traders = await fetchRandomTraders(client, 4)
    
    if (traders.length === 0) {
      throw new Error('No simulated traders available')
    }
    
    // Fetch open user orders for these properties
    const userOrders = await fetchOpenUserOrders(client, propertyIds)
    
    console.log(`[Trading Simulation] Found ${userOrders.length} open user orders`)
    
    // Calculate market context
    const marketContext = calculateMarketContext(userOrders, properties)
    
    // Generate bot trades (2-3 trades per property)
    const botTrades: any[] = []
    const tradeInterval = (durationSeconds * 1000) / (properties.length * 3) // Spread trades over time
    
    for (let i = 0; i < properties.length * 3; i++) {
      const property = properties[i % properties.length]
      const trader = traders[i % traders.length]
      
      try {
        console.log(`[Trading Simulation] Generating bot trade ${i + 1}...`)
        
        // Generate bot trade using LLM
        const botTradeDecision = await generateBotTrade(
          {
            id: property.id,
            title: property.title,
            location: property.location,
            totalValue: Number(property.totalValue),
            tokenPrice: Number(property.tokenPrice),
            totalTokens: Number(property.totalTokens),
            availableTokens: Number(property.availableTokens),
            expectedYield: Number(property.expectedYield),
            propertyType: property.propertyType
          },
          {
            id: trader.id,
            name: trader.name,
            tradingStyle: trader.tradingStyle,
            winRate: Number(trader.winRate)
          },
          marketContext
        )
        
        // Insert simulated trade
        const tradeResult = await client.query(
          `INSERT INTO simulated_trades (
            session_id,
            trader_id,
            property_id,
            type,
            tokens,
            price_per_token,
            total_value,
            llm_reasoning
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING id`,
          [
            sessionId,
            trader.id,
            property.id,
            botTradeDecision.type,
            botTradeDecision.tokens,
            botTradeDecision.pricePerToken,
            botTradeDecision.tokens * botTradeDecision.pricePerToken,
            botTradeDecision.reasoning
          ]
        )
        
        botTrades.push({
          id: tradeResult.rows[0].id,
          traderId: trader.id,
          traderName: trader.name,
          propertyId: property.id,
          type: botTradeDecision.type,
          tokens: botTradeDecision.tokens,
          pricePerToken: botTradeDecision.pricePerToken,
          reasoning: botTradeDecision.reasoning
        })
        
        console.log(`[Trading Simulation] Bot trade created: ${trader.name} ${botTradeDecision.type} ${botTradeDecision.tokens} tokens`)
        
        // Small delay to spread trades over time (simulate realistic trading)
        if (i < properties.length * 3 - 1) {
          await sleep(Math.random() * 500 + 500) // 500-1000ms between trades
        }
      } catch (error) {
        console.error(`[Trading Simulation] Error generating bot trade:`, error)
        // Continue with other trades
      }
    }
    
    // Process user orders - determine outcomes using LLM
    const userOrderOutcomes: any[] = []
    let filledCount = 0
    let rejectedCount = 0
    
    for (const order of userOrders) {
      try {
        const property = properties.find(p => p.id === order.propertyId)
        if (!property) continue
        
        console.log(`[Trading Simulation] Processing user order ${order.id}...`)
        
        // Get relevant bot trades for this property
        const relevantBotTrades = botTrades
          .filter(t => t.propertyId === order.propertyId)
          .slice(-5) // Last 5 trades
        
        // Determine outcome using LLM
        const outcome = await determineUserOrderOutcome(
          {
            id: order.id,
            userId: order.userId,
            propertyId: order.propertyId,
            type: order.type,
            tokens: Number(order.tokens),
            pricePerToken: Number(order.pricePerToken),
            totalValue: Number(order.totalValue)
          },
          {
            id: property.id,
            title: property.title,
            location: property.location,
            totalValue: Number(property.totalValue),
            tokenPrice: Number(property.tokenPrice),
            totalTokens: Number(property.totalTokens),
            availableTokens: Number(property.availableTokens),
            expectedYield: Number(property.expectedYield),
            propertyType: property.propertyType
          },
          relevantBotTrades,
          marketContext
        )
        
        console.log(`[Trading Simulation] Order ${order.id}: ${outcome.filled ? 'FILLED' : 'REJECTED'}`)
        
        if (outcome.filled) {
          // Update order status to filled
          await client.query(
            `UPDATE trade_orders 
             SET status = 'filled', updated_at = NOW() 
             WHERE id = $1`,
            [order.id]
          )
          
          // Create transaction record
          await client.query(
            `INSERT INTO transactions (
              user_id,
              property_id,
              type,
              tokens,
              price,
              status,
              tx_hash,
              confirmation_status
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              order.userId,
              order.propertyId,
              order.type,
              order.tokens,
              order.pricePerToken,
              'completed',
              `0xSIM${Date.now()}${Math.random().toString(36).substring(7)}`, // Simulated tx hash
              'confirmed'
            ]
          )
          
          // Update or create investment record if buy order
          if (order.type === 'buy') {
            await client.query(
              `INSERT INTO investments (
                user_id,
                property_id,
                tokens_owned,
                purchase_price,
                current_value,
                purchase_date
              ) VALUES ($1, $2, $3, $4, $5, NOW())
              ON CONFLICT (user_id, property_id) 
              DO UPDATE SET 
                tokens_owned = investments.tokens_owned + $3,
                current_value = investments.current_value + $5,
                updated_at = NOW()`,
              [
                order.userId,
                order.propertyId,
                order.tokens,
                order.totalValue,
                order.totalValue
              ]
            )
          } else if (order.type === 'sell') {
            // Reduce tokens owned
            await client.query(
              `UPDATE investments 
               SET tokens_owned = GREATEST(0, tokens_owned - $1),
                   updated_at = NOW()
               WHERE user_id = $2 AND property_id = $3`,
              [order.tokens, order.userId, order.propertyId]
            )
          }
          
          filledCount++
        } else {
          // Update order status to cancelled (rejected)
          await client.query(
            `UPDATE trade_orders 
             SET status = 'cancelled', updated_at = NOW() 
             WHERE id = $1`,
            [order.id]
          )
          
          rejectedCount++
        }
        
        userOrderOutcomes.push({
          orderId: order.id,
          userId: order.userId,
          propertyId: order.propertyId,
          type: order.type,
          filled: outcome.filled,
          reasoning: outcome.reasoning
        })
      } catch (error) {
        console.error(`[Trading Simulation] Error processing user order ${order.id}:`, error)
        rejectedCount++
        
        // Mark as cancelled on error
        await client.query(
          `UPDATE trade_orders 
           SET status = 'cancelled', updated_at = NOW() 
           WHERE id = $1`,
          [order.id]
        )
      }
    }
    
    // Update trading session
    const duration = Math.round((Date.now() - startTime) / 1000)
    await client.query(
      `UPDATE trading_sessions 
       SET status = 'completed',
           end_time = NOW(),
           total_bot_trades = $1,
           total_user_orders_filled = $2,
           total_user_orders_rejected = $3,
           outcome_summary = $4,
           updated_at = NOW()
       WHERE id = $5`,
      [
        botTrades.length,
        filledCount,
        rejectedCount,
        JSON.stringify({
          botTrades: botTrades.length,
          userOrdersFilled: filledCount,
          userOrdersRejected: rejectedCount,
          properties: propertyIds,
          duration
        }),
        sessionId
      ]
    )
    
    await client.query('COMMIT')
    
    console.log(`[Trading Simulation] Session ${sessionId} completed in ${duration}s`)
    console.log(`[Trading Simulation] Bot trades: ${botTrades.length}, User orders filled: ${filledCount}, rejected: ${rejectedCount}`)
    
    return {
      sessionId,
      status: 'completed',
      totalBotTrades: botTrades.length,
      totalUserOrdersFilled: filledCount,
      totalUserOrdersRejected: rejectedCount,
      botTrades,
      userOrderOutcomes,
      duration
    }
    
  } catch (error) {
    await client.query('ROLLBACK')
    console.error('[Trading Simulation] Error:', error)
    
    // Mark session as failed if it was created
    if (activeSimulation) {
      try {
        await query(
          `UPDATE trading_sessions 
           SET status = 'failed', 
               end_time = NOW(),
               outcome_summary = $1,
               updated_at = NOW()
           WHERE id = $2`,
          [JSON.stringify({ error: String(error) }), activeSimulation]
        )
      } catch (e) {
        console.error('[Trading Simulation] Error updating failed session:', e)
      }
    }
    
    throw error
  } finally {
    client.release()
    activeSimulation = null
  }
}

/**
 * Get current simulation status
 */
export async function getSimulationStatus(sessionId: string) {
  const result = await query(
    `SELECT 
      ts.id,
      ts.started_by_admin_id,
      ts.start_time,
      ts.end_time,
      ts.duration_seconds,
      ts.status,
      ts.properties_traded,
      ts.total_bot_trades,
      ts.total_user_orders_filled,
      ts.total_user_orders_rejected,
      ts.outcome_summary,
      u.name as admin_name
     FROM trading_sessions ts
     LEFT JOIN "user" u ON ts.started_by_admin_id = u.id
     WHERE ts.id = $1`,
    [sessionId]
  )
  
  if (result.rows.length === 0) {
    return null
  }
  
  const session = result.rows[0]
  
  // Fetch bot trades
  const tradesResult = await query(
    `SELECT 
      st.id,
      st.type,
      st.tokens,
      st.price_per_token,
      st.total_value,
      st.executed_at,
      st.llm_reasoning,
      str.name as trader_name,
      p.title as property_title
     FROM simulated_trades st
     JOIN simulated_traders str ON st.trader_id = str.id
     JOIN properties p ON st.property_id = p.id
     WHERE st.session_id = $1
     ORDER BY st.executed_at ASC`,
    [sessionId]
  )
  
  return {
    id: session.id,
    adminName: session.admin_name,
    startTime: session.start_time,
    endTime: session.end_time,
    durationSeconds: session.duration_seconds,
    status: session.status,
    propertiesTraded: session.properties_traded,
    totalBotTrades: session.total_bot_trades,
    totalUserOrdersFilled: session.total_user_orders_filled,
    totalUserOrdersRejected: session.total_user_orders_rejected,
    outcomeSummary: session.outcome_summary,
    botTrades: tradesResult.rows
  }
}

/**
 * Check if a simulation is currently running
 */
export function isSimulationRunning(): boolean {
  return activeSimulation !== null
}

/**
 * Get active simulation ID
 */
export function getActiveSimulationId(): string | null {
  return activeSimulation
}

// Helper functions

async function fetchProperties(client: any, propertyIds: string[]) {
  const result = await client.query(
    `SELECT 
      id,
      title,
      location,
      total_value,
      token_price,
      total_tokens,
      available_tokens,
      expected_yield,
      property_type
     FROM properties
     WHERE id = ANY($1)`,
    [propertyIds]
  )
  
  return result.rows
}

async function fetchRandomTraders(client: any, count: number) {
  const result = await client.query(
    `SELECT 
      id,
      name,
      wallet_address,
      trading_style,
      win_rate,
      total_trades
     FROM simulated_traders
     ORDER BY RANDOM()
     LIMIT $1`,
    [count]
  )
  
  return result.rows
}

async function fetchOpenUserOrders(client: any, propertyIds: string[]) {
  const result = await client.query(
    `SELECT 
      id,
      user_id,
      property_id,
      type,
      tokens,
      price_per_token,
      total_value,
      status,
      created_at
     FROM trade_orders
     WHERE property_id = ANY($1) 
       AND status = 'open'
     ORDER BY created_at ASC`,
    [propertyIds]
  )
  
  return result.rows
}

function calculateMarketContext(userOrders: any[], properties: any[]) {
  const buyOrders = userOrders.filter(o => o.type === 'buy').length
  const sellOrders = userOrders.filter(o => o.type === 'sell').length
  
  const averagePrice = properties.length > 0
    ? properties.reduce((sum, p) => sum + Number(p.token_price), 0) / properties.length
    : 0
  
  let marketSentiment: 'bullish' | 'bearish' | 'neutral' = 'neutral'
  if (buyOrders > sellOrders * 1.5) {
    marketSentiment = 'bullish'
  } else if (sellOrders > buyOrders * 1.5) {
    marketSentiment = 'bearish'
  }
  
  return {
    totalOrders: userOrders.length,
    buyOrders,
    sellOrders,
    averagePrice,
    marketSentiment
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms))
}
