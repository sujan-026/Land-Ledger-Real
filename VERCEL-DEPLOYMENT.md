# 🚀 Vercel Deployment Guide for LandLedger

Yes, you can deploy this Next.js app to Vercel! However, there are some important considerations and setup steps.

## ✅ What Works on Vercel

- ✅ Next.js 14 application (native support)
- ✅ API routes (`/api/*`)
- ✅ Server-side rendering
- ✅ Static pages
- ✅ Environment variables
- ✅ PostgreSQL database (via connection pooling)

## ⚠️ What Needs Special Configuration

### 1. **Database Connection**
You're currently using a local PostgreSQL connection. For Vercel, you need a **hosted PostgreSQL database**:

**Options:**
- **Vercel Postgres** (Recommended - easiest integration)
- **Supabase** (You already have it in env.example)
- **Neon** (Serverless PostgreSQL)
- **Railway** or **Render** (Traditional PostgreSQL)

### 2. **AI Valuation Service**
Your Flask app (`ai-valuation/`) runs separately and needs its own hosting:
- **Vercel Serverless Functions** (convert Flask to Next.js API route)
- **Railway** or **Render** (keep as Flask service)
- **Fly.io** or **Heroku** (alternative Flask hosting)

### 3. **Environment Variables**
All sensitive keys must be set in Vercel dashboard.

## 📋 Step-by-Step Deployment

### Step 1: Prepare Your Database

#### Option A: Use Vercel Postgres (Easiest)
1. In Vercel dashboard → Your Project → Storage → Create Database
2. Select "Postgres"
3. Vercel will automatically provide connection string

#### Option B: Use Supabase (You already have config)
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Run your `database/schema.sql` in the SQL editor
4. Get connection details from Settings → Database

#### Option C: Use Neon (Serverless PostgreSQL)
1. Go to [neon.tech](https://neon.tech)
2. Create a free account and project
3. Copy the connection string

### Step 2: Update Database Configuration

Update `lib/db-constants.ts` to use environment variables:

```typescript
export const DB_CONFIG = {
  USER: process.env.DB_USER || process.env.POSTGRES_USER,
  HOST: process.env.DB_HOST || process.env.POSTGRES_HOST,
  DATABASE: process.env.DB_NAME || process.env.POSTGRES_DATABASE,
  PASSWORD: process.env.DB_PASSWORD || process.env.POSTGRES_PASSWORD,
  PORT: parseInt(process.env.DB_PORT || process.env.POSTGRES_PORT || '5432'),
  // ... rest of config
  SSL: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
};
```

### Step 3: Set Up Environment Variables in Vercel

In Vercel Dashboard → Your Project → Settings → Environment Variables, add:

#### Required Variables:
```env
# Database (choose one based on your provider)
DB_USER=your-db-user
DB_HOST=your-db-host
DB_NAME=your-db-name
DB_PASSWORD=your-db-password
DB_PORT=5432

# OR if using Vercel Postgres, use:
POSTGRES_URL=postgresql://...
POSTGRES_PRISMA_URL=postgresql://...
POSTGRES_URL_NON_POOLING=postgresql://...

# Supabase (if using)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Blockchain
NEXT_PUBLIC_CHAIN_ID=11155111
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/YOUR-KEY

# WalletConnect
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your-project-id

# App URL
NEXT_PUBLIC_APP_URL=https://your-app.vercel.app

# Node Environment
NODE_ENV=production
```

### Step 4: Deploy to Vercel

#### Option A: Via Vercel CLI
```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel

# For production
vercel --prod
```

#### Option B: Via GitHub (Recommended)
1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com)
3. Click "New Project"
4. Import your GitHub repository
5. Vercel will auto-detect Next.js
6. Add environment variables in the dashboard
7. Click "Deploy"

### Step 5: Handle AI Valuation Service

#### Option A: Convert to Next.js API Route (Recommended)
Create `app/api/valuation/generate/route.ts` and move Flask logic there.

#### Option B: Deploy Flask Separately
- Deploy to Railway, Render, or Fly.io
- Update API calls in your Next.js app to point to the Flask service URL

### Step 6: Update Next.js Config for Production

Ensure `next.config.mjs` is production-ready:

```javascript
const nextConfig = {
  images: {
    domains: ["images.unsplash.com", "unsplash.com"],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**.unsplash.com',
      },
    ],
  },
  // ... rest of config
};
```

## 🔧 Important Considerations

### 1. **Database Connection Pooling**
Vercel serverless functions need connection pooling. Consider using:
- **PgBouncer** (if using Supabase)
- **Vercel Postgres** (has built-in pooling)
- **Neon** (serverless with pooling)

### 2. **File Uploads (KYC Documents)**
Currently using Supabase Storage. Make sure:
- Supabase bucket is created
- CORS is configured
- Service role key has proper permissions

### 3. **Build Time**
- First build may take 5-10 minutes
- Subsequent builds are faster with caching

### 4. **Function Timeout**
- Vercel Hobby: 10 seconds (API routes)
- Vercel Pro: 60 seconds
- For long-running tasks (AI valuation), consider:
  - Background jobs
  - Separate service
  - Vercel Cron Jobs

## 🐛 Common Issues & Solutions

### Issue 1: Database Connection Timeout
**Solution:** Use connection pooling and ensure SSL is enabled in production.

### Issue 2: Environment Variables Not Working
**Solution:** 
- Ensure variables start with `NEXT_PUBLIC_` for client-side
- Redeploy after adding new variables
- Check variable names match exactly

### Issue 3: Build Fails
**Solution:**
- Check Node.js version (Vercel uses 18.x by default)
- Ensure all dependencies are in `package.json`
- Check for TypeScript errors

### Issue 4: Image Loading Issues
**Solution:**
- Add image domains to `next.config.mjs`
- Use `next/image` component
- Consider using a CDN

## 📝 Pre-Deployment Checklist

- [ ] Database hosted and accessible
- [ ] All environment variables set in Vercel
- [ ] Database schema migrated
- [ ] AI valuation service handled (converted or hosted separately)
- [ ] Supabase storage bucket created (for KYC documents)
- [ ] `NEXT_PUBLIC_APP_URL` set to production URL
- [ ] Test build locally: `npm run build`
- [ ] Check for hardcoded localhost URLs
- [ ] Update CORS settings if needed

## 🚀 Quick Deploy Command

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Follow prompts, then:
vercel --prod
```

## 📚 Additional Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [Vercel Postgres](https://vercel.com/docs/storage/vercel-postgres)
- [Environment Variables](https://vercel.com/docs/concepts/projects/environment-variables)

## ⚡ Performance Tips

1. **Enable Edge Functions** for API routes that don't need database
2. **Use ISR** (Incremental Static Regeneration) for property listings
3. **Optimize Images** with Next.js Image component
4. **Enable Caching** for static assets
5. **Use Vercel Analytics** to monitor performance

---

**Note:** The AI valuation Flask service will need separate hosting unless you convert it to a Next.js API route. Consider Railway or Render for the Flask service, or convert it to a serverless function.


