/**
 * Script to set passwords for existing users without password_hash
 * 
 * Usage: npx ts-node scripts/set-user-passwords.ts
 */

import { query } from '../lib/database';
import { hashPassword } from '../lib/password';

async function setUserPasswords() {
  try {
    console.log('🔍 Checking for users without password hashes...\n');
    
    // Find users without password_hash
    const usersResult = await query(
      'SELECT id, email, name FROM "user" WHERE password_hash IS NULL'
    );
    
    if (usersResult.rows.length === 0) {
      console.log('✅ All users have password hashes!');
      return;
    }
    
    console.log(`Found ${usersResult.rows.length} user(s) without password hash:\n`);
    
    // Set a default password for each user
    const defaultPassword = 'password123'; // Users should change this after login
    const hashedPassword = await hashPassword(defaultPassword);
    
    for (const user of usersResult.rows) {
      await query(
        'UPDATE "user" SET password_hash = $1 WHERE id = $2',
        [hashedPassword, user.id]
      );
      
      console.log(`✅ Updated password for: ${user.email} (${user.name})`);
    }
    
    console.log(`\n🎉 Successfully updated ${usersResult.rows.length} user(s)`);
    console.log(`\n⚠️  DEFAULT PASSWORD: "${defaultPassword}"`);
    console.log('   Users should change their password after logging in!\n');
    
  } catch (error) {
    console.error('❌ Error setting passwords:', error);
    throw error;
  }
}

// Run the script
setUserPasswords()
  .then(() => {
    console.log('✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed:', error);
    process.exit(1);
  });

