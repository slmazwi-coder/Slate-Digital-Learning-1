'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { AlertCircle, CheckCircle2, ClipboardList } from 'lucide-react';

interface ClassOption { id: string; name: string; subject: string; }

export function CreateAssignmentForm({ classes }: { classes: ClassOption[] }) {
  const router = useRouter();
  const [form, setForm] = useState({
    class_id: '', title: '', description: '', instructions: '',
    due_date: '', due_time: '23:59', max_score: '100',
    allow_file_upload: true, allow_text_submission: true,
    file_types_allowed: ['pdf', 'doc', 'docx', 'jpg', 'png'],
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const set = (key: string, value: string | boolean | string[]) => setForm((p) => ({ ...p, [key]: value }));

  const fileTypes = ['pdf', 'doc', 'docx', 'jpg', 'jpeg', 'png', 'mp4', 'zip'];

  const toggleFileType = (type: string) => {
    setForm((p) => ({
      ...p,
      file_types_allowed: p.file_types_allowed.includes(type)
        ? p.file_types_allowed.filter((t) => t !== type)
        : [...p.file_types_allowed, type],
    }));
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (!form.class_id) { setError('Please select a class.'); return; }
    if (!form.title.trim()) { setError('Please enter a title.'); return; }
    setSaving(true); setError(null);
    const due_date = form.due_date ? `${form.due_date}T${form.due_time}:00` : null;
    try {
      const res = await fetch('/api/study-desk/assignments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, due_date, status, max_score: parseInt(form.max_score) || 100 }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to create');
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/teacher/study-desk/assignments'), 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <div className="h-14 w-14 rounded-full bg-green-100 flex items-center justify-center">
          <CheckCircle2 className="h-7 w-7 text-green-600" />
        </div>
        <p className="font-semibold text-slate-900 dark:text-white">Assignment created!</p>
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
        <input type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Assignment title" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
        <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} placeholder="What is this assignment about?" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Instructions</label>
        <textarea value={form.instructions} onChange={(e) => set('instructions', e.target.value)} rows={5} placeholder="Detailed instructions for the learner..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Due Date</label>
          <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Maximum Score</label>
          <input type="number" min="1" value={form.max_score} onChange={(e) => set('max_score', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
      </div>

      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Submission types</p>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={form.allow_text_submission} onChange={(e) => set('allow_text_submission', e.target.checked)} className="h-4 w-4 accent-green-600" />
          <span className="text-sm text-slate-600 dark:text-slate-400">Allow written text response</span>
        </label>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={form.allow_file_upload} onChange={(e) => set('allow_file_upload', e.target.checked)} className="h-4 w-4 accent-green-600" />
          <span className="text-sm text-slate-600 dark:text-slate-400">Allow file uploads</span>
        </label>

        {form.allow_file_upload && (
          <div className="pt-1">
            <p className="text-xs text-slate-500 mb-2">Allowed file types:</p>
            <div className="flex flex-wrap gap-2">
              {fileTypes.map((t) => (
                <button key={t} onClick={() => toggleFileType(t)} className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${form.file_types_allowed.includes(t) ? 'border-green-500 bg-green-50 text-green-700 dark:border-green-500 dark:bg-green-900/20 dark:text-green-400' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-slate-300'}`}>
                  .{t}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
          <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" />
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      <div className="flex gap-3 pt-2">
        <Button variant="outline" onClick={() => handleSubmit('draft')} disabled={saving} className="flex-1">Save Draft</Button>
        <Button onClick={() => handleSubmit('published')} disabled={saving} className="flex-1">
          {saving ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : <><ClipboardList className="h-4 w-4" />Publish</>}
        </Button>
      </div>
    </div>
  );
}
