import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { attempt_id, answers, timed_out } = body;

  const { data: exam } = await supabase
    .from('mock_exams')
    .select('id, pass_mark, total_marks, show_answers_after')
    .eq('id', id)
    .single();

  if (!exam) return NextResponse.json({ error: 'Exam not found' }, { status: 404 });

  const { data: questions } = await supabase
    .from('mock_exam_questions')
    .select('*, options:mock_exam_question_options(*)')
    .eq('exam_id', id)
    .order('order_index', { ascending: true });

  let score = 0;
  const answerRecords = [];
  const reviewAnswers = [];

  for (const q of questions ?? []) {
    const answer = answers?.[q.id];
    let isCorrect: boolean | null = null;
    let marksEarned = 0;
    let selectedOptionId: string | null = null;
    let textAnswer: string | null = null;

    if (q.question_type === 'multiple_choice' && answer) {
      selectedOptionId = answer;
      const correct = q.options?.find((o: { is_correct: boolean }) => o.is_correct);
      isCorrect = correct?.id === answer;
      marksEarned = isCorrect ? q.marks : 0;
      score += marksEarned;
    } else if (q.question_type === 'short_answer' && answer) {
      textAnswer = answer;
    }

    answerRecords.push({ attempt_id, question_id: q.id, selected_option_id: selectedOptionId, text_answer: textAnswer, is_correct: isCorrect, marks_earned: marksEarned });

    if (exam.show_answers_after) {
      reviewAnswers.push({ question_id: q.id, selected_option_id: selectedOptionId, text_answer: textAnswer, is_correct: isCorrect, marks_earned: marksEarned });
    }
  }

  await supabase.from('mock_exam_answers').insert(answerRecords);

  const totalMarks = exam.total_marks;
  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
  const passed = score >= exam.pass_mark;
  const status = timed_out ? 'timed_out' : 'submitted';

  const { data: attempt, error } = await supabase
    .from('mock_exam_attempts')
    .update({ status, score, total_marks: totalMarks, percentage, passed, submitted_at: new Date().toISOString() })
    .eq('id', attempt_id)
    .eq('learner_id', user.id)
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const attemptWithAnswers = exam.show_answers_after ? { ...attempt, answers: reviewAnswers } : attempt;
  return NextResponse.json({ attempt: attemptWithAnswers });
}
