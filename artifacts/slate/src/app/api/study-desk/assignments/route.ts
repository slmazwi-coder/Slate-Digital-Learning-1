import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const classId = searchParams.get('class_id');

  let query = supabase.from('study_assignments').select('*, classes(name, subject, grade_level)');
  if (classId) query = query.eq('class_id', classId);

  const { data, error } = await query.order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('user_id', user.id).single();
  if (profile?.role !== 'teacher') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json();
  const { class_id, title, description, instructions, due_date, max_score, status, allow_file_upload, allow_text_submission, file_types_allowed } = body;

  if (!class_id || !title) return NextResponse.json({ error: 'class_id and title are required' }, { status: 400 });

  const { data, error } = await supabase
    .from('study_assignments')
    .insert({ class_id, teacher_id: user.id, title, description, instructions, due_date, max_score: max_score ?? 100, status: status ?? 'draft', allow_file_upload: allow_file_upload ?? true, allow_text_submission: allow_text_submission ?? true, file_types_allowed: file_types_allowed ?? ['pdf', 'doc', 'docx', 'jpg', 'png'] })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
