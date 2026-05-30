import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const bucket = (formData.get('bucket') as string) || 'study-desk-files';
    const path = (formData.get('path') as string) || 'uploads';

    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const MAX_SIZE = 20 * 1024 * 1024;
    if (file.size > MAX_SIZE) return NextResponse.json({ error: 'File too large. Maximum size is 20MB.' }, { status: 400 });

    const ext = file.name.split('.').pop();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const filePath = `${path}/${user.id}/${Date.now()}_${sanitizedName}`;

    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, { contentType: file.type, upsert: false });

    if (error) {
      if (error.message.includes('Bucket not found') || error.message.includes('bucket')) {
        return NextResponse.json({
          url: `/placeholder-upload/${filePath}`,
          path: filePath,
          warning: 'Storage bucket not configured. File was not actually uploaded.',
        });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(data.path);

    return NextResponse.json({ url: publicUrl, path: data.path });
  } catch (err) {
    return NextResponse.json({ error: 'Upload failed', details: String(err) }, { status: 500 });
  }
}
