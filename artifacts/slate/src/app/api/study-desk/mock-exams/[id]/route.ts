import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: exam, error } = await supabase
    .from('mock_exams')
    .select('*, classes(name, subject, grade_level)')
    .eq('id', id)
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 404 });

  const { data: questions } = await supabase
    .from('mock_exam_questions')
    .select('*, options:mock_exam_question_options(*)')
    .eq('exam_id', id)
    .order('order_index', { ascending: true });

  return NextResponse.json({ data: { ...exam, questions: questions ?? [] } });
}
