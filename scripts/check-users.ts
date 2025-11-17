/**
 * Script to check users in the database
 * 
 * Usage: npx tsx scripts/check-users.ts
 */

import { query } from '../lib/database';

async function checkUsers() {
  try {
    console.log('🔍 Checking users in database...\n');
    
    // Get all users
    const result = await query(
      `SELECT 
        id, 
        email, 
        name, 
        is_admin, 
        user_role,
        kyc_status,
        password_hash IS NOT NULL as has_password
      FROM "user"
      ORDER BY is_admin DESC, email`
    );
    
    console.log(`Found ${result.rows.length} user(s):\n`);
    
    result.rows.forEach((user, index) => {
      console.log(`${index + 1}. ${user.email}`);
      console.log(`   Name: ${user.name}`);
      console.log(`   Role: ${user.user_role || 'buyer'}`);
      console.log(`   Admin: ${user.is_admin ? '✅ YES' : '❌ No'}`);
      console.log(`   KYC Status: ${user.kyc_status}`);
      console.log(`   Has Password: ${user.has_password ? '✅ YES' : '❌ NO'}`);
      console.log('');
    });
    
    console.log('\n📝 Default password for all users: "password123"\n');
    
    // Find admin users
    const adminUsers = result.rows.filter(u => u.is_admin);
    if (adminUsers.length > 0) {
      console.log('👑 ADMIN LOGIN:');
      adminUsers.forEach(admin => {
        console.log(`   Email: ${admin.email}`);
        console.log(`   Password: password123`);
      });
      console.log('');
    }
    
    // Find normal users
    const normalUsers = result.rows.filter(u => !u.is_admin);
    if (normalUsers.length > 0) {
      console.log('👤 NORMAL USER LOGIN (first user):');
      const firstUser = normalUsers[0];
      console.log(`   Email: ${firstUser.email}`);
      console.log(`   Password: password123`);
      console.log('');
    }
    
  } catch (error) {
    console.error('❌ Error checking users:', error);
    throw error;
  }
}

// Run the script
checkUsers()
  .then(() => {
    console.log('✨ Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Failed:', error);
    process.exit(1);
  });

