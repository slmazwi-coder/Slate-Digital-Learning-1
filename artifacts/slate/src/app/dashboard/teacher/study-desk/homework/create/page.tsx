import { redirect } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { CreateHomeworkForm } from '@/components/study-desk/CreateHomeworkForm';
import { ChevronRight } from 'lucide-react';

export default async function CreateHomeworkPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
  if (!profile) redirect('/role-select');
  if (profile.role !== 'teacher') redirect(`/dashboard/${profile.role}`);

  const { data: classes } = await supabase
    .from('classes').select('id, name, subject, grade_level').eq('teacher_id', user.id).order('name');

  return (
    <DashboardLayout role="teacher" userName={profile.full_name} userEmail={user.email ?? ''} userAvatar={profile.avatar_url}>
      <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
        <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
          <Link href="/dashboard/teacher/study-desk" className="hover:text-green-600">Study Desk</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <Link href="/dashboard/teacher/study-desk/homework" className="hover:text-green-600">Homework</Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-slate-900 dark:text-white font-medium">Create</span>
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Create Homework</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Set homework for your class with optional timer and reminders</p>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Homework Details</CardTitle>
            <CardDescription>Fill in the details below — learners will see this when they open the homework</CardDescription>
          </CardHeader>
          <CardContent>
            <CreateHomeworkForm classes={classes ?? []} />
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
