'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card, CardContent } from '@/components/ui/Card';
import { Clock, AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import type { MockExam, MockExamAttempt } from '@/types/study-desk';

interface MockExamTakerProps {
  exam: MockExam;
  existingAttempt: MockExamAttempt | null;
}

type Answers = Record<string, string>;

export function MockExamTaker({ exam, existingAttempt }: MockExamTakerProps) {
  const questions = exam.questions ?? [];
  const storageKey = `slate-exam-${exam.id}`;
  const [started, setStarted] = useState(existingAttempt?.status === 'in_progress');
  const [attemptId, setAttemptId] = useState<string | null>(existingAttempt?.id ?? null);
  const [answers, setAnswers] = useState<Answers>({});
  const [current, setCurrent] = useState(0);
  const [timeLeft, setTimeLeft] = useState<number>(exam.time_limit_minutes * 60);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(existingAttempt?.status === 'submitted' || existingAttempt?.status === 'timed_out');
  const [result, setResult] = useState<MockExamAttempt | null>(existingAttempt?.status === 'submitted' ? existingAttempt : null);
  const [error, setError] = useState<string | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (started && !submitted) {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const { timeLeft: savedTime, savedAt } = JSON.parse(saved);
          const elapsed = Math.floor((Date.now() - savedAt) / 1000);
          setTimeLeft(Math.max(0, savedTime - elapsed));
        } catch {
          setTimeLeft(exam.time_limit_minutes * 60);
        }
      }
    }
  }, [started]);

  const handleAutoSubmit = useCallback(async () => {
    if (!attemptId) return;
    try {
      await fetch(`/api/study-desk/mock-exams/${exam.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attempt_id: attemptId, answers, timed_out: true }),
      });
      localStorage.removeItem(storageKey);
    } catch {}
    setSubmitted(true);
  }, [attemptId, answers, exam.id]);

  useEffect(() => {
    if (!started || submitted) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev - 1;
        localStorage.setItem(storageKey, JSON.stringify({ timeLeft: next, savedAt: Date.now() }));
        if (next <= 0) {
          clearInterval(timerRef.current!);
          handleAutoSubmit();
          return 0;
        }
        return next;
      });
    }, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [started, submitted, handleAutoSubmit]);

  const formatTime = (s: number) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const timerColor = timeLeft < 120 ? 'text-red-600 dark:text-red-400' : timeLeft < 600 ? 'text-yellow-600 dark:text-yellow-400' : 'text-slate-700 dark:text-slate-300';

  const handleStart = async () => {
    try {
      const res = await fetch(`/api/study-desk/mock-exams/${exam.id}/start`, { method: 'POST' });
      const data = await res.json();
      setAttemptId(data.attempt_id);
      setStarted(true);
      localStorage.setItem(storageKey, JSON.stringify({ timeLeft: exam.time_limit_minutes * 60, savedAt: Date.now() }));
    } catch {
      setError('Could not start exam. Please try again.');
    }
  };

  const handleSubmit = async () => {
    if (!attemptId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/study-desk/mock-exams/${exam.id}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ attempt_id: attemptId, answers, timed_out: false }),
      });
      if (!res.ok) throw new Error('Submission failed');
      const data = await res.json();
      localStorage.removeItem(storageKey);
      setResult(data.attempt);
      setSubmitted(true);
      setShowConfirm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const q = questions[current];
  const answered = Object.keys(answers).length;

  if (submitted && result) {
    const pct = result.percentage ?? 0;
    const passed = result.passed ?? pct >= (exam.pass_mark / exam.total_marks) * 100;
    return (
      <div className="space-y-6 animate-fade-in">
        <div className={`p-6 rounded-2xl ${passed ? 'bg-green-50 border border-green-200 dark:bg-green-900/20 dark:border-green-800' : 'bg-orange-50 border border-orange-200 dark:bg-orange-900/20 dark:border-orange-800'}`}>
          <div className="flex items-center gap-5">
            <div className={`h-20 w-20 rounded-full flex items-center justify-center text-2xl font-black ${passed ? 'bg-green-100 text-green-700 dark:bg-green-900/50 dark:text-green-300' : 'bg-orange-100 text-orange-700 dark:bg-orange-900/50 dark:text-orange-300'}`}>
              {Math.round(pct)}%
            </div>
            <div>
              <p className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {passed && <Trophy className="h-5 w-5 text-yellow-500" />}
                {passed ? 'Exam Passed!' : 'Not Yet — Keep Going'}
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-1">
                {result.score}/{result.total_marks ?? exam.total_marks} marks · Pass mark: {exam.pass_mark}
              </p>
              <Badge variant={passed ? 'success' : 'warning'} className="mt-2">
                {passed ? 'PASSED' : 'FAILED'}
              </Badge>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {[
            { label: 'Questions', value: questions.length },
            { label: 'Answered', value: answered },
            { label: 'Marks Earned', value: result.score },
            { label: 'Pass Mark', value: exam.pass_mark },
          ].map(({ label, value }) => (
            <div key={label} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-center">
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {exam.show_answers_after && result.answers && (
          <div className="space-y-3">
            <h3 className="font-semibold text-slate-900 dark:text-white">Answer Review</h3>
            {questions.map((q, i) => {
              const ans = result.answers?.find((a) => a.question_id === q.id);
              return (
                <div key={q.id} className={`p-4 rounded-xl border ${ans?.is_correct ? 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-900/10' : 'border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/10'}`}>
                  <div className="flex items-start gap-3">
                    {ans?.is_correct ? <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5 shrink-0" /> : <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Q{i + 1}. {q.question_text}</p>
                      {q.question_type === 'multiple_choice' && q.options && (
                        <div className="mt-2 space-y-1">
                          {q.options.map((opt) => (
                            <p key={opt.id} className={`text-xs px-3 py-1 rounded ${opt.is_correct ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 font-medium' : ans?.selected_option_id === opt.id ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' : 'text-slate-500'}`}>
                              {opt.option_text}{opt.is_correct ? ' ✓' : ''}{ans?.selected_option_id === opt.id && !opt.is_correct ? ' ✗' : ''}
                            </p>
                          ))}
                        </div>
                      )}
                      {q.explanation && <p className="mt-2 text-xs text-slate-500 italic">💡 {q.explanation}</p>}
                    </div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-400 shrink-0">{ans?.marks_earned ?? 0}/{q.marks}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  if (!started) {
    return (
      <div className="space-y-6">
        <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-4">
          <h3 className="font-semibold text-slate-900 dark:text-white">Before you begin</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'Questions', value: questions.length, icon: '📝' },
              { label: 'Time Limit', value: `${exam.time_limit_minutes} min`, icon: '⏱️' },
              { label: 'Total Marks', value: exam.total_marks, icon: '🎯' },
              { label: 'Pass Mark', value: `${exam.pass_mark}+`, icon: '✅' },
            ].map(({ label, value, icon }) => (
              <div key={label} className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <span className="text-xl">{icon}</span>
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white text-sm">{value}</p>
                  <p className="text-xs text-slate-500">{label}</p>
                </div>
              </div>
            ))}
          </div>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            <li className="flex items-center gap-2"><span className="text-yellow-500">⚠️</span> The timer starts when you click Start Exam</li>
            <li className="flex items-center gap-2"><span className="text-yellow-500">⚠️</span> Exam will auto-submit when time expires</li>
            <li className="flex items-center gap-2"><span className="text-green-500">✓</span> Your progress is saved if you refresh</li>
          </ul>
        </div>
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
        <Button onClick={handleStart} className="w-full" size="lg">
          🚀 Start Exam
        </Button>
      </div>
    );
  }

  if (!q) return null;

  return (
    <div className="space-y-4">
      <div className="sticky top-0 z-10 flex items-center justify-between p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center gap-1.5 flex-wrap">
          {questions.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`h-6 w-6 rounded text-xs font-semibold transition-colors ${i === current ? 'bg-green-600 text-white' : answers[questions[i].id] ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400 hover:bg-slate-200'}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
        <div className={`flex items-center gap-1.5 font-mono text-lg font-bold ${timerColor}`}>
          <Clock className="h-4 w-4" />{formatTime(timeLeft)}
        </div>
      </div>

      {timeLeft < 120 && (
        <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300 font-medium text-center animate-pulse">
          ⚠️ Less than 2 minutes remaining — exam will auto-submit!
        </div>
      )}

      <Card>
        <CardContent className="pt-5">
          <div className="flex items-start gap-3 mb-4">
            <div className="h-8 w-8 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-sm font-bold text-green-700 dark:text-green-400 shrink-0">
              {current + 1}
            </div>
            <div className="flex-1">
              <p className="font-medium text-slate-900 dark:text-slate-100">{q.question_text}</p>
              <p className="text-xs text-slate-500 mt-0.5">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</p>
            </div>
          </div>

          {q.question_type === 'multiple_choice' && q.options && (
            <div className="space-y-2">
              {q.options.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                  className={`w-full text-left flex items-center gap-3 p-3.5 rounded-xl border-2 transition-all ${answers[q.id] === opt.id ? 'border-green-500 bg-green-50 dark:border-green-500 dark:bg-green-900/20 shadow-sm' : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'}`}
                >
                  <div className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 ${answers[q.id] === opt.id ? 'border-green-500 bg-green-500' : 'border-slate-300 dark:border-slate-600'}`}>
                    {answers[q.id] === opt.id && <div className="h-2 w-2 rounded-full bg-white" />}
                  </div>
                  <span className="text-sm text-slate-800 dark:text-slate-200">{opt.option_text}</span>
                </button>
              ))}
            </div>
          )}

          {q.question_type === 'short_answer' && (
            <input
              type="text"
              value={answers[q.id] ?? ''}
              onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
              placeholder="Type your answer..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
            />
          )}
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={() => setCurrent((p) => Math.max(0, p - 1))} disabled={current === 0}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 text-center text-sm text-slate-500">
          {current + 1} / {questions.length} · {answered} answered
        </div>
        {current < questions.length - 1 ? (
          <Button onClick={() => setCurrent((p) => p + 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        ) : (
          <Button onClick={() => setShowConfirm(true)} variant="default">
            Finish
          </Button>
        )}
      </div>

      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full shadow-2xl border border-slate-200 dark:border-slate-700">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-2">Submit Exam?</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              You have answered {answered} of {questions.length} questions.
              {answered < questions.length && ` ${questions.length - answered} unanswered.`}
              {' '}This cannot be undone.
            </p>
            {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setShowConfirm(false)} className="flex-1">Cancel</Button>
              <Button onClick={handleSubmit} disabled={submitting} className="flex-1">
                {submitting ? <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Submit'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
