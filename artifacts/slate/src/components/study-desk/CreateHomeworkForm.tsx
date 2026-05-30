'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { AlertCircle, CheckCircle2, Clock, BookOpen } from 'lucide-react';

interface ClassOption { id: string; name: string; subject: string; }

interface CreateHomeworkFormProps {
  classes: ClassOption[];
}

export function CreateHomeworkForm({ classes }: CreateHomeworkFormProps) {
  const router = useRouter();
  const [form, setForm] = useState({
    class_id: '',
    title: '',
    description: '',
    instructions: '',
    due_date: '',
    due_time: '23:59',
    timer_minutes: '',
    points: '10',
    status: 'active' as 'draft' | 'active',
    reminder_enabled: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const set = (key: string, value: string | boolean) => setForm((p) => ({ ...p, [key]: value }));

  const handleSubmit = async (status: 'draft' | 'active') => {
    if (!form.class_id) { setError('Please select a class.'); return; }
    if (!form.title.trim()) { setError('Please enter a title.'); return; }
    setSaving(true);
    setError(null);

    const due_date = form.due_date ? `${form.due_date}T${form.due_time}:00` : null;

    try {
      const res = await fetch('/api/study-desk/homework', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, due_date, status, timer_minutes: form.timer_minutes ? parseInt(form.timer_minutes) : null, points: parseInt(form.points) || 10 }),
      });
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error ?? 'Failed to create homework');
      }
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/teacher/study-desk/homework'), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <div className="h-14 w-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
          <CheckCircle2 className="h-7 w-7 text-green-600 dark:text-green-400" />
        </div>
        <p className="font-semibold text-slate-900 dark:text-white">Homework created!</p>
        <p className="text-sm text-slate-500">Redirecting...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Class *</label>
        <select value={form.class_id} onChange={(e) => set('class_id', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
          <option value="">Select a class...</option>
          {classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.subject}</option>)}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title *</label>
        <input type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Chapter 5 Review Questions" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
        <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} placeholder="Brief description of the homework task..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Instructions</label>
        <textarea value={form.instructions} onChange={(e) => set('instructions', e.target.value)} rows={4} placeholder="Step-by-step instructions for learners..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Due Date</label>
          <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Due Time</label>
          <input type="time" value={form.due_time} onChange={(e) => set('due_time', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
            <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />Timer (minutes, optional)</span>
          </label>
          <input type="number" min="1" max="180" value={form.timer_minutes} onChange={(e) => set('timer_minutes', e.target.value)} placeholder="No timer" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          <p className="text-xs text-slate-400 mt-1">Set to auto-submit when timer expires</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Points</label>
          <input type="number" min="1" value={form.points} onChange={(e) => set('points', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
      </div>

      <div className="flex items-center gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
        <input type="checkbox" id="reminder" checked={form.reminder_enabled} onChange={(e) => set('reminder_enabled', e.target.checked)} className="h-4 w-4 accent-green-600" />
        <label htmlFor="reminder" className="text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
          Send reminders to learners before due date
        </label>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={() => handleSubmit('draft')} disabled={saving} className="flex-1">
          Save as Draft
        </Button>
        <Button onClick={() => handleSubmit('active')} disabled={saving} className="flex-1">
          {saving ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : <><BookOpen className="h-4 w-4" />Publish Homework</>}
        </Button>
      </div>
    </div>
  );
}
