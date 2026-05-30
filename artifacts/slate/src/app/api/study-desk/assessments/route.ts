import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('assessments')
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
  const { class_id, title, description, due_date, time_limit_minutes, status, shuffle_questions, show_results_immediately, max_attempts, total_points, questions } = body;

  if (!class_id || !title) return NextResponse.json({ error: 'class_id and title are required' }, { status: 400 });

  const { data: assessment, error: assessError } = await supabase
    .from('assessments')
    .insert({ class_id, teacher_id: user.id, title, description, due_date, time_limit_minutes, status: status ?? 'draft', shuffle_questions: shuffle_questions ?? false, show_results_immediately: show_results_immediately ?? true, max_attempts: max_attempts ?? 1, total_points: total_points ?? 0 })
    .select()
    .single();

  if (assessError) return NextResponse.json({ error: assessError.message }, { status: 500 });

  if (questions && questions.length > 0) {
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      const { data: question, error: qError } = await supabase
        .from('assessment_questions')
        .insert({ assessment_id: assessment.id, question_text: q.question_text, question_type: q.question_type, points: q.points ?? 1, order_index: i, explanation: q.explanation })
        .select()
        .single();

      if (qError) continue;

      if (q.question_type === 'multiple_choice' && q.options?.length) {
        await supabase.from('assessment_question_options').insert(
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

  return NextResponse.json({ data: assessment }, { status: 201 });
}
