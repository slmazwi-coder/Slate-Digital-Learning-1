import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDate } from '@/lib/utils';
import { BookOpen, Plus, ChevronRight, Clock, Users } from 'lucide-react';

export default async function TeacherHomeworkPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: homeworkList } = await supabase
    .from('homework')
    .select('*, classes(name, subject)')
    .eq('teacher_id', user.id)
    .order('created_at', { ascending: false });

  const hwIds = homeworkList?.map((h) => h.id) ?? [];
  const { data: submissionCounts } = await supabase
    .from('homework_submissions')
    .select('homework_id, status')
    .in('homework_id', hwIds);

  const subCountMap = new Map<string, { total: number; submitted: number; graded: number }>();
  submissionCounts?.forEach((s) => {
    const existing = subCountMap.get(s.homework_id) ?? { total: 0, submitted: 0, graded: 0 };
    existing.total++;
    if (s.status === 'submitted') existing.submitted++;
    if (s.status === 'graded') existing.graded++;
    subCountMap.set(s.homework_id, existing);
  });

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="space-y-6 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/teacher/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Homework</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Homework</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1">{homeworkList?.length ?? 0} created</p>
          </div>
          <Link href="/dashboard/teacher/study-desk/homework/create">
            <Button size="sm"><Plus className="h-4 w-4" />New Homework</Button>
          </Link>
        </div>

        {homeworkList?.length ? (
          <Card>
            <CardContent className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
              {homeworkList.map((hw) => {
                const cls = hw.classes as Record<string, string> | null;
                const counts = subCountMap.get(hw.id);
                const pendingReview = counts?.submitted ?? 0;
                return (
                  <div key={hw.id} className="flex items-center gap-4 py-4 first:pt-2 last:pb-2">
                    <div className="h-10 w-10 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
                      <BookOpen className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{hw.title}</p>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                        <span>{cls?.subject} · {cls?.name}</span>
                        {hw.due_date && <><span>·</span><Clock className="h-3 w-3" /><span>{formatDate(hw.due_date)}</span></>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {pendingReview > 0 && <Badge variant="warning"><Users className="h-3 w-3 mr-0.5" />{pendingReview} to review</Badge>}
                      <Badge variant={hw.status === 'active' ? 'success' : hw.status === 'draft' ? 'default' : 'error'}>{hw.status}</Badge>
                      <span className="text-xs text-slate-500">{hw.points}pts</span>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col items-center gap-3 py-16">
            <BookOpen className="h-12 w-12 text-slate-300" />
            <p className="text-slate-500 font-medium">No homework yet</p>
            <Link href="/dashboard/teacher/study-desk/homework/create">
              <Button size="sm"><Plus className="h-4 w-4" />Create first homework</Button>
            </Link>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
