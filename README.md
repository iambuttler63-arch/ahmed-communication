# Ahmed Communication 
## Setup
1. `npm install`; copy `.env.example` to `.env` and add your Supabase URL and anon key.
2. Run `001.sql`, then `002.sql` from `supabase/migrations` in the Supabase SQL editor.
3. 002.sql creates the image bucket. Under Auth URL settings, add your site URL followed by /admin for password reset.
4. Auth: turn off new sign-ups, add your user, then run `insert into profiles values('<user-uuid>',true);`
5. Set delivery fees, address and policies in Admin, Shop settings.
6. `supabase link`, then `supabase secrets set RAZORPAY_KEY_ID=.. RAZORPAY_KEY_SECRET=.. RAZORPAY_WEBHOOK_SECRET=..` (test keys first).
7. `supabase functions deploy api` and `supabase functions deploy webhook --no-verify-jwt`.
8. Razorpay: add the webhook function URL, event `payment.captured`, same secret; enable automatic capture.
9. `npm run dev`; deploy to Vercel with the two VITE variables. Admin is at `/admin`.
## Uploading to GitHub
Upload the extracted contents with all folders (`src`, `public`, `supabase`). `package.json` must be at the repository root.
## Not included
Multiple photos per product, custom categories and repair service lists, laptop comparison, logo and banner uploads,
full product editing (price, stock and visibility only), customer notifications, sitemap, automated tests.
Refunds are made manually in Razorpay. Add rate limiting before launch.
