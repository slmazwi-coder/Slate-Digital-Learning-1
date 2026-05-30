import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/Badge';
import {
  BookOpen, ClipboardList, FileText, GraduationCap, Camera, BarChart2,
  ChevronRight, Clock, CheckCircle2, AlertCircle,
} from 'lucide-react';

const modules = [
  {
    id: 'homework',
    label: 'Homework',
    description: 'Complete and submit homework set by your teachers',
    href: '/dashboard/learner/study-desk/homework',
    icon: <BookOpen className="h-7 w-7" />,
    color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
    accent: 'border-blue-200 dark:border-blue-800 hover:border-blue-400 dark:hover:border-blue-600',
  },
  {
    id: 'assignments',
    label: 'Assignments',
    description: 'Submit written work and file uploads for grading',
    href: '/dashboard/learner/study-desk/assignments',
    icon: <ClipboardList className="h-7 w-7" />,
    color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
    accent: 'border-purple-200 dark:border-purple-800 hover:border-purple-400 dark:hover:border-purple-600',
  },
  {
    id: 'assessments',
    label: 'Assessments',
    description: 'Answer MCQ, short answer, and essay questions',
    href: '/dashboard/learner/study-desk/assessments',
    icon: <FileText className="h-7 w-7" />,
    color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
    accent: 'border-green-200 dark:border-green-800 hover:border-green-400 dark:hover:border-green-600',
  },
  {
    id: 'mock-exams',
    label: 'Mock Exams',
    description: 'Timed exams with auto-marking and analytics',
    href: '/dashboard/learner/study-desk/mock-exams',
    icon: <GraduationCap className="h-7 w-7" />,
    color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400',
    accent: 'border-yellow-200 dark:border-yellow-800 hover:border-yellow-400 dark:hover:border-yellow-600',
  },
  {
    id: 'scan-submit',
    label: 'Scan & Submit',
    description: 'Upload photos or scans of handwritten work',
    href: '/dashboard/learner/study-desk/scan-submit',
    icon: <Camera className="h-7 w-7" />,
    color: 'bg-rose-100 text-rose-600 dark:bg-rose-900/30 dark:text-rose-400',
    accent: 'border-rose-200 dark:border-rose-800 hover:border-rose-400 dark:hover:border-rose-600',
  },
  {
    id: 'progress',
    label: 'My Progress',
    description: 'Track your completion rates and performance',
    href: '/dashboard/learner/study-desk/progress',
    icon: <BarChart2 className="h-7 w-7" />,
    color: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400',
    accent: 'border-cyan-200 dark:border-cyan-800 hover:border-cyan-400 dark:hover:border-cyan-600',
  },
];

export default async function StudyDeskPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'learner') redirect(`/dashboard/${profile.role}`);

  const { data: enrollments } = await supabase
    .from('enrollments').select('class_id').eq('learner_id', user.id).eq('status', 'active');
  const classIds = enrollments?.map((e) => e.class_id) ?? [];

  const [hwResult, assignResult, assessResult, examResult] = await Promise.all([
    supabase.from('homework').select('id').in('class_id', classIds).eq('status', 'active'),
    supabase.from('study_assignments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('assessments').select('id').in('class_id', classIds).eq('status', 'published'),
    supabase.from('mock_exams').select('id').eq('status', 'published'),
  ]);

  const [hwSubResult, aSubResult, assessSubResult, examAttemptResult] = await Promise.all([
    supabase.from('homework_submissions').select('id, status').eq('learner_id', user.id),
    supabase.from('study_assignment_submissions').select('id, status').eq('learner_id', user.id),
    supabase.from('assessment_submissions').select('id, status').eq('learner_id', user.id),
    supabase.from('mock_exam_attempts').select('id, status').eq('learner_id', user.id),
  ]);

  const hwTotal = hwResult.data?.length ?? 0;
  const hwDone = hwSubResult.data?.filter((s) => s.status !== 'pending').length ?? 0;
  const hwPending = hwTotal - hwDone;

  const aTotal = assignResult.data?.length ?? 0;
  const aDone = aSubResult.data?.filter((s) => s.status === 'submitted' || s.status === 'graded').length ?? 0;
  const aPending = aTotal - aDone;

  const assessTotal = assessResult.data?.length ?? 0;
  const assessDone = assessSubResult.data?.filter((s) => s.status !== 'in_progress').length ?? 0;

  const examTotal = examResult.data?.length ?? 0;
  const examDone = examAttemptResult.data?.filter((a) => a.status !== 'in_progress').length ?? 0;

  const counts: Record<string, { total: number; pending?: number; done?: number }> = {
    homework: { total: hwTotal, pending: hwPending, done: hwDone },
    assignments: { total: aTotal, pending: aPending, done: aDone },
    assessments: { total: assessTotal, done: assessDone },
    'mock-exams': { total: examTotal, done: examDone },
  };

  return (
    <DashboardLayout role="learner" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            📚 Study Desk
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Your personal learning workspace — homework, assignments, assessments, and exams
          </p>
        </div>

        {(hwPending > 0 || aPending > 0) && (
          <div className="flex items-center gap-3 p-4 rounded-xl bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800">
            <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 shrink-0" />
            <div className="flex-1">
              <p className="font-medium text-yellow-800 dark:text-yellow-300 text-sm">You have pending work</p>
              <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-0.5">
                {hwPending > 0 && `${hwPending} homework`}{hwPending > 0 && aPending > 0 && ' · '}{aPending > 0 && `${aPending} assignment${aPending > 1 ? 's' : ''}`} need{aPending + hwPending === 1 ? 's' : ''} your attention
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {modules.map((mod) => {
            const count = counts[mod.id];
            return (
              <Link
                key={mod.id}
                href={mod.href}
                className={`group flex flex-col p-5 rounded-2xl border-2 bg-white dark:bg-slate-900 transition-all hover:shadow-md ${mod.accent}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className={`h-12 w-12 rounded-xl flex items-center justify-center ${mod.color}`}>
                    {mod.icon}
                  </div>
                  <ChevronRight className="h-5 w-5 text-slate-300 dark:text-slate-600 group-hover:text-slate-500 dark:group-hover:text-slate-400 transition-colors mt-1" />
                </div>
                <h3 className="font-semibold text-slate-900 dark:text-white">{mod.label}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 flex-1">{mod.description}</p>

                {count && (
                  <div className="mt-4 flex items-center gap-2 flex-wrap">
                    {count.total > 0 && (
                      <Badge variant="default">{count.total} available</Badge>
                    )}
                    {count.pending !== undefined && count.pending > 0 && (
                      <Badge variant="warning">{count.pending} pending</Badge>
                    )}
                    {count.done !== undefined && count.done > 0 && (
                      <Badge variant="success">
                        <CheckCircle2 className="h-3 w-3 mr-0.5" />{count.done} done
                      </Badge>
                    )}
                    {count.total === 0 && (
                      <span className="text-xs text-slate-400">Nothing yet</span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </div>

        <div className="p-5 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 text-white">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="h-5 w-5 opacity-80" />
            <h3 className="font-semibold">Study Tip</h3>
          </div>
          <p className="text-sm opacity-90">
            Complete your homework first — it counts towards your participation grade and helps you prepare for assessments and mock exams.
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
