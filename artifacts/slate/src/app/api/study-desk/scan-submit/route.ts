import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('scan_submissions')
    .select('*')
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { title, notes, file_urls, assignment_id, homework_id } = body;

  if (!title) return NextResponse.json({ error: 'Title is required' }, { status: 400 });
  if (!file_urls?.length) return NextResponse.json({ error: 'At least one file is required' }, { status: 400 });

  const { data, error } = await supabase
    .from('scan_submissions')
    .insert({ learner_id: user.id, title, notes, file_urls, assignment_id: assignment_id || null, homework_id: homework_id || null, status: 'uploaded' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 201 });
}
