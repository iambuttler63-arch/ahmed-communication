# Ahmed Communication (core build, untested)
## Setup
1. `npm install`; copy `.env.example` to `.env` and add your Supabase URL and anon key.
2. Run `supabase/migrations/001.sql` in the Supabase SQL editor.
3. Storage: create a public bucket `products`, then run:
   `create policy up on storage.objects for insert with check(bucket_id='products' and public.is_admin());`
4. Auth: turn off new sign-ups, add your user, then run `insert into profiles values('<user-uuid>',true);`
5. Set delivery fees, address and hours in the `settings` table (Table editor).
6. `supabase link`, then `supabase secrets set RAZORPAY_KEY_ID=.. RAZORPAY_KEY_SECRET=.. RAZORPAY_WEBHOOK_SECRET=..` (test keys first).
7. `supabase functions deploy api` and `supabase functions deploy webhook --no-verify-jwt`.
8. Razorpay: add the webhook function URL, event `payment.captured`, same secret; enable automatic capture.
9. `npm run dev`; deploy to Vercel with the two VITE variables. Admin is at `/admin`.
## Not built yet
Repair pages and management; separate category, product detail and policy pages; advanced filters and comparison;
multiple photos; product editing/deleting; category and settings screens; dashboard statistics; inventory history;
password reset; notifications; sitemap/SEO metadata; install and update prompts; automated tests.
Refunds are made by hand in Razorpay. Add rate limiting to the api function before launch.
