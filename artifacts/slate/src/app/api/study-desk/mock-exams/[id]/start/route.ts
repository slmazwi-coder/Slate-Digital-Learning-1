import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: exam } = await supabase
    .from('mock_exams')
    .select('id, time_limit_minutes, total_marks, status')
    .eq('id', id)
    .single();

  if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });
  if (exam.status !== 'published') return NextResponse.json({ error: 'Exam is not published' }, { status: 403 });

  const { data: existing } = await supabase
    .from('mock_exam_attempts')
    .select('id, status')
    .eq('exam_id', id)
    .eq('learner_id', user.id)
    .eq('status', 'in_progress')
    .single();

  if (existing) {
    return NextResponse.json({ attempt_id: existing.id, resumed: true });
  }

  const { data: attempt, error } = await supabase
    .from('mock_exam_attempts')
    .insert({
      exam_id: id,
      learner_id: user.id,
      status: 'in_progress',
      total_marks: exam.total_marks,
      time_remaining_seconds: exam.time_limit_minutes * 60,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ attempt_id: attempt.id }, { status: 201 });
}
