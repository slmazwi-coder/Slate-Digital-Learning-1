import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { MockExamTaker } from '@/components/study-desk/MockExamTaker';
import { GraduationCap, Clock, ChevronRight } from 'lucide-react';

export default async function MockExamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: exam } = await supabase
    .from('mock_exams')
    .select('*, classes(name, subject, grade_level)')
    .eq('id', id)
    .single();

  if (!exam) notFound();

  const { data: questions } = await supabase
    .from('mock_exam_questions')
    .select('*, options:mock_exam_question_options(*)')
    .eq('exam_id', id)
    .order('order_index', { ascending: true });

  const { data: attempt } = await supabase
    .from('mock_exam_attempts')
    .select('*, answers:mock_exam_answers(*)')
    .eq('exam_id', id)
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const examWithQuestions = { ...exam, questions: questions ?? [] };

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/dashboard/learner/study-desk/mock-exams" className="hover:text-green-600">Mock Exams</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium truncate">{exam.title}</span>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center shrink-0">
                <GraduationCap className="h-5 w-5 text-yellow-600 dark:text-yellow-400" />
              </div>
              <div>
                <CardTitle className="text-xl">{exam.title}</CardTitle>
                <p className="text-sm text-slate-500 mt-0.5">{exam.subject} · {exam.grade_level}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              <Badge variant="warning"><Clock className="h-3 w-3 mr-1" />{exam.time_limit_minutes} minutes</Badge>
              <Badge variant="default">{questions?.length ?? 0} questions</Badge>
              <Badge variant="default">{exam.total_marks} marks total</Badge>
              <Badge variant="default">Pass: {exam.pass_mark}</Badge>
            </div>
            {exam.description && (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                {exam.description}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Exam</CardTitle></CardHeader>
          <CardContent>
            <MockExamTaker exam={examWithQuestions as never} existingAttempt={attempt ?? null} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
