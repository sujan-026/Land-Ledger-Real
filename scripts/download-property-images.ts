import { createWriteStream, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import pool from '../lib/database';
import https from 'https';
import http from 'http';
import { URL } from 'url';

async function downloadImage(url: string, filePath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    try {
      const parsedUrl = new URL(url);
      const client = parsedUrl.protocol === 'https:' ? https : http;
      
      const writeStream = createWriteStream(filePath);
      
      const request = client.get(url, (response) => {
        // Handle redirects
        if (response.statusCode === 301 || response.statusCode === 302 || response.statusCode === 307 || response.statusCode === 308) {
          writeStream.close();
          const redirectUrl = response.headers.location;
          if (redirectUrl) {
            // Handle relative redirects
            const absoluteUrl = redirectUrl.startsWith('http') 
              ? redirectUrl 
              : `${parsedUrl.protocol}//${parsedUrl.host}${redirectUrl}`;
            return downloadImage(absoluteUrl, filePath).then(resolve).catch(reject);
          }
        }
        
        if (!response.statusCode || (response.statusCode < 200 || response.statusCode >= 300)) {
          writeStream.close();
          reject(new Error(`Failed to download ${url}: ${response.statusCode || 'Unknown error'}`));
          return;
        }
        
        response.pipe(writeStream);
        
        writeStream.on('finish', () => {
          writeStream.close();
          resolve();
        });
        
        writeStream.on('error', (err: Error) => {
          writeStream.close();
          reject(err);
        });
      });
      
      request.on('error', (err: Error) => {
        writeStream.close();
        reject(err);
      });
      
      request.setTimeout(30000, () => {
        request.destroy();
        writeStream.close();
        reject(new Error(`Timeout downloading ${url}`));
      });
      
    } catch (error: any) {
      reject(new Error(`Failed to download ${url}: ${error.message}`));
    }
  });
}

async function processPropertyImages() {
  const publicDir = join(process.cwd(), 'public');
  const propertiesDir = join(publicDir, 'properties');
  
  // Ensure directories exist
  if (!existsSync(publicDir)) {
    mkdirSync(publicDir, { recursive: true });
  }
  if (!existsSync(propertiesDir)) {
    mkdirSync(propertiesDir, { recursive: true });
  }
  
  console.log('📖 Fetching properties from database...');
  
  // Connect to database
  const client = await pool.connect();
  
  try {
    // Fetch all properties with images
    const result = await client.query(`
      SELECT id, title, images 
      FROM properties 
      WHERE images IS NOT NULL AND array_length(images, 1) > 0
      ORDER BY created_at DESC
    `);
    
    console.log(`✅ Found ${result.rows.length} properties with images to process`);
    
    let successCount = 0;
    let errorCount = 0;
    let totalImagesDownloaded = 0;
    let skippedCount = 0;
    
    for (const property of result.rows) {
      try {
        const propertyId = property.id;
        const imageUrls = property.images || [];
        
        if (!Array.isArray(imageUrls) || imageUrls.length === 0) {
          console.log(`ℹ️  No images for property ${property.title} (${propertyId}), skipping`);
          skippedCount++;
          continue;
        }
        
        // Check if images are already local paths
        const firstImage = imageUrls[0];
        if (typeof firstImage === 'string' && firstImage.startsWith('/properties/')) {
          console.log(`ℹ️  Property ${property.title} already has local images, skipping`);
          skippedCount++;
          continue;
        }
        
        // Create property directory
        const propertyDir = join(propertiesDir, propertyId);
        if (!existsSync(propertyDir)) {
          mkdirSync(propertyDir, { recursive: true });
        }
        
        // Download each image
        const localImagePaths: string[] = [];
        for (let i = 0; i < imageUrls.length; i++) {
          const imageUrl = String(imageUrls[i]).trim();
          if (!imageUrl || !imageUrl.startsWith('http')) {
            console.warn(`  ⚠️  Invalid image URL for property ${propertyId}: ${imageUrl}`);
            continue;
          }
          
          try {
            // Get file extension from URL or default to jpg
            let extension = '.jpg';
            try {
              const urlPath = new URL(imageUrl).pathname;
              const match = urlPath.match(/\.(jpg|jpeg|png|gif|webp)$/i);
              if (match) {
                extension = match[0];
              }
            } catch (e) {
              // Use default extension
            }
            
            const fileName = `image-${i + 1}${extension}`;
            const filePath = join(propertyDir, fileName);
            
            // Skip if file already exists
            if (existsSync(filePath)) {
              console.log(`  ℹ️  Image ${i + 1}/${imageUrls.length} already exists for property ${propertyId}, skipping download`);
              const relativePath = `/properties/${propertyId}/${fileName}`;
              localImagePaths.push(relativePath);
              continue;
            }
            
            console.log(`  📥 Downloading image ${i + 1}/${imageUrls.length} for property ${property.title}...`);
            await downloadImage(imageUrl, filePath);
            
            // Store relative path from public directory
            const relativePath = `/properties/${propertyId}/${fileName}`;
            localImagePaths.push(relativePath);
            totalImagesDownloaded++;
            
          } catch (error: any) {
            console.error(`  ❌ Failed to download image ${i + 1} for property ${property.title}:`, error.message);
            // Continue with other images
          }
        }
        
        if (localImagePaths.length > 0) {
          // Update database with local paths
          const updateQuery = `
            UPDATE properties 
            SET images = $1 
            WHERE id = $2
            RETURNING id, title
          `;
          
          const updateResult = await client.query(updateQuery, [localImagePaths, propertyId]);
          
          if (updateResult.rows.length > 0) {
            console.log(`✅ Updated property: ${updateResult.rows[0].title} (ID: ${updateResult.rows[0].id}) - ${localImagePaths.length} images`);
            successCount++;
          }
        } else {
          console.warn(`⚠️  No images downloaded for property ${property.title}`);
          errorCount++;
        }
        
      } catch (error: any) {
        console.error(`❌ Error processing property ${property.title}:`, error.message);
        errorCount++;
      }
    }
    
    console.log('\n📊 Processing Summary:');
    console.log(`   ✅ Successfully processed: ${successCount}`);
    console.log(`   ⏭️  Skipped (already local): ${skippedCount}`);
    console.log(`   ❌ Failed: ${errorCount}`);
    console.log(`   🖼️  Total images downloaded: ${totalImagesDownloaded}`);
    console.log(`   📝 Total properties processed: ${result.rows.length}`);
    
  } catch (error: any) {
    console.error('❌ Error fetching properties:', error.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// Run the script
processPropertyImages().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

