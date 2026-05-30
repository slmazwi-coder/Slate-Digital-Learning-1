-- ============================================================
-- SLATE Study Desk Module — Database Schema
-- ============================================================

-- ============================================================
-- HOMEWORK
-- ============================================================
CREATE TABLE IF NOT EXISTS public.homework (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id        UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id      UUID NOT NULL REFERENCES auth.users(id),
  title           TEXT NOT NULL,
  description     TEXT,
  instructions    TEXT,
  due_date        TIMESTAMPTZ,
  timer_minutes   INTEGER,
  points          INTEGER NOT NULL DEFAULT 10,
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('draft', 'active', 'closed')),
  reminder_enabled BOOLEAN DEFAULT TRUE,
  attachments     JSONB DEFAULT '[]',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.homework_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  homework_id     UUID NOT NULL REFERENCES public.homework(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  status          TEXT NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending', 'submitted', 'graded', 'late', 'returned')),
  text_content    TEXT,
  file_urls       JSONB DEFAULT '[]',
  score           INTEGER,
  feedback        TEXT,
  submitted_at    TIMESTAMPTZ,
  graded_at       TIMESTAMPTZ,
  time_spent_seconds INTEGER,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(homework_id, learner_id)
);

-- ============================================================
-- STUDY ASSIGNMENTS (rich, with file upload + feedback)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.study_assignments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id        UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id      UUID NOT NULL REFERENCES auth.users(id),
  title           TEXT NOT NULL,
  description     TEXT,
  instructions    TEXT,
  due_date        TIMESTAMPTZ,
  max_score       INTEGER NOT NULL DEFAULT 100,
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'published', 'closed')),
  allow_file_upload    BOOLEAN DEFAULT TRUE,
  allow_text_submission BOOLEAN DEFAULT TRUE,
  file_types_allowed   TEXT[] DEFAULT ARRAY['pdf', 'doc', 'docx', 'jpg', 'png'],
  attachments     JSONB DEFAULT '[]',
  rubric          JSONB,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.study_assignment_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id   UUID NOT NULL REFERENCES public.study_assignments(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'submitted', 'graded', 'returned', 'late')),
  text_content    TEXT,
  file_urls       JSONB DEFAULT '[]',
  score           INTEGER,
  percentage      DECIMAL,
  feedback        TEXT,
  teacher_id      UUID REFERENCES auth.users(id),
  submitted_at    TIMESTAMPTZ,
  graded_at       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, learner_id)
);

-- ============================================================
-- ASSESSMENTS (MCQ + Short Answer + Essay)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.assessments (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id            UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id          UUID NOT NULL REFERENCES auth.users(id),
  title               TEXT NOT NULL,
  description         TEXT,
  due_date            TIMESTAMPTZ,
  time_limit_minutes  INTEGER,
  status              TEXT NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'closed')),
  shuffle_questions   BOOLEAN DEFAULT FALSE,
  show_results_immediately BOOLEAN DEFAULT TRUE,
  max_attempts        INTEGER DEFAULT 1,
  total_points        INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id   UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  question_text   TEXT NOT NULL,
  question_type   TEXT NOT NULL DEFAULT 'multiple_choice'
                    CHECK (question_type IN ('multiple_choice', 'short_answer', 'essay')),
  points          INTEGER NOT NULL DEFAULT 1,
  order_index     INTEGER DEFAULT 0,
  explanation     TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_question_options (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id     UUID NOT NULL REFERENCES public.assessment_questions(id) ON DELETE CASCADE,
  option_text     TEXT NOT NULL,
  is_correct      BOOLEAN DEFAULT FALSE,
  order_index     INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.assessment_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assessment_id   UUID NOT NULL REFERENCES public.assessments(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  status          TEXT NOT NULL DEFAULT 'in_progress'
                    CHECK (status IN ('in_progress', 'submitted', 'graded')),
  score           INTEGER DEFAULT 0,
  total_points    INTEGER,
  percentage      DECIMAL,
  started_at      TIMESTAMPTZ DEFAULT NOW(),
  submitted_at    TIMESTAMPTZ,
  time_spent_seconds INTEGER,
  attempt_number  INTEGER DEFAULT 1,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.assessment_answers (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  submission_id       UUID NOT NULL REFERENCES public.assessment_submissions(id) ON DELETE CASCADE,
  question_id         UUID NOT NULL REFERENCES public.assessment_questions(id),
  selected_option_id  UUID REFERENCES public.assessment_question_options(id),
  text_answer         TEXT,
  is_correct          BOOLEAN,
  points_earned       INTEGER DEFAULT 0,
  teacher_feedback    TEXT,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(submission_id, question_id)
);

-- ============================================================
-- MOCK EXAMS (timed, auto-marked)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.mock_exams (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id            UUID REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id          UUID NOT NULL REFERENCES auth.users(id),
  title               TEXT NOT NULL,
  description         TEXT,
  subject             TEXT,
  grade_level         TEXT,
  time_limit_minutes  INTEGER NOT NULL DEFAULT 60,
  total_marks         INTEGER DEFAULT 100,
  pass_mark           INTEGER DEFAULT 50,
  status              TEXT NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'closed')),
  start_date          TIMESTAMPTZ,
  end_date            TIMESTAMPTZ,
  show_answers_after  BOOLEAN DEFAULT TRUE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mock_exam_questions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id         UUID NOT NULL REFERENCES public.mock_exams(id) ON DELETE CASCADE,
  question_text   TEXT NOT NULL,
  question_type   TEXT NOT NULL DEFAULT 'multiple_choice'
                    CHECK (question_type IN ('multiple_choice', 'short_answer')),
  marks           INTEGER NOT NULL DEFAULT 1,
  order_index     INTEGER DEFAULT 0,
  explanation     TEXT
);

CREATE TABLE IF NOT EXISTS public.mock_exam_question_options (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id     UUID NOT NULL REFERENCES public.mock_exam_questions(id) ON DELETE CASCADE,
  option_text     TEXT NOT NULL,
  is_correct      BOOLEAN DEFAULT FALSE,
  order_index     INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS public.mock_exam_attempts (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  exam_id             UUID NOT NULL REFERENCES public.mock_exams(id) ON DELETE CASCADE,
  learner_id          UUID NOT NULL REFERENCES auth.users(id),
  status              TEXT NOT NULL DEFAULT 'in_progress'
                        CHECK (status IN ('in_progress', 'submitted', 'timed_out')),
  score               INTEGER DEFAULT 0,
  total_marks         INTEGER,
  percentage          DECIMAL,
  passed              BOOLEAN,
  started_at          TIMESTAMPTZ DEFAULT NOW(),
  submitted_at        TIMESTAMPTZ,
  time_remaining_seconds INTEGER,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.mock_exam_answers (
  id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id          UUID NOT NULL REFERENCES public.mock_exam_attempts(id) ON DELETE CASCADE,
  question_id         UUID NOT NULL REFERENCES public.mock_exam_questions(id),
  selected_option_id  UUID REFERENCES public.mock_exam_question_options(id),
  text_answer         TEXT,
  is_correct          BOOLEAN,
  marks_earned        INTEGER DEFAULT 0,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(attempt_id, question_id)
);

-- ============================================================
-- SCAN & SUBMIT (scanned work uploads linked to assignments)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.scan_submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  assignment_id   UUID REFERENCES public.study_assignments(id),
  homework_id     UUID REFERENCES public.homework(id),
  title           TEXT NOT NULL,
  file_urls       JSONB DEFAULT '[]',
  notes           TEXT,
  status          TEXT NOT NULL DEFAULT 'uploaded'
                    CHECK (status IN ('uploaded', 'submitted', 'reviewed')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_homework_class_id ON public.homework(class_id);
CREATE INDEX IF NOT EXISTS idx_homework_teacher_id ON public.homework(teacher_id);
CREATE INDEX IF NOT EXISTS idx_homework_submissions_learner ON public.homework_submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_homework_submissions_hw ON public.homework_submissions(homework_id);
CREATE INDEX IF NOT EXISTS idx_study_assignments_class ON public.study_assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_study_assignment_subs_learner ON public.study_assignment_submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_assessments_class ON public.assessments(class_id);
CREATE INDEX IF NOT EXISTS idx_assessment_questions_assessment ON public.assessment_questions(assessment_id);
CREATE INDEX IF NOT EXISTS idx_assessment_submissions_learner ON public.assessment_submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_mock_exams_class ON public.mock_exams(class_id);
CREATE INDEX IF NOT EXISTS idx_mock_exam_questions_exam ON public.mock_exam_questions(exam_id);
CREATE INDEX IF NOT EXISTS idx_mock_exam_attempts_learner ON public.mock_exam_attempts(learner_id);

-- ============================================================
-- UPDATED_AT TRIGGERS
-- ============================================================
CREATE TRIGGER set_homework_updated_at
  BEFORE UPDATE ON public.homework
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_homework_submissions_updated_at
  BEFORE UPDATE ON public.homework_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_study_assignments_updated_at
  BEFORE UPDATE ON public.study_assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_study_assignment_submissions_updated_at
  BEFORE UPDATE ON public.study_assignment_submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_assessments_updated_at
  BEFORE UPDATE ON public.assessments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_mock_exams_updated_at
  BEFORE UPDATE ON public.mock_exams
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE public.homework ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homework_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mock_exam_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_submissions ENABLE ROW LEVEL SECURITY;

-- Homework: teachers manage, enrolled learners view
CREATE POLICY "Teachers manage homework" ON public.homework
  FOR ALL USING (teacher_id = auth.uid());

CREATE POLICY "Learners view active homework" ON public.homework
  FOR SELECT USING (
    status = 'active' AND
    class_id IN (SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid() AND status = 'active')
  );

-- Homework submissions: learners own theirs, teachers see class submissions
CREATE POLICY "Learners manage own hw submissions" ON public.homework_submissions
  FOR ALL USING (learner_id = auth.uid());

CREATE POLICY "Teachers view class hw submissions" ON public.homework_submissions
  FOR SELECT USING (
    homework_id IN (SELECT id FROM public.homework WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Teachers grade hw submissions" ON public.homework_submissions
  FOR UPDATE USING (
    homework_id IN (SELECT id FROM public.homework WHERE teacher_id = auth.uid())
  );

-- Study assignments: teachers manage, enrolled learners view published
CREATE POLICY "Teachers manage study assignments" ON public.study_assignments
  FOR ALL USING (teacher_id = auth.uid());

CREATE POLICY "Learners view published study assignments" ON public.study_assignments
  FOR SELECT USING (
    status = 'published' AND
    class_id IN (SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid() AND status = 'active')
  );

-- Study assignment submissions
CREATE POLICY "Learners manage own assignment subs" ON public.study_assignment_submissions
  FOR ALL USING (learner_id = auth.uid());

CREATE POLICY "Teachers view class assignment subs" ON public.study_assignment_submissions
  FOR SELECT USING (
    assignment_id IN (SELECT id FROM public.study_assignments WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Teachers grade assignment subs" ON public.study_assignment_submissions
  FOR UPDATE USING (
    assignment_id IN (SELECT id FROM public.study_assignments WHERE teacher_id = auth.uid())
  );

-- Assessments
CREATE POLICY "Teachers manage assessments" ON public.assessments
  FOR ALL USING (teacher_id = auth.uid());

CREATE POLICY "Learners view published assessments" ON public.assessments
  FOR SELECT USING (
    status = 'published' AND
    class_id IN (SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid() AND status = 'active')
  );

CREATE POLICY "Teachers manage assessment questions" ON public.assessment_questions
  FOR ALL USING (
    assessment_id IN (SELECT id FROM public.assessments WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Learners view published assessment questions" ON public.assessment_questions
  FOR SELECT USING (
    assessment_id IN (
      SELECT a.id FROM public.assessments a
      JOIN public.enrollments e ON a.class_id = e.class_id
      WHERE e.learner_id = auth.uid() AND e.status = 'active' AND a.status = 'published'
    )
  );

CREATE POLICY "Teachers manage question options" ON public.assessment_question_options
  FOR ALL USING (
    question_id IN (
      SELECT q.id FROM public.assessment_questions q
      JOIN public.assessments a ON q.assessment_id = a.id
      WHERE a.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Learners view question options" ON public.assessment_question_options
  FOR SELECT USING (
    question_id IN (
      SELECT q.id FROM public.assessment_questions q
      JOIN public.assessments a ON q.assessment_id = a.id
      JOIN public.enrollments e ON a.class_id = e.class_id
      WHERE e.learner_id = auth.uid() AND e.status = 'active' AND a.status = 'published'
    )
  );

CREATE POLICY "Learners manage own assessment submissions" ON public.assessment_submissions
  FOR ALL USING (learner_id = auth.uid());

CREATE POLICY "Teachers view assessment submissions" ON public.assessment_submissions
  FOR SELECT USING (
    assessment_id IN (SELECT id FROM public.assessments WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Learners manage own assessment answers" ON public.assessment_answers
  FOR ALL USING (
    submission_id IN (SELECT id FROM public.assessment_submissions WHERE learner_id = auth.uid())
  );

-- Mock exams
CREATE POLICY "Teachers manage mock exams" ON public.mock_exams
  FOR ALL USING (teacher_id = auth.uid());

CREATE POLICY "Learners view published mock exams" ON public.mock_exams
  FOR SELECT USING (
    status = 'published' AND (
      class_id IS NULL OR
      class_id IN (SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid() AND status = 'active')
    )
  );

CREATE POLICY "Teachers manage mock exam questions" ON public.mock_exam_questions
  FOR ALL USING (
    exam_id IN (SELECT id FROM public.mock_exams WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Learners view mock exam questions" ON public.mock_exam_questions
  FOR SELECT USING (
    exam_id IN (
      SELECT e.id FROM public.mock_exams e
      WHERE e.status = 'published' AND (
        e.class_id IS NULL OR
        e.class_id IN (SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid() AND status = 'active')
      )
    )
  );

CREATE POLICY "Teachers manage mock exam options" ON public.mock_exam_question_options
  FOR ALL USING (
    question_id IN (
      SELECT q.id FROM public.mock_exam_questions q
      JOIN public.mock_exams e ON q.exam_id = e.id
      WHERE e.teacher_id = auth.uid()
    )
  );

CREATE POLICY "Learners view mock exam options" ON public.mock_exam_question_options
  FOR SELECT USING (
    question_id IN (
      SELECT q.id FROM public.mock_exam_questions q
      JOIN public.mock_exams e ON q.exam_id = e.id
      WHERE e.status = 'published'
    )
  );

CREATE POLICY "Learners manage own exam attempts" ON public.mock_exam_attempts
  FOR ALL USING (learner_id = auth.uid());

CREATE POLICY "Teachers view exam attempts" ON public.mock_exam_attempts
  FOR SELECT USING (
    exam_id IN (SELECT id FROM public.mock_exams WHERE teacher_id = auth.uid())
  );

CREATE POLICY "Learners manage own exam answers" ON public.mock_exam_answers
  FOR ALL USING (
    attempt_id IN (SELECT id FROM public.mock_exam_attempts WHERE learner_id = auth.uid())
  );

CREATE POLICY "Learners manage own scan submissions" ON public.scan_submissions
  FOR ALL USING (learner_id = auth.uid());

-- ============================================================
-- SUPABASE STORAGE BUCKET (run separately if needed)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public)
-- VALUES ('study-desk-files', 'study-desk-files', false)
-- ON CONFLICT (id) DO NOTHING;
