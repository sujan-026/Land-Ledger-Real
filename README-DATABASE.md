# Database Setup Guide

This guide will help you connect your PostgreSQL database to the Land Ledger application and display user data on the frontend.

## Prerequisites

1. **PostgreSQL Database**: Make sure you have PostgreSQL installed and running
2. **Database Created**: Create a database named `landledger` (or update the configuration)

## Setup Steps

### 1. Environment Variables

Create a `.env.local` file in your project root with the following variables:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=landledger
DB_USER=postgres
DB_PASSWORD=your_password_here

# Next.js Configuration
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your_secret_here
```

Replace `your_password_here` with your actual PostgreSQL password.

### 2. Database Schema Setup

Run the database setup script to create tables and insert sample data:

```bash
node scripts/setup-database.js
```

This will:
- Create the `users` table with proper indexes
- Insert sample user data
- Set up triggers for automatic timestamp updates

### 3. Start the Application

```bash
npm run dev
```

### 4. Access the Users Page

Navigate to `http://localhost:3000/users` to see the users data from your database.

## Database Schema

### Users Table

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    avatar TEXT,
    wallet_address VARCHAR(255),
    kyc_status VARCHAR(20) DEFAULT 'pending' CHECK (kyc_status IN ('pending', 'verified', 'rejected')),
    is_admin BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## API Endpoints

### GET /api/users
Fetches all users from the database.

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "email": "user@example.com",
      "name": "User Name",
      "avatar": "url",
      "walletAddress": "0x...",
      "kycStatus": "verified",
      "isAdmin": false,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "count": 5
}
```

### POST /api/users
Creates a new user.

**Request Body:**
```json
{
  "email": "newuser@example.com",
  "name": "New User",
  "walletAddress": "0x...",
  "avatar": "url"
}
```

## Features

### Users Management Page (`/users`)

- **Statistics Dashboard**: Shows total users, verified users, pending KYC, rejected KYC, and admin count
- **Search Functionality**: Search users by name or email
- **Filter Options**: Filter by KYC status (All, Verified, Pending, Rejected)
- **User Cards**: Display user information including:
  - Profile picture or default avatar
  - Name and admin badge
  - Email address
  - Wallet address (truncated)
  - Registration date
  - KYC status with color-coded badges
- **Real-time Refresh**: Refresh button to fetch latest data
- **Responsive Design**: Works on desktop and mobile devices

## Troubleshooting

### Database Connection Issues

1. **Check PostgreSQL is running**:
   ```bash
   # On macOS with Homebrew
   brew services start postgresql
   
   # On Ubuntu/Debian
   sudo systemctl start postgresql
   ```

2. **Verify database exists**:
   ```sql
   \l
   ```

3. **Check connection parameters** in your `.env.local` file

### Common Errors

- **"Database connection failed"**: Check your database credentials and ensure PostgreSQL is running
- **"Failed to fetch users"**: Verify the database schema was created correctly
- **"No users found"**: Run the setup script to insert sample data

## Next Steps

1. **Customize the User Interface**: Modify the users page to match your design requirements
2. **Add User Management**: Implement edit, delete, and bulk operations
3. **Add Authentication**: Protect the users page with proper authentication
4. **Add Pagination**: For large user datasets
5. **Add Export Functionality**: Export user data to CSV/Excel

## File Structure

```
├── lib/
│   └── database.ts          # Database connection and utilities
├── app/
│   ├── api/
│   │   └── users/
│   │       └── route.ts     # API endpoints for users
│   └── users/
│       └── page.tsx         # Users management page
├── database/
│   └── schema.sql           # Database schema and sample data
├── scripts/
│   └── setup-database.js    # Database setup script
└── types/
    └── index.ts             # TypeScript type definitions
```
