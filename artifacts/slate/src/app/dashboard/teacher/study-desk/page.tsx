import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/StatCard';
import { Button } from '@/components/ui/Button';
import { BookOpen, ClipboardList, FileText, GraduationCap, Plus, ChevronRight, Clock, Users } from 'lucide-react';

const modules = [
  { id: 'homework', label: 'Homework', href: '/dashboard/teacher/study-desk/homework', createHref: '/dashboard/teacher/study-desk/homework/create', icon: <BookOpen className="h-6 w-6" />, color: 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400', accent: 'border-blue-200 dark:border-blue-800 hover:border-blue-400' },
  { id: 'assignments', label: 'Assignments', href: '/dashboard/teacher/study-desk/assignments', createHref: '/dashboard/teacher/study-desk/assignments/create', icon: <ClipboardList className="h-6 w-6" />, color: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400', accent: 'border-purple-200 dark:border-purple-800 hover:border-purple-400' },
  { id: 'assessments', label: 'Assessments', href: '/dashboard/teacher/study-desk/assessments', createHref: '/dashboard/teacher/study-desk/assessments/create', icon: <FileText className="h-6 w-6" />, color: 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400', accent: 'border-green-200 dark:border-green-800 hover:border-green-400' },
  { id: 'mock-exams', label: 'Mock Exams', href: '/dashboard/teacher/study-desk/mock-exams', createHref: '/dashboard/teacher/study-desk/mock-exams/create', icon: <GraduationCap className="h-6 w-6" />, color: 'bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400', accent: 'border-yellow-200 dark:border-yellow-800 hover:border-yellow-400' },
];

export default async function TeacherStudyDeskPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const [hwResult, aResult, assessResult, examResult] = await Promise.all([
    supabase.from('homework').select('id, status').eq('teacher_id', user.id),
    supabase.from('study_assignments').select('id, status').eq('teacher_id', user.id),
    supabase.from('assessments').select('id, status').eq('teacher_id', user.id),
    supabase.from('mock_exams').select('id, status').eq('teacher_id', user.id),
  ]);

  const [hwSubResult, aSubResult, assessSubResult] = await Promise.all([
    supabase.from('homework_submissions').select('id, status, homework:homework_id(teacher_id)').eq('status', 'submitted'),
    supabase.from('study_assignment_submissions').select('id, status, assignment:assignment_id(teacher_id)').eq('status', 'submitted'),
    supabase.from('assessment_submissions').select('id, status, assessment:assessment_id(teacher_id)').eq('status', 'submitted'),
  ]);

  const hwCount = hwResult.data?.length ?? 0;
  const aCount = aResult.data?.length ?? 0;
  const assessCount = assessResult.data?.length ?? 0;
  const examCount = examResult.data?.length ?? 0;

  const pendingReviews = (hwSubResult.data?.length ?? 0) + (aSubResult.data?.length ?? 0);

  const counts: Record<string, number> = {
    homework: hwCount,
    assignments: aCount,
    assessments: assessCount,
    'mock-exams': examCount,
  };

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">📚 Study Desk</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">Create and manage homework, assignments, assessments, and exams</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Homework" value={hwCount} icon={<BookOpen className="h-5 w-5" />} iconColor="bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400" />
          <StatCard label="Assignments" value={aCount} icon={<ClipboardList className="h-5 w-5" />} iconColor="bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400" />
          <StatCard label="Assessments" value={assessCount} icon={<FileText className="h-5 w-5" />} iconColor="bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400" />
          <StatCard label="Pending Reviews" value={pendingReviews} icon={<Clock className="h-5 w-5" />} iconColor="bg-yellow-100 text-yellow-600 dark:bg-yellow-900/30 dark:text-yellow-400" trend={pendingReviews > 0 ? 'up' : 'neutral'} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {modules.map((mod) => (
            <Card key={mod.id} className={`border-2 transition-all hover:shadow-sm ${mod.accent}`}>
              <CardContent className="pt-5">
                <div className="flex items-start justify-between mb-3">
                  <div className={`h-11 w-11 rounded-xl flex items-center justify-center ${mod.color}`}>
                    {mod.icon}
                  </div>
                  <Link href={mod.createHref}>
                    <Button size="sm" variant="outline">
                      <Plus className="h-3.5 w-3.5" />Create
                    </Button>
                  </Link>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{mod.label}</h3>
                    <p className="text-sm text-slate-500 mt-0.5">{counts[mod.id]} created</p>
                  </div>
                  <Link href={mod.href} className="flex items-center gap-1 text-sm text-green-600 dark:text-green-400 hover:underline font-medium">
                    Manage <ChevronRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {pendingReviews > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-yellow-500" />Pending Reviews
              </CardTitle>
              <CardDescription>Students are waiting for your feedback</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-3">
                {(hwSubResult.data?.length ?? 0) > 0 && (
                  <Link href="/dashboard/teacher/study-desk/homework">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800">
                      <BookOpen className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-medium text-blue-800 dark:text-blue-300">{hwSubResult.data?.length} homework</span>
                    </div>
                  </Link>
                )}
                {(aSubResult.data?.length ?? 0) > 0 && (
                  <Link href="/dashboard/teacher/study-desk/assignments">
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800">
                      <ClipboardList className="h-4 w-4 text-purple-600" />
                      <span className="text-sm font-medium text-purple-800 dark:text-purple-300">{aSubResult.data?.length} assignments</span>
                    </div>
                  </Link>
                )}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
