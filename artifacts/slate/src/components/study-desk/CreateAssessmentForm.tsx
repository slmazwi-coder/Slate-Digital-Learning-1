'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button';
import { AlertCircle, CheckCircle2, Plus, Trash2, ChevronDown, ChevronUp, FileText } from 'lucide-react';

interface ClassOption { id: string; name: string; subject: string; }

interface QuestionOption { id: string; option_text: string; is_correct: boolean; }
interface Question {
  id: string; question_text: string; question_type: 'multiple_choice' | 'short_answer' | 'essay';
  points: number; explanation: string; options: QuestionOption[];
}

function newQuestion(): Question {
  return {
    id: crypto.randomUUID(), question_text: '', question_type: 'multiple_choice',
    points: 1, explanation: '',
    options: [
      { id: crypto.randomUUID(), option_text: '', is_correct: true },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
      { id: crypto.randomUUID(), option_text: '', is_correct: false },
    ],
  };
}

export function CreateAssessmentForm({ classes }: { classes: ClassOption[] }) {
  const router = useRouter();
  const [step, setStep] = useState<'info' | 'questions'>('info');
  const [form, setForm] = useState({ class_id: '', title: '', description: '', due_date: '', time_limit_minutes: '', max_attempts: '1', shuffle_questions: false, show_results_immediately: true });
  const [questions, setQuestions] = useState<Question[]>([newQuestion()]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set([questions[0].id]));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const set = (k: string, v: string | boolean) => setForm((p) => ({ ...p, [k]: v }));
  const totalPoints = questions.reduce((acc, q) => acc + (q.points || 0), 0);

  const toggleExpand = (id: string) => setExpanded((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; });

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions((prev) => prev.map((q) => q.id === id ? { ...q, ...updates } : q));
  };

  const updateOption = (qId: string, oId: string, text: string) => {
    setQuestions((prev) => prev.map((q) => q.id === qId ? { ...q, options: q.options.map((o) => o.id === oId ? { ...o, option_text: text } : o) } : q));
  };

  const setCorrectOption = (qId: string, oId: string) => {
    setQuestions((prev) => prev.map((q) => q.id === qId ? { ...q, options: q.options.map((o) => ({ ...o, is_correct: o.id === oId })) } : q));
  };

  const addOption = (qId: string) => {
    setQuestions((prev) => prev.map((q) => q.id === qId ? { ...q, options: [...q.options, { id: crypto.randomUUID(), option_text: '', is_correct: false }] } : q));
  };

  const removeOption = (qId: string, oId: string) => {
    setQuestions((prev) => prev.map((q) => q.id === qId ? { ...q, options: q.options.filter((o) => o.id !== oId) } : q));
  };

  const addQuestion = () => {
    const q = newQuestion();
    setQuestions((prev) => [...prev, q]);
    setExpanded((p) => new Set([...p, q.id]));
  };

  const removeQuestion = (id: string) => {
    setQuestions((prev) => prev.filter((q) => q.id !== id));
    setExpanded((p) => { const n = new Set(p); n.delete(id); return n; });
  };

  const handleInfoNext = () => {
    if (!form.class_id) { setError('Please select a class.'); return; }
    if (!form.title.trim()) { setError('Please enter a title.'); return; }
    setError(null); setStep('questions');
  };

  const handleSubmit = async (status: 'draft' | 'published') => {
    const invalidQ = questions.find((q) => !q.question_text.trim());
    if (invalidQ) { setError('All questions must have text.'); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch('/api/study-desk/assessments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, status, time_limit_minutes: form.time_limit_minutes ? parseInt(form.time_limit_minutes) : null, max_attempts: parseInt(form.max_attempts) || 1, total_points: totalPoints, questions }),
      });
      if (!res.ok) throw new Error((await res.json()).error ?? 'Failed to create');
      setSuccess(true);
      setTimeout(() => router.push('/dashboard/teacher/study-desk/assessments'), 1200);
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
        <p className="font-semibold text-slate-900 dark:text-white">Assessment created!</p>
      </div>
    );
  }

  if (step === 'info') {
    return (
      <div className="space-y-5">
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Class *</label>
          <select value={form.class_id} onChange={(e) => set('class_id', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
            <option value="">Select a class...</option>
            {classes.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.subject}</option>)}
          </select>
        </div>
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title *</label>
          <input type="text" value={form.title} onChange={(e) => set('title', e.target.value)} placeholder="Assessment title" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
        </div>
        <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Description</label>
          <textarea value={form.description} onChange={(e) => set('description', e.target.value)} rows={3} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Due Date</label>
            <input type="date" value={form.due_date} onChange={(e) => set('due_date', e.target.value)} className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
          <div><label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Time Limit (minutes)</label>
            <input type="number" min="5" value={form.time_limit_minutes} onChange={(e) => set('time_limit_minutes', e.target.value)} placeholder="No limit" className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
          </div>
        </div>
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Settings</p>
          <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={form.show_results_immediately} onChange={(e) => set('show_results_immediately', e.target.checked)} className="h-4 w-4 accent-green-600" /><span className="text-sm text-slate-600 dark:text-slate-400">Show results immediately after submission</span></label>
          <label className="flex items-center gap-3 cursor-pointer"><input type="checkbox" checked={form.shuffle_questions} onChange={(e) => set('shuffle_questions', e.target.checked)} className="h-4 w-4 accent-green-600" /><span className="text-sm text-slate-600 dark:text-slate-400">Shuffle question order</span></label>
        </div>
        {error && <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200"><AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}
        <Button onClick={handleInfoNext} className="w-full">Next: Add Questions →</Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setStep('info')} className="text-sm text-green-600 hover:underline">← Back to info</button>
        <div className="text-sm text-slate-500">{questions.length} question{questions.length !== 1 ? 's' : ''} · {totalPoints} points total</div>
      </div>

      <div className="space-y-3">
        {questions.map((q, i) => (
          <div key={q.id} className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50" onClick={() => toggleExpand(q.id)}>
              <div className="h-7 w-7 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-xs font-bold text-green-700 dark:text-green-400 shrink-0">{i + 1}</div>
              <p className="flex-1 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{q.question_text || 'New question...'}</p>
              <span className="text-xs text-slate-500">{q.points}pt{q.points !== 1 ? 's' : ''}</span>
              {expanded.has(q.id) ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </div>

            {expanded.has(q.id) && (
              <div className="px-4 pb-4 space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
                <div className="grid grid-cols-2 gap-3">
                  <select value={q.question_type} onChange={(e) => updateQuestion(q.id, { question_type: e.target.value as Question['question_type'] })} className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500">
                    <option value="multiple_choice">Multiple Choice</option>
                    <option value="short_answer">Short Answer</option>
                    <option value="essay">Essay</option>
                  </select>
                  <input type="number" min="1" value={q.points} onChange={(e) => updateQuestion(q.id, { points: parseInt(e.target.value) || 1 })} placeholder="Points" className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
                </div>
                <textarea value={q.question_text} onChange={(e) => updateQuestion(q.id, { question_text: e.target.value })} rows={2} placeholder="Question text..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none" />

                {q.question_type === 'multiple_choice' && (
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500">Options (click radio to mark correct)</p>
                    {q.options.map((opt) => (
                      <div key={opt.id} className="flex items-center gap-2">
                        <button onClick={() => setCorrectOption(q.id, opt.id)} className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${opt.is_correct ? 'border-green-500 bg-green-500' : 'border-slate-300'}`}>
                          {opt.is_correct && <div className="h-2 w-2 rounded-full bg-white" />}
                        </button>
                        <input type="text" value={opt.option_text} onChange={(e) => updateOption(q.id, opt.id, e.target.value)} placeholder={`Option ${q.options.indexOf(opt) + 1}`} className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-sm focus:outline-none focus:ring-1 focus:ring-green-500" />
                        {q.options.length > 2 && <button onClick={() => removeOption(q.id, opt.id)} className="text-slate-300 hover:text-red-500"><Trash2 className="h-3.5 w-3.5" /></button>}
                      </div>
                    ))}
                    {q.options.length < 6 && <button onClick={() => addOption(q.id)} className="text-xs text-green-600 hover:underline flex items-center gap-1"><Plus className="h-3 w-3" />Add option</button>}
                  </div>
                )}

                <input type="text" value={q.explanation} onChange={(e) => updateQuestion(q.id, { explanation: e.target.value })} placeholder="Explanation (shown after submission)..." className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />

                <div className="flex justify-end">
                  <button onClick={() => removeQuestion(q.id)} disabled={questions.length === 1} className="flex items-center gap-1 text-xs text-red-500 hover:text-red-700 disabled:opacity-30">
                    <Trash2 className="h-3.5 w-3.5" />Remove question
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <button onClick={addQuestion} className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-green-300 dark:border-green-700 text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/10 transition-colors text-sm font-medium">
        <Plus className="h-4 w-4" />Add Question
      </button>

      {error && <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200"><AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0" /><p className="text-sm text-red-700">{error}</p></div>}

      <div className="flex gap-3">
        <Button variant="outline" onClick={() => handleSubmit('draft')} disabled={saving} className="flex-1">Save Draft</Button>
        <Button onClick={() => handleSubmit('published')} disabled={saving} className="flex-1">
          {saving ? <><div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />Saving...</> : <><FileText className="h-4 w-4" />Publish ({totalPoints}pts)</>}
        </Button>
      </div>
    </div>
  );
}
