import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: profile } = await supabase.from('profiles').select('role').eq('user_id', user.id).single();
  if (profile?.role !== 'teacher') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const body = await request.json();
  const { submission_id, score, feedback } = body;

  const { data: assignment } = await supabase.from('study_assignments').select('max_score').eq('id', id).single();
  if (!assignment) return NextResponse.json({ error: 'Assignment not found' }, { status: 404 });

  const percentage = assignment.max_score > 0 ? Math.round((score / assignment.max_score) * 100) : 0;

  const { data, error } = await supabase
    .from('study_assignment_submissions')
    .update({ score, feedback, percentage, status: 'graded', teacher_id: user.id, graded_at: new Date().toISOString() })
    .eq('id', submission_id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ data });
}
