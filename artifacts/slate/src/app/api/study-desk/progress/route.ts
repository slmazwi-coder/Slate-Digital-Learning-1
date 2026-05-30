import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const [hwAll, hwSubs, aAll, aSubs, assessAll, assessSubs, examAll, examAttempts] = await Promise.all([
    supabase.from('homework').select('id').in('class_id', classIds).eq('status', 'active'),
    supabase.from('homework_submissions').select('id, status').eq('learner_id', user.id),
    supabase.from('study_assignments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('study_assignment_submissions').select('id, status, percentage').eq('learner_id', user.id),
    supabase.from('assessments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('assessment_submissions').select('id, status, percentage').eq('learner_id', user.id),
    supabase.from('mock_exams').select('id').eq('status', 'published'),
    supabase.from('mock_exam_attempts').select('id, status, percentage, passed').eq('learner_id', user.id),
  ]);

  const hwTotal = hwAll.data?.length ?? 0;
  const hwDone = hwSubs.data?.filter((s) => s.status !== 'pending').length ?? 0;
  const hwPending = hwTotal - hwDone;

  const aTotal = aAll.data?.length ?? 0;
  const aDone = aSubs.data?.filter((s) => ['submitted', 'graded'].includes(s.status)).length ?? 0;

  const assessTotal = assessAll.data?.length ?? 0;
  const assessDone = assessSubs.data?.filter((s) => s.status !== 'in_progress').length ?? 0;
  const assessScores = assessSubs.data?.filter((s) => s.percentage !== null).map((s) => s.percentage as number) ?? [];
  const assessAvg = assessScores.length ? Math.round(assessScores.reduce((a, b) => a + b, 0) / assessScores.length) : null;

  const examTotal = examAll.data?.length ?? 0;
  const examDone = examAttempts.data?.filter((a) => a.status !== 'in_progress').length ?? 0;
  const examPassed = examAttempts.data?.filter((a) => a.passed).length ?? 0;

  return NextResponse.json({
    data: {
      homework: { total: hwTotal, done: hwDone, pending: hwPending },
      assignments: { total: aTotal, done: aDone, pending: aTotal - aDone },
      assessments: { total: assessTotal, done: assessDone, avgScore: assessAvg },
      mockExams: { total: examTotal, done: examDone, passed: examPassed },
    }
  });
}
