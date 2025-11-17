# Database Setup Guide

This guide will help you set up the PostgreSQL database for LandLedger.

## Prerequisites

- PostgreSQL installed on your Mac
- Database `landledger` already created (as you mentioned)

## Step 1: Update Database Connection Constants

1. Open `lib/db-constants.ts`
2. Replace the default values with your PostgreSQL credentials:
   ```typescript
   export const DB_CONFIG = {
     USER: 'postgres',           // Your PostgreSQL username
     HOST: 'localhost',          // Usually localhost for local DB
     DATABASE: 'landledger',      // Your database name
     PASSWORD: 'your_password',   // REPLACE THIS with your PostgreSQL password
     PORT: 5432,                  // Default PostgreSQL port
     // ... other settings
   };
   ```

## Step 2: Run the SQL Script

### Option A: Using psql command line

```bash
# Navigate to the project directory
cd "/Users/sujanp/Desktop/AIT Projects/6th Sem Major Project/LandLedger"

# Run the SQL script
psql -U postgres -d landledger -f database/create_tables.sql
```

You'll be prompted for your PostgreSQL password.

### Option B: Using psql interactive mode

```bash
# Connect to your database
psql -U postgres -d landledger

# Then run:
\i database/create_tables.sql

# Or copy and paste the contents of create_tables.sql
```

### Option C: Using pgAdmin or another GUI tool

1. Open pgAdmin (or your preferred PostgreSQL GUI)
2. Connect to your PostgreSQL server
3. Right-click on the `landledger` database
4. Select "Query Tool"
5. Open `database/create_tables.sql` and execute it

## Step 3: Verify Tables Created

Run these queries to verify all tables were created:

```sql
-- List all tables
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- Check table counts
SELECT 
  'user' as table_name, COUNT(*) as count FROM "user"
UNION ALL
SELECT 'properties', COUNT(*) FROM properties
UNION ALL
SELECT 'transactions', COUNT(*) FROM transactions
UNION ALL
SELECT 'trade_orders', COUNT(*) FROM trade_orders
UNION ALL
SELECT 'kyc_documents', COUNT(*) FROM kyc_documents
UNION ALL
SELECT 'investments', COUNT(*) FROM investments
UNION ALL
SELECT 'wishlist', COUNT(*) FROM wishlist;
```

Expected output should show 7 tables with sample data in the `user` table (5 sample users).

## Step 4: Test Database Connection

The application will automatically test the connection when it starts. You can also test manually:

```typescript
import { testConnection } from '@/lib/database';

testConnection().then(connected => {
  if (connected) {
    console.log('✅ Database connection successful!');
  } else {
    console.log('❌ Database connection failed!');
  }
});
```

## Tables Created

The script creates the following tables:

1. **user** - User accounts and profiles
2. **properties** - Property listings
3. **transactions** - Buy/sell transactions
4. **trade_orders** - Trade orders (buy/sell orders)
5. **kyc_documents** - KYC document uploads
6. **investments** - User investment portfolio
7. **wishlist** - User wishlist items

## Troubleshooting

### Error: "relation does not exist"
- Make sure you ran the SQL script successfully
- Check that you're connected to the correct database (`landledger`)

### Error: "password authentication failed"
- Verify your PostgreSQL password in `lib/db-constants.ts`
- Check that PostgreSQL is running: `brew services list` (if installed via Homebrew)

### Error: "database does not exist"
- Create the database first:
  ```sql
  CREATE DATABASE landledger;
  ```

### Error: "permission denied"
- Make sure your PostgreSQL user has CREATE TABLE permissions
- You may need to run as a superuser or grant permissions

## Environment Variables (Alternative)

Instead of editing `lib/db-constants.ts`, you can set environment variables:

```bash
export DB_USER=postgres
export DB_HOST=localhost
export DB_NAME=landledger
export DB_PASSWORD=your_password
export DB_PORT=5432
```

Create a `.env.local` file in the project root:

```
DB_USER=postgres
DB_HOST=localhost
DB_NAME=landledger
DB_PASSWORD=your_password
DB_PORT=5432
```

## Next Steps

After setting up the database:

1. Update `lib/db-constants.ts` with your credentials
2. Test the connection
3. Start your Next.js application
4. The application will use PostgreSQL instead of Supabase

