import { createClient, SupabaseClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY)
  );
}

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL as string;
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY) as string;

  cachedClient = createClient(url, key, {
    auth: { persistSession: false },
  });

  return cachedClient;
}

export const SUPABASE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'pyq-files';

export function mapSupabaseResource(row: any) {
  return {
    _id: row.id,
    title: row.title,
    subjectCode: row.subject_code || '',
    semester: row.semester,
    branch: row.branch,
    category: row.category,
    examType: row.exam_type || 'Other',
    courseType: row.course_type || 'Core Theory',
    year: row.year,
    fileUrl: row.file_url,
    fileSize: row.file_size ?? undefined,
    tags: Array.isArray(row.tags) ? row.tags : [],
    status: row.status || 'approved',
    uploadedBy: {
      _id: `sb-${row.id}`,
      name: row.uploader_name || 'Student Contributor',
      email: 'student@university.edu',
      role: row.uploader_role === 'admin' ? 'admin' : 'student',
      department: `${row.branch || 'CSE'} Engineering`,
      semester: row.semester || 3,
    },
    upvotes: row.upvotes || 0,
    downloads: row.downloads || 0,
    views: row.views || 0,
    ratingSum: row.rating_sum || 0,
    ratingCount: row.rating_count || 0,
    createdAt: row.created_at,
    updatedAt: row.updated_at || row.created_at,
  };
}

export async function uploadLocalFileToSupabase(
  localFilePath: string,
  filename: string,
  mimeType?: string
): Promise<string | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;

  try {
    const buffer = fs.readFileSync(localFilePath);
    const storagePath = `resources/${filename}`;
    const { error } = await supabase.storage
      .from(SUPABASE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: mimeType || 'application/octet-stream',
        upsert: true,
      });

    if (error) {
      console.warn('[Supabase Storage] Upload warning:', error.message);
      return null;
    }

    const { data } = supabase.storage.from(SUPABASE_BUCKET).getPublicUrl(storagePath);
    // Clean up temp local file once persisted in Supabase Storage
    try {
      if (fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
      }
    } catch {
      // non-fatal
    }
    return data?.publicUrl || null;
  } catch (err) {
    console.warn('[Supabase Storage] Failed to upload file:', err);
    return null;
  }
}

export function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    path.basename(val)
  );
}
