# Database Setup Summary

## What Was Created

I've created a complete PostgreSQL database setup for your LandLedger application. Here's what you have:

### 1. SQL Script: `database/create_tables.sql`
   - Creates all 7 required tables
   - Sets up indexes for performance
   - Creates triggers for auto-updating timestamps
   - Includes sample user data

### 2. Database Constants: `lib/db-constants.ts`
   - Centralized database configuration
   - Easy to update with your credentials
   - Supports environment variables

### 3. Updated Database Connection: `lib/database.ts`
   - Now uses the constants file
   - Includes connection pooling settings

### 4. Setup Script: `database/setup.sh`
   - Interactive script to run the SQL setup
   - Prompts for database credentials

### 5. Documentation: `database/README.md`
   - Complete setup instructions
   - Troubleshooting guide

## Tables Created

1. **user** - User accounts, profiles, KYC status, wallet addresses
2. **properties** - Property listings with tokenization details
3. **transactions** - Buy/sell blockchain transactions
4. **trade_orders** - Trade orders (buy/sell orders)
5. **kyc_documents** - KYC document uploads and status
6. **investments** - User investment portfolio
7. **wishlist** - User wishlist items

## Quick Start

### Step 1: Update Database Credentials

Edit `lib/db-constants.ts` and replace:
```typescript
PASSWORD: process.env.DB_PASSWORD || 'your_password_here', // REPLACE THIS
```

With your actual PostgreSQL password.

### Step 2: Run the SQL Script

**Option A: Using the setup script (easiest)**
```bash
cd database
./setup.sh
```

**Option B: Using psql directly**
```bash
psql -U postgres -d landledger -f database/create_tables.sql
```

**Option C: Copy-paste in psql**
```bash
psql -U postgres -d landledger
# Then copy and paste the contents of create_tables.sql
```

### Step 3: Verify Setup

Run this query to verify:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;
```

You should see 7 tables listed.

## Important Notes

1. **Table Name**: The code uses `"user"` (singular) not `users` (plural) - this is already handled in the SQL script.

2. **UUID Extension**: The script enables the `uuid-ossp` extension for generating UUIDs.

3. **Sample Data**: The script includes 5 sample users. You can remove the INSERT statements if you don't want sample data.

4. **Foreign Keys**: All foreign key relationships are properly set up with CASCADE deletes where appropriate.

5. **Indexes**: All frequently queried columns have indexes for better performance.

## Next Steps

After running the script:

1. ✅ Update `lib/db-constants.ts` with your PostgreSQL password
2. ✅ Test the connection by starting your Next.js app
3. ✅ The application will now use PostgreSQL instead of Supabase

## Troubleshooting

If you encounter issues:

1. **"relation does not exist"** - Make sure you ran the SQL script
2. **"password authentication failed"** - Check your password in `lib/db-constants.ts`
3. **"database does not exist"** - Create it: `CREATE DATABASE landledger;`
4. **Permission errors** - Make sure your PostgreSQL user has CREATE TABLE permissions

See `database/README.md` for detailed troubleshooting.

