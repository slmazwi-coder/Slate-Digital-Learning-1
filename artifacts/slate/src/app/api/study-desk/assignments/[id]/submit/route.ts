import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { text_content, file_urls } = body;

  const { data: assignment } = await supabase.from('study_assignments').select('id, due_date').eq('id', id).single();
  if (!assignment) return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });

  const isLate = assignment.due_date && new Date(assignment.due_date) < new Date();
  const status = isLate ? 'late' : 'submitted';

  const { data, error } = await supabase
    .from('study_assignment_submissions')
    .upsert({
      assignment_id: id,
      learner_id: user.id,
      status,
      text_content,
      file_urls: file_urls ?? [],
      submitted_at: new Date().toISOString(),
    }, { onConflict: 'assignment_id,learner_id' })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
