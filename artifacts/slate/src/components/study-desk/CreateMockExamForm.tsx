'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { AlertCircle, CheckCircle2, Plus, Trash2, ChevronDown, ChevronUp, GraduationCap } from 'lucide-react';

interface ClassOption { id: string; name: string; subject: string; grade_level: string; }

interface ExamOption { id: string; option_text: string; is_correct: boolean; }
interface ExamQuestion { id: string; question_text: string; question_type: 'multiple_choice' | 'short_answer'; marks: number; explanation: string; options: ExamOption[]; }

function newQ(): ExamQuestion {
  return {
    id: crypto.randomUUID(), question_text: '', question_type: 'multiple_choice', marks: 2, explanation: '',
    options: [
      { id: crypto.randomUUID(), option_text: '', is_correct: true },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
    ],
  };
}

export function CreateMockExamForm({ classes }: { classes: ClassOption[] }) {
  const router = useRouter();
  const [step, setStep] = useState<'info' | 'questions'>('info');
  const [form, setForm] = useState({ class_id: '', title: '', description: '', subject: '', grade_level: '', time_limit_minutes: '60', total_marks: '100', pass_mark: '50', start_date: '', end_date: '', show_answers_after: true });
  const [questions, setQuestions] = useState<ExamQuestion[]>([newQ()]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set([questions[0].id]));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const set = (k: string, v: string | boolean) => setForm((p) => ({ ...p, [k]: v }));
  const totalMarks = questions.reduce((acc, q) => acc + (q.marks || 0), 0);
  const toggleExpand = (id: string) => setExpanded((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const updateQ = (id: string, u: Partial<ExamQuestion>) => setQuestions((p) => p.map((q) => q.id === id ? { ...q, ...u } : q));
  const updateOpt = (qId: string, oId: string, text: string) => setQuestions((p) => p.map((q) => q.id === qId ? { ...q, options: q.options.map((o) => o.id === oId ? { ...o, option_text: text } : o) } : q));
  const setCorrect = (qId: string, oId: string) => setQuestions((p) => p.map((q) => q.id === qId ? { ...q, options: q.options.map((o) => ({ ...o, is_correct: o.id === oId })) } : q));

  const handleInfoNext = () => {
    if (!form.title.trim()) { setError('Please enter an exam title.'); return; }
    if (!form.time_limit_minutes) { setError('Please set a time limit.'); return; }
    setError(null); setStep('questions');
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    if (questions.some((q) => !q.question_text.trim())) { setError('All questions must have text.'); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch('/api/study-desk/mock-exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, status, time_limit_minutes: parseInt(form.time_limit_minutes), total_marks: totalMarks || parseInt(form.total_marks), pass_mark: parseInt(form.pass_mark), class_id: form.class_id || null, questions }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to create');
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/teacher/study-desk/mock-exams'), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <div className="h-14 w-14 rounded-full bg-green-100 flex items-center justify-center"><CheckCircle2 className="h-7 w-7 text-green-600" /></div>
        <p className="font-semibold text-slate-900 dark:text-white">Mock exam created!</p>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="space-y-5">
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title *</label>
          <input type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="e.g. Grade 10 Mathematics Paper 1 Mock" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Subject</label>
            <input type="text" value={form.subject} onChange={(e) => set('subject', e.target.value)} placeholder="Mathematics" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Grade</label>
            <input type="text" value={form.grade_level} onChange={(e) => set('grade_level', e.target.value)} placeholder="Grade 10" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
        </div>
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Class (optional)</label>
          <select value={form.class_id} onChange={(e) => set('class_id', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">All learners (no specific class)</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.subject}</option>)}
          </select>
        </div>
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Time Limit (min) *</label>
            <input type="number" min="10" value={form.time_limit_minutes} onChange={(e) => set('time_limit_minutes', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Total Marks</label>
            <input type="number" min="1" value={form.total_marks} onChange={(e) => set('total_marks', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Pass Mark</label>
            <input type="number" min="1" value={form.pass_mark} onChange={(e) => set('pass_mark', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Available From</label>
            <input type="datetime-local" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Available Until</label>
            <input type="datetime-local" value={form.end_date} onChange={(e) => set('end_date', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer p-3 rounded-xl border border-slate-200 dark:border-slate-700">
          <input type="checkbox" checked={form.show_answers_after} onChange={(e) => set('show_answers_after', e.target.checked)} className="h-4 w-4 accent-green-600" />
          <span className="text-sm text-slate-600 dark:text-slate-400">Show correct answers and explanations after submission</span>
        </label>
        {error && <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200"><AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}
        <Button onClick={handleInfoNext} className="w-full">Next: Add Questions →</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setStep('info')} className="text-sm text-green-600 hover:underline">← Back</button>
        <div className="text-sm text-slate-500">{questions.length} questions · {totalMarks} marks total</div>
      </div>
      <div className="space-y-3">
        {questions.map((q, i) => (
          <div key={q.id} className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => toggleExpand(q.id)}>
              <div className="h-7 w-7 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center text-xs font-bold text-yellow-700 dark:text-yellow-400 shrink-0">{i + 1}</div>
              <p className="flex-1 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{q.question_text || 'New question...'}</p>
              <span className="text-xs text-slate-500">{q.marks} mark{q.marks !== 1 ? 's' : ''}</span>
              {expanded.has(q.id) ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </div>
            {expanded.has(q.id) && (
              <div className="px-4 pb-4 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <select value={q.question_type} onChange={(e) => updateQ(q.id, { question_type: e.target.value as ExamQuestion['question_type'] })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="short_answer">Short Answer</option>
                  </select>
                  <input type="number" min="1" value={q.marks} onChange={(e) => updateQ(q.id, { marks: parseInt(e.target.value) || 1 })} placeholder="Marks" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <textarea value={q.question_text} onChange={(e) => updateQ(q.id, { question_text: e.target.value })} rows={2} placeholder="Question..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
                {q.question_type === 'multiple_choice' && (
                  <div className="space-y-2">
                    {q.options.map((opt) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <button onClick={() => setCorrect(q.id, opt.id)} className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${opt.is_correct ? 'border-green-500 bg-green-500' : 'border-slate-300'}`}>
                          {opt.is_correct && <div className="h-2 w-2 rounded-full bg-white" />}
                        </button>
                        <input type="text" value={opt.option_text} onChange={(e) => updateOpt(q.id, opt.id, e.target.value)} placeholder={`Option ${q.options.indexOf(opt) + 1}`} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500" />
                      </div>
                    ))}
                  </div>
                )}
                <input type="text" value={q.explanation} onChange={(e) => updateQ(q.id, { explanation: e.target.value })} placeholder="Answer explanation..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                <div className="flex justify-end">
                  <button onClick={() => setQuestions((p) => p.filter((qq) => qq.id !== q.id))} disabled={questions.length === 1} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 disabled:opacity-30">
                    <Trash2 className="h-3.5 w-3.5" />Remove
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      <button onClick={() => { const q = newQ(); setQuestions((p) => [...p, q]); setExpanded((p) => new Set([...p, q.id])); }} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-yellow-300 dark:border-yellow-700 text-yellow-600 dark:text-yellow-400 hover:bg-yellow-50 dark:hover:bg-yellow-900/10 transition-colors text-sm font-medium">
        <Plus className="h-4 w-4" />Add Question
      </button>
      {error && <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200"><AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}
      <div className="flex gap-3">
        <Button variant="outline" onClick={() => handleSubmit('draft')} disabled={saving} className="flex-1">Save Draft</Button>
        <Button onClick={() => handleSubmit('published')} disabled={saving} className="flex-1">
          {saving ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : <><GraduationCap className="h-4 w-4" />Publish Exam</>}
        </Button>
      </div>
    </div>
  );
}
