import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { text_content, file_urls, time_spent_seconds } = body;

  const { data: hw } = await supabase.from('homework').select('id, due_date').eq('id', id).single();
  if (!hw) return NextResponse.json({ error: 'Homework not found' }, { status: 404 });

  const isLate = hw.due_date && new Date(hw.due_date) < new Date();
  const status = isLate ? 'late' : 'submitted';

  const { data, error } = await supabase
    .from('homework_submissions')
    .upsert({
      homework_id: id,
      learner_id: user.id,
      status,
      text_content,
      file_urls: file_urls ?? [],
      time_spent_seconds,
      submitted_at: new Date().toISOString(),
    }, { onConflict: 'homework_id,learner_id' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data }, { status: 200 });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { submission_id, score, feedback } = body;

  const { data, error } = await supabase
    .from('homework_submissions')
    .update({ score, feedback, status: 'graded', graded_at: new Date().toISOString() })
    .eq('id', submission_id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
