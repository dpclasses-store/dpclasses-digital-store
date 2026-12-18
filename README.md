# dpCLASSES Free-tier cloud store

This version is designed for a free-tier deployment using **Vercel + Supabase**:
- Vercel: static website and serverless API routes (free tier subject to provider limits).
- Supabase: database and private PDF storage (free tier subject to quota/terms).
- Razorpay: checkout integration; transaction fees and merchant onboarding are separate.

## Important age/account note
Because the store receives payments, a parent/guardian or other eligible adult account holder must handle Razorpay onboarding, KYC, bank settlement and hosting accounts where required. Do not enter or share secret keys in chat.

## Setup

1. Create a GitHub repository and upload this project.
2. Create a Supabase project. In Storage, create a **private** bucket named `study-pdfs`.
3. In Supabase SQL Editor, run `supabase-schema.sql`.
4. In Supabase Project Settings > API, copy the Project URL and `service_role` key. Keep the service role key private.
5. Import the GitHub repository into Vercel.
6. In Vercel Project Settings > Environment Variables, add:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `SUPABASE_BUCKET` = `study-pdfs`
   - `ADMIN_PASSWORD` = long random password (at least 16 characters)
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
7. Add Razorpay **Test Mode** keys first, redeploy, and test the full purchase/download flow.
8. Only after successful testing, the eligible adult account holder can configure Live Mode keys and complete required merchant onboarding.
9. Vercel provides a free `*.vercel.app` URL if available. Rename the project to `dpclasses-store` in Vercel settings if that name is available.

## Local preview

Requires Node.js 18+:
```bash
npm install
npm run dev
```
Create `.env` from `.env.example` and fill the values first.

## Pages
- `/` public store
- `/admin.html` private admin page (password protected)

## Security notes
- Supabase bucket must remain private.
- Supabase service role key and Razorpay secret are server-only environment variables.
- Payment signature is checked server-side and payment status is fetched from Razorpay before issuing a short-lived (10-minute) signed download URL.
- This is a starter implementation, not a security-audited commerce system. Add webhook reconciliation, email receipts, customer support/refund policies, monitoring and abuse controls before a wider public launch.
- Free tier quotas, sleep/availability behavior, storage limits and provider policies can change. Check current provider terms before relying on a free tier for business use.
