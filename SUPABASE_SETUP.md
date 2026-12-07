# Supabase Setup Guide for AcademiaPYQ

1. **Create a Supabase Project**
   - Go to [supabase.com](https://supabase.com) and create a new project.

2. **Create Tables & Storage Bucket**
   - Open **SQL Editor** in your Supabase Dashboard.
   - Copy the contents of `supabase/schema.sql`, paste it, and click **Run**.
   - This creates `resources`, `resource_comments`, `resource_reports`, and the public `pyq-files` Storage bucket.

3. **Add Environment Variables**
   - In Supabase **Project Settings → API**, copy:
     - **Project URL** → `SUPABASE_URL`
     - **service_role key** (recommended for backend) → `SUPABASE_SERVICE_ROLE_KEY`
   - Add them to your local `.env` (or Render Environment Variables):
     ```env
     SUPABASE_URL=https://your-project-id.supabase.co
     SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
     SUPABASE_STORAGE_BUCKET=pyq-files
     ADMIN_SECRET_KEY=your-admin-secret-key
     ```

4. **Run & Deploy**
   - Locally: `npm install && npm run dev`
   - Production (Render): `npm install && npm run build` and `npm start`
