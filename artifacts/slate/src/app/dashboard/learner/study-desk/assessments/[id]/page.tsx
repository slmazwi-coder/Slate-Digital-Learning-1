import { redirect, notFound } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { AssessmentTaker } from '@/components/study-desk/AssessmentTaker';
import { formatDate } from '@/lib/utils';
import { FileText, Clock, Calendar, ChevronRight } from 'lucide-react';

export default async function AssessmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: assessment } = await supabase
    .from('assessments')
    .select('*, classes(name, subject, grade_level)')
    .eq('id', id)
    .single();

  if (!assessment) notFound();

  const { data: questions } = await supabase
    .from('assessment_questions')
    .select('*, options:assessment_question_options(*)')
    .eq('assessment_id', id)
    .order('order_index', { ascending: true });

  const { data: submission } = await supabase
    .from('assessment_submissions')
    .select('*, answers:assessment_answers(*)')
    .eq('assessment_id', id)
    .eq('learner_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  const cls = assessment.classes as Record<string, string> | null;
  const assessmentWithQuestions = { ...assessment, questions: questions ?? [] };

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/learner/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/dashboard/learner/study-desk/assessments" className="hover:text-green-600">Assessments</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium truncate">{assessment.title}</span>
        </div>

        <Card>
          <CardHeader>
            <div className="flex items-start gap-3">
              <div className="h-11 w-11 rounded-xl bg-green-100 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5 text-green-600 dark:text-green-400" />
              </div>
              <div>
                <CardTitle className="text-xl">{assessment.title}</CardTitle>
                <p className="text-sm text-slate-500 mt-0.5">{cls?.subject} · {cls?.name}</p>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3 text-sm">
              {assessment.due_date && (
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <Calendar className="h-4 w-4" /><span>Due {formatDate(assessment.due_date)}</span>
                </div>
              )}
              {assessment.time_limit_minutes && (
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                  <Clock className="h-4 w-4" /><span>{assessment.time_limit_minutes} minute limit</span>
                </div>
              )}
              <Badge variant="default">{questions?.length ?? 0} questions</Badge>
              <Badge variant="default">{assessment.total_points} total points</Badge>
            </div>
            {assessment.description && (
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                {assessment.description}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Assessment</CardTitle></CardHeader>
          <CardContent>
            <AssessmentTaker assessment={assessmentWithQuestions as never} existingSubmission={submission ?? null} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
