import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('mock_exams')
    .select('*, classes(name, subject, grade_level)')
    .order('created_at', { ascending: false });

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
  const { class_id, title, description, subject, grade_level, time_limit_minutes, total_marks, pass_mark, status, start_date, end_date, show_answers_after, questions } = body;

  if (!title) return NextResponse.json({ error: 'title is required' }, { status: 400 });

  const { data: exam, error: examError } = await supabase
    .from('mock_exams')
    .insert({ class_id: class_id || null, teacher_id: user.id, title, description, subject, grade_level, time_limit_minutes: time_limit_minutes ?? 60, total_marks: total_marks ?? 100, pass_mark: pass_mark ?? 50, status: status ?? 'draft', start_date: start_date || null, end_date: end_date || null, show_answers_after: show_answers_after ?? true })
    .select()
    .single();

  if (examError) return NextResponse.json({ error: examError.message }, { status: 500 });

  if (questions?.length) {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const { data: question, error: qError } = await supabase
        .from('mock_exam_questions')
        .insert({ exam_id: exam.id, question_text: q.question_text, question_type: q.question_type ?? 'multiple_choice', marks: q.marks ?? 1, order_index: i, explanation: q.explanation })
        .select()
        .single();

      if (qError) continue;

      if (q.question_type !== 'short_answer' && q.options?.length) {
        await supabase.from('mock_exam_question_options').insert(
          q.options.map((opt: { option_text: string; is_correct: boolean }, j: number) => ({
            question_id: question.id,
            option_text: opt.option_text,
            is_correct: opt.is_correct,
            order_index: j,
          }))
        );
      }
    }
  }

  return NextResponse.json({ data: exam }, { status: 201 });
}
