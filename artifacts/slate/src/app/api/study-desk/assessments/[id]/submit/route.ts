import { createClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const { answers } = body;

  const { data: assessment } = await supabase
    .from('assessments')
    .select('id, show_results_immediately, max_attempts, total_points')
    .eq('id', id)
    .single();

  if (!assessment) return NextResponse.json({ error: 'Assessment not found' }, { status: 404 });

  const { data: questions } = await supabase
    .from('assessment_questions')
    .select('*, options:assessment_question_options(*)')
    .eq('assessment_id', id);

  const { data: existingSubmission } = await supabase
    .from('assessment_submissions')
    .select('id, attempt_number')
    .eq('assessment_id', id)
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const attemptNumber = (existingSubmission?.attempt_number ?? 0) + 1;

  const { data: submission, error: subError } = await supabase
    .from('assessment_submissions')
    .insert({ assessment_id: id, learner_id: user.id, status: 'submitted', started_at: new Date().toISOString(), submitted_at: new Date().toISOString(), attempt_number: attemptNumber })
    .select()
    .single();

  if (subError) return NextResponse.json({ error: subError.message }, { status: 500 });

  let totalScore = 0;
  const answerRecords = [];
  const reviewAnswers = [];

  for (const q of questions ?? []) {
    const answer = answers[q.id];
    let isCorrect: boolean | null = null;
    let pointsEarned = 0;
    let selectedOptionId: string | null = null;
    let textAnswer: string | null = null;

    if (q.question_type === 'multiple_choice' && answer) {
      selectedOptionId = answer;
      const correctOption = q.options?.find((o: { is_correct: boolean }) => o.is_correct);
      isCorrect = correctOption?.id === answer;
      pointsEarned = isCorrect ? q.points : 0;
      totalScore += pointsEarned;
    } else if (q.question_type === 'short_answer' || q.question_type === 'essay') {
      textAnswer = answer ?? null;
      isCorrect = null;
    }

    answerRecords.push({
      submission_id: submission.id,
      question_id: q.id,
      selected_option_id: selectedOptionId,
      text_answer: textAnswer,
      is_correct: isCorrect,
      points_earned: pointsEarned,
    });

    if (assessment.show_results_immediately) {
      reviewAnswers.push({
        question_id: q.id,
        selected_option_id: selectedOptionId,
        text_answer: textAnswer,
        is_correct: isCorrect,
        points_earned: pointsEarned,
      });
    }
  }

  await supabase.from('assessment_answers').insert(answerRecords);

  const totalPoints = assessment.total_points || questions?.reduce((acc: number, q: { points: number }) => acc + q.points, 0) || 1;
  const percentage = Math.round((totalScore / totalPoints) * 100);

  await supabase
    .from('assessment_submissions')
    .update({ score: totalScore, total_points: totalPoints, percentage })
    .eq('id', submission.id);

  if (!assessment.show_results_immediately) {
    return NextResponse.json({ data: { submitted: true } });
  }

  return NextResponse.json({
    result: {
      score: totalScore,
      total: totalPoints,
      percentage,
      answers: reviewAnswers.map((a) => ({
        ...a,
        question_id: a.question_id,
        options: questions?.find((q: { id: string }) => q.id === a.question_id)?.options,
      })),
    }
  });
}
