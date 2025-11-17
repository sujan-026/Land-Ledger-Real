# Authentication Migration to PostgreSQL - COMPLETE ✅

## What Has Been Done

### 1. ✅ Database Schema Updated
- Added `password_hash` column to the `user` table in `database/create_tables.sql`
- Created migration script `database/migrate_add_password.sql` (already applied)
- Password column is now part of the schema

### 2. ✅ Password Utilities Created
- Created `lib/password.ts` with:
  - `hashPassword()` - Hashes passwords using bcrypt
  - `comparePassword()` - Compares plain text with hashed password

### 3. ✅ Login Route Updated
- **File**: `app/api/auth/login/route.ts`
- **Changes**:
  - Removed Supabase Auth dependency
  - Now uses PostgreSQL directly via `query()` from `lib/database`
  - Validates password using bcrypt comparison
  - Generates session tokens locally

### 4. ✅ Register Route Updated
- **File**: `app/api/auth/register/route.ts`
- **Changes**:
  - Removed Supabase Auth dependency
  - Now uses PostgreSQL directly
  - Hashes passwords with bcrypt before storing
  - Validates email format and password length
  - Checks for duplicate emails

### 5. ✅ Dependencies Installed
- `bcrypt` - For password hashing
- `@types/bcrypt` - TypeScript types
- `uuid` - For generating user IDs and session tokens
- `@types/uuid` - TypeScript types

## How It Works Now

### Registration Flow
1. User submits email, name, password
2. Password is hashed using bcrypt (10 salt rounds)
3. User record is created in PostgreSQL `user` table
4. Returns user object (without password_hash)

### Login Flow
1. User submits email and password
2. System fetches user from PostgreSQL by email
3. Compares submitted password with stored hash using bcrypt
4. If valid, generates session token and returns user object
5. If invalid, returns 401 error

## Testing

### Test Registration
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "name": "Test User",
    "password": "password123",
    "userRole": "buyer"
  }'
```

### Test Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

## Important Notes

1. **Existing Users**: If you have existing users in the database without passwords, they won't be able to login. They'll need to:
   - Register again with a new password, OR
   - You can create a password reset flow

2. **Session Tokens**: The current implementation generates simple session tokens. For production, consider:
   - Using JWT tokens
   - Storing sessions in database
   - Implementing token expiration

3. **Other API Routes**: The following routes still use Supabase for data operations (not auth):
   - `/api/properties/*` - Property CRUD
   - `/api/trade-orders/*` - Trade orders
   - `/api/kyc/*` - KYC documents
   - `/api/blockchain/*` - Blockchain operations
   - `/api/users/*` - User management
   - `/api/portfolio/*` - Portfolio data

   These can be migrated to PostgreSQL later if needed.

## Next Steps (Optional)

If you want to fully migrate from Supabase:

1. **Update Data API Routes**: Convert all Supabase queries to PostgreSQL queries
2. **File Storage**: If using Supabase Storage (e.g., for KYC documents), migrate to:
   - Local file system
   - AWS S3
   - Cloudinary
   - Or another storage solution
3. **Remove Supabase Dependencies**: Once all routes are migrated, remove:
   - `@supabase/supabase-js`
   - `@supabase/ssr`
   - Supabase environment variables

## Security Considerations

✅ **Implemented**:
- Passwords are hashed with bcrypt (10 salt rounds)
- Passwords are never returned in API responses
- Email validation
- Password length validation

⚠️ **Recommended for Production**:
- Add rate limiting for login attempts
- Implement password reset flow
- Use HTTPS only
- Add CSRF protection
- Implement proper session management
- Add email verification

## Files Modified

1. `database/create_tables.sql` - Added password_hash column
2. `database/migrate_add_password.sql` - Migration script (created)
3. `lib/password.ts` - Password utilities (created)
4. `app/api/auth/login/route.ts` - Updated to use PostgreSQL
5. `app/api/auth/register/route.ts` - Updated to use PostgreSQL
6. `package.json` - Added bcrypt and uuid dependencies

## Migration Status

- ✅ Authentication: **COMPLETE** - Using PostgreSQL
- ⏳ Data Operations: **PENDING** - Still using Supabase
- ⏳ File Storage: **PENDING** - Still using Supabase (if applicable)

