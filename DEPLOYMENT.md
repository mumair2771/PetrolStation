# Deployment Guide

## 🚀 Production Deployment Checklist

---

## Prerequisites

### Required Services
- [x] PostgreSQL 14+ database
- [x] Node.js 18+ runtime
- [ ] Redis (optional, for caching)
- [ ] Email service (Resend/SendGrid)
- [ ] Realtime service (Pusher/Ably) - optional

### Environment Variables
```env
# Database
DATABASE_URL="postgresql://user:pass@host:5432/db?schema=public"

# Authentication
NEXTAUTH_URL="https://your-domain.com"
NEXTAUTH_SECRET="generate-with-openssl-rand-base64-32"

# Email (Optional)
RESEND_API_KEY="re_..."
EMAIL_FROM="ops@your-domain.com"

# Realtime (Optional)
PUSHER_APP_ID=""
PUSHER_KEY=""
PUSHER_SECRET=""
PUSHER_CLUSTER="ap2"

# Cache (Optional)
REDIS_URL="redis://..."

# Business
BUSINESS_TZ="Asia/Karachi"
NODE_ENV="production"
```

---

## 🔧 Pre-Deployment Steps

### 1. Code Quality
```bash
# Run linter
npm run lint

# Run tests
npm test -- --run

# Check TypeScript
npx tsc --noEmit

# Build check
npm run build
```

### 2. Database Migration
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npx prisma migrate deploy

# Seed initial data (first time only)
npm run prisma:seed
```

### 3. Security Audit
```bash
# Check for vulnerabilities
npm audit

# Fix if possible
npm audit fix
```

---

## 🌐 Deployment Options

### Option 1: Vercel (Recommended)

#### Setup
1. Push code to GitHub
2. Import project in Vercel
3. Configure environment variables
4. Deploy

#### Configuration
```json
// vercel.json
{
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "framework": "nextjs",
  "regions": ["sin1"]
}
```

#### Database
- Use Railway, Render, or Supabase for PostgreSQL
- Set `DATABASE_URL` in Vercel environment variables

#### Advantages
- ✅ Automatic deployments
- ✅ Edge network (fast)
- ✅ Zero-config SSL
- ✅ Preview deployments

### Option 2: Docker + VPS

#### Dockerfile
```dockerfile
FROM node:18-alpine AS base

# Dependencies
FROM base AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci

# Builder
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx prisma generate
RUN npm run build

# Runner
FROM base AS runner
WORKDIR /app
ENV NODE_ENV production

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000
ENV PORT 3000

CMD ["node", "server.js"]
```

#### docker-compose.yml
```yaml
version: '3.8'
services:
  app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=${DATABASE_URL}
      - NEXTAUTH_SECRET=${NEXTAUTH_SECRET}
    depends_on:
      - db
  
  db:
    image: postgres:14-alpine
    environment:
      POSTGRES_DB: petrol_station
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

volumes:
  postgres_data:
```

#### Deploy
```bash
docker-compose up -d
```

### Option 3: Traditional VPS (Ubuntu)

#### Setup Script
```bash
#!/bin/bash

# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Install PM2
sudo npm install -g pm2

# Clone repository
git clone https://github.com/your-repo/petrol-station.git
cd petrol-station

# Install dependencies
npm ci

# Setup environment
cp env.template .env
nano .env  # Edit with production values

# Build
npm run build

# Start with PM2
pm2 start npm --name "petrol-station" -- start
pm2 save
pm2 startup
```

---

## 🔒 Security Hardening

### 1. Environment Variables
- ✅ Never commit `.env` to git
- ✅ Use strong `NEXTAUTH_SECRET` (32+ characters)
- ✅ Rotate secrets regularly
- ✅ Use different secrets per environment

### 2. Database Security
```sql
-- Create read-only user for reports
CREATE USER reports_user WITH PASSWORD 'strong_password';
GRANT SELECT ON ALL TABLES IN SCHEMA public TO reports_user;

-- Restrict permissions
REVOKE ALL ON SCHEMA public FROM PUBLIC;
```

### 3. Rate Limiting
```typescript
// middleware.ts (add rate limiting)
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(10, "10 s"),
});
```

### 4. HTTPS Only
```typescript
// next.config.ts
const nextConfig = {
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload'
          }
        ]
      }
    ]
  }
}
```

---

## 📊 Monitoring & Logging

### 1. Error Tracking (Sentry)
```bash
npm install @sentry/nextjs
```

```typescript
// sentry.client.config.ts
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 1.0,
});
```

### 2. Application Monitoring
```bash
# PM2 monitoring
pm2 monit

# Logs
pm2 logs petrol-station
```

### 3. Database Monitoring
```sql
-- Check slow queries
SELECT query, calls, total_time, mean_time
FROM pg_stat_statements
ORDER BY mean_time DESC
LIMIT 10;

-- Check database size
SELECT pg_size_pretty(pg_database_size('petrol_station'));
```

---

## 🔄 Backup Strategy

### 1. Database Backups
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups/postgres"
DB_NAME="petrol_station"

# Create backup
pg_dump $DB_NAME | gzip > $BACKUP_DIR/backup_$DATE.sql.gz

# Keep only last 30 days
find $BACKUP_DIR -name "backup_*.sql.gz" -mtime +30 -delete

# Upload to S3 (optional)
aws s3 cp $BACKUP_DIR/backup_$DATE.sql.gz s3://your-bucket/backups/
```

```bash
# Add to crontab
0 2 * * * /path/to/backup.sh
```

### 2. File Backups
```bash
# Backup uploaded files
rsync -avz /app/uploads/ /backups/uploads/
```

### 3. Restore Procedure
```bash
# Restore from backup
gunzip -c backup_20241015.sql.gz | psql petrol_station
```

---

## 🚦 Health Checks

### API Health Endpoint
```typescript
// src/app/api/health/route.ts
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    // Check database
    await prisma.$queryRaw`SELECT 1`;
    
    return NextResponse.json({
      status: 'healthy',
      timestamp: new Date().toISOString(),
      database: 'connected',
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: 'unhealthy',
        error: 'Database connection failed',
      },
      { status: 503 }
    );
  }
}
```

### Uptime Monitoring
- Use UptimeRobot, Pingdom, or similar
- Monitor `/api/health` endpoint
- Alert on downtime > 1 minute

---

## 📈 Performance Optimization

### 1. Enable Caching
```typescript
// Redis caching example
import { Redis } from '@upstash/redis';

const redis = Redis.fromEnv();

export async function getCachedPrice(fuelTypeId: string) {
  const cached = await redis.get(`price:${fuelTypeId}`);
  if (cached) return cached;
  
  const price = await prisma.fuelPrice.findFirst({...});
  await redis.set(`price:${fuelTypeId}`, price, { ex: 3600 });
  
  return price;
}
```

### 2. Database Optimization
```sql
-- Add missing indexes
CREATE INDEX CONCURRENTLY idx_sales_station_date 
ON sales_transactions(station_id, transaction_at DESC);

-- Analyze tables
ANALYZE sales_transactions;
ANALYZE stock_ledger;
```

### 3. Next.js Optimization
```typescript
// next.config.ts
const nextConfig = {
  images: {
    domains: ['your-cdn.com'],
  },
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
};
```

---

## 🔄 CI/CD Pipeline

### GitHub Actions
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm ci
      - run: npm test -- --run
      - run: npm run build

  deploy:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.ORG_ID }}
          vercel-project-id: ${{ secrets.PROJECT_ID }}
          vercel-args: '--prod'
```

---

## 📱 Post-Deployment

### 1. Smoke Tests
```bash
# Test critical endpoints
curl https://your-domain.com/api/health
curl https://your-domain.com/api/fuel-types

# Test authentication
curl -X POST https://your-domain.com/api/auth/signin
```

### 2. Monitor Logs
```bash
# Vercel
vercel logs

# PM2
pm2 logs petrol-station --lines 100

# Docker
docker-compose logs -f app
```

### 3. Performance Check
- Run Lighthouse audit
- Check Core Web Vitals
- Monitor response times

---

## 🆘 Rollback Procedure

### Vercel
```bash
# List deployments
vercel ls

# Rollback to previous
vercel rollback [deployment-url]
```

### Docker
```bash
# Rollback to previous image
docker-compose down
docker-compose up -d --build [previous-tag]
```

### Database Migration Rollback
```bash
# Revert last migration
npx prisma migrate resolve --rolled-back [migration-name]
```

---

## 📋 Launch Checklist

### Pre-Launch
- [ ] All tests passing
- [ ] Environment variables configured
- [ ] Database migrated and seeded
- [ ] SSL certificate installed
- [ ] Backups configured
- [ ] Monitoring setup
- [ ] Error tracking enabled
- [ ] Performance optimized

### Launch Day
- [ ] Deploy to production
- [ ] Run smoke tests
- [ ] Monitor logs for errors
- [ ] Check health endpoint
- [ ] Verify database connections
- [ ] Test critical user flows

### Post-Launch
- [ ] Monitor error rates
- [ ] Check performance metrics
- [ ] Review user feedback
- [ ] Document any issues
- [ ] Plan hotfixes if needed

---

## 🔗 Useful Commands

```bash
# Check deployment status
vercel inspect [url]

# View environment variables
vercel env ls

# Pull production database (CAREFUL!)
vercel env pull .env.production

# Run migrations on production
DATABASE_URL=$PROD_DB_URL npx prisma migrate deploy

# Check build size
npm run build && du -sh .next

# Analyze bundle
npm run build -- --analyze
```

---

## 📞 Support & Troubleshooting

### Common Issues

**Issue**: Database connection timeout
**Solution**: Check DATABASE_URL, firewall rules, connection pooling

**Issue**: Build fails on Vercel
**Solution**: Check build logs, ensure all dependencies in package.json

**Issue**: 500 errors after deployment
**Solution**: Check environment variables, database migrations, logs

**Issue**: Slow performance
**Solution**: Enable caching, optimize queries, check indexes

---

**Last Updated**: 2025-10-15  
**Deployment Version**: 1.0.0  
**Status**: Production Ready (for implemented features)
