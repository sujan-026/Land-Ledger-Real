import { parse } from 'csv-parse/sync';
import { readFileSync } from 'fs';
import { join } from 'path';
import pool from '../lib/database';

interface PropertyRow {
  title: string;
  description?: string;
  location: string;
  images?: string; // Comma-separated URLs
  total_value?: string;
  token_price?: string;
  total_tokens?: string;
  available_tokens?: string;
  expected_yield?: string;
  property_type?: 'residential' | 'commercial' | 'industrial';
  status?: 'active' | 'sold_out' | 'coming_soon';
  features?: string; // Comma-separated features
  seller_address?: string;
  owner_id?: string; // UUID of owner (optional)
}

async function importProperties() {
  const csvPath = join(process.cwd(), 'properties.csv');
  
  console.log('📖 Reading CSV file from:', csvPath);
  
  try {
    // Read CSV file
    const csvContent = readFileSync(csvPath, 'utf-8');
    
    // Parse CSV
    const records: PropertyRow[] = parse(csvContent, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
    });
    
    console.log(`✅ Found ${records.length} properties to import`);
    
    // Connect to database
    const client = await pool.connect();
    
    try {
      let successCount = 0;
      let errorCount = 0;
      
      for (const record of records) {
        try {
          // Parse images array (comma-separated)
          const images = record.images 
            ? record.images.split(',').map(img => img.trim()).filter(img => img.length > 0)
            : [];
          
          // Parse features array (comma-separated)
          const features = record.features
            ? record.features.split(',').map(f => f.trim()).filter(f => f.length > 0)
            : [];
          
          // Convert numeric values
          const totalValue = record.total_value ? parseFloat(record.total_value) : 0;
          const tokenPrice = record.token_price ? parseFloat(record.token_price) : 0;
          const totalTokens = record.total_tokens ? parseFloat(record.total_tokens) : 0;
          const availableTokens = record.available_tokens 
            ? parseFloat(record.available_tokens) 
            : totalTokens; // Default to total_tokens if not specified
          const expectedYield = record.expected_yield ? parseFloat(record.expected_yield) : 0;
          
          // Validate property_type
          const propertyType = record.property_type || 'residential';
          if (!['residential', 'commercial', 'industrial'].includes(propertyType)) {
            throw new Error(`Invalid property_type: ${propertyType}`);
          }
          
          // Validate status
          const status = record.status || 'coming_soon';
          if (!['active', 'sold_out', 'coming_soon'].includes(status)) {
            throw new Error(`Invalid status: ${status}`);
          }
          
          // Insert property
          const insertQuery = `
            INSERT INTO properties (
              title,
              description,
              location,
              images,
              total_value,
              token_price,
              total_tokens,
              available_tokens,
              expected_yield,
              property_type,
              status,
              features,
              seller_address,
              owner_id
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)
            RETURNING id, title
          `;
          
          const values = [
            record.title,
            record.description || null,
            record.location,
            images.length > 0 ? images : null,
            totalValue,
            tokenPrice,
            totalTokens,
            availableTokens,
            expectedYield,
            propertyType,
            status,
            features.length > 0 ? features : null,
            record.seller_address || null,
            record.owner_id || null,
          ];
          
          const result = await client.query(insertQuery, values);
          console.log(`✅ Imported: ${result.rows[0].title} (ID: ${result.rows[0].id})`);
          successCount++;
          
        } catch (error: any) {
          console.error(`❌ Error importing property "${record.title}":`, error.message);
          errorCount++;
        }
      }
      
      console.log('\n📊 Import Summary:');
      console.log(`   ✅ Successfully imported: ${successCount}`);
      console.log(`   ❌ Failed: ${errorCount}`);
      console.log(`   📝 Total processed: ${records.length}`);
      
    } finally {
      client.release();
    }
    
  } catch (error: any) {
    console.error('❌ Error reading or parsing CSV:', error.message);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

// Run the import
importProperties().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

