/**
 * Script to test password verification
 * 
 * Usage: npx tsx scripts/test-password.ts
 */

import { query } from '../lib/database';
import { comparePassword } from '../lib/password';

async function testPassword() {
  try {
    const email = 'sujanvarsha8@gmail.com';
    const password = '123456';
    
    console.log(`🔐 Testing login for: ${email}`);
    console.log(`   Password: ${password}\n`);
    
    // Fetch user
    const result = await query(
      'SELECT id, email, password_hash FROM "user" WHERE email = $1',
      [email]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ User not found!');
      return;
    }
    
    const user = result.rows[0];
    console.log(`✅ User found: ${user.email}`);
    console.log(`   User ID: ${user.id}`);
    console.log(`   Password Hash: ${user.password_hash ? user.password_hash.substring(0, 20) + '...' : 'NULL'}\n`);
    
    if (!user.password_hash) {
      console.log('❌ Password hash is NULL!');
      return;
    }
    
    // Test password comparison
    console.log('🔍 Testing password comparison...');
    const isValid = await comparePassword(password, user.password_hash);
    
    console.log(`\n${isValid ? '✅ PASSWORD MATCH!' : '❌ PASSWORD MISMATCH!'}`);
    console.log(`   Result: ${isValid}\n`);
    
    if (isValid) {
      console.log('🎉 Login should work with these credentials!');
    } else {
      console.log('⚠️  Password does not match. The stored hash might be incorrect.');
    }
    
  } catch (error) {
    console.error('❌ Error testing password:', error);
    throw error;
  }
}

// Run the script
testPassword()
  .then(() => {
    console.log('\n✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed:', error);
    process.exit(1);
  });

