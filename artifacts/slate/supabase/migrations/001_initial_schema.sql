-- ============================================================
-- SLATE Educational Platform — Initial Database Schema
-- ============================================================
-- Run this migration in your Supabase SQL editor or via CLI
-- Designed to be POPIA-compliant and AI-integration-ready
-- ============================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- SCHOOLS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.schools (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name            TEXT NOT NULL,
  address         TEXT,
  province        TEXT,
  emis_number     TEXT UNIQUE,
  principal_name  TEXT,
  contact_email   TEXT,
  contact_phone   TEXT,
  logo_url        TEXT,
  subscription_tier TEXT NOT NULL DEFAULT 'free'
                    CHECK (subscription_tier IN ('free', 'basic', 'premium')),
  -- AI integration metadata
  ai_features_enabled BOOLEAN DEFAULT FALSE,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- USER PROFILES (extends Supabase auth.users)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('learner', 'teacher', 'parent', 'admin')),
  full_name       TEXT NOT NULL DEFAULT '',
  avatar_url      TEXT,
  phone           TEXT,
  bio             TEXT,
  school_id       UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  -- Learner-specific
  grade_level     TEXT,
  student_number  TEXT,
  date_of_birth   DATE,
  -- Teacher-specific
  employee_number TEXT,
  subjects        TEXT[],
  qualifications  TEXT[],
  -- AI personalization data (privacy-safe)
  learning_preferences JSONB DEFAULT '{}',
  ai_consent      BOOLEAN DEFAULT FALSE,
  -- Timestamps
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id)
);

-- ============================================================
-- CLASSES / COURSES
-- ============================================================
CREATE TABLE IF NOT EXISTS public.classes (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id       UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  teacher_id      UUID NOT NULL REFERENCES auth.users(id),
  name            TEXT NOT NULL,
  subject         TEXT NOT NULL,
  grade_level     TEXT NOT NULL,
  academic_year   TEXT NOT NULL DEFAULT TO_CHAR(CURRENT_DATE, 'YYYY'),
  description     TEXT,
  class_code      TEXT UNIQUE,
  -- AI-ready: store curriculum alignment
  curriculum_code TEXT,
  learning_outcomes TEXT[],
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- CLASS ENROLLMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.enrollments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id        UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  status          TEXT NOT NULL DEFAULT 'active'
                    CHECK (status IN ('active', 'inactive', 'completed')),
  enrolled_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(class_id, learner_id)
);

-- ============================================================
-- ASSIGNMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.assignments (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id        UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  teacher_id      UUID NOT NULL REFERENCES auth.users(id),
  title           TEXT NOT NULL,
  description     TEXT,
  instructions    TEXT,
  due_date        TIMESTAMPTZ,
  max_score       INTEGER NOT NULL DEFAULT 100 CHECK (max_score > 0),
  assignment_type TEXT NOT NULL DEFAULT 'homework'
                    CHECK (assignment_type IN ('homework', 'test', 'project', 'exam', 'quiz', 'activity')),
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'published', 'closed')),
  -- AI integration fields
  ai_generated    BOOLEAN DEFAULT FALSE,
  ai_prompt       TEXT,
  ai_rubric       JSONB,
  rubric          JSONB,
  attachments     JSONB DEFAULT '[]',
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- SUBMISSIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.submissions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  assignment_id   UUID NOT NULL REFERENCES public.assignments(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  content         TEXT,
  file_url        TEXT,
  submitted_at    TIMESTAMPTZ,
  status          TEXT NOT NULL DEFAULT 'not_submitted'
                    CHECK (status IN ('not_submitted', 'submitted', 'graded', 'late', 'resubmitted')),
  score           NUMERIC,
  feedback        TEXT,
  -- AI feedback integration
  ai_feedback     TEXT,
  ai_score_suggestion NUMERIC,
  ai_feedback_metadata JSONB,
  graded_at       TIMESTAMPTZ,
  graded_by       UUID REFERENCES auth.users(id),
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(assignment_id, learner_id)
);

-- ============================================================
-- PARENT-STUDENT RELATIONSHIPS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.parent_students (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  parent_id       UUID NOT NULL REFERENCES auth.users(id),
  student_id      UUID NOT NULL REFERENCES auth.users(id),
  relationship    TEXT NOT NULL DEFAULT 'parent'
                    CHECK (relationship IN ('parent', 'guardian', 'sibling', 'other')),
  verified        BOOLEAN DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(parent_id, student_id)
);

-- ============================================================
-- ANNOUNCEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.announcements (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id       UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  author_id       UUID NOT NULL REFERENCES auth.users(id),
  title           TEXT NOT NULL,
  content         TEXT NOT NULL,
  target_roles    TEXT[] NOT NULL DEFAULT ARRAY['learner', 'teacher', 'parent', 'admin'],
  published       BOOLEAN NOT NULL DEFAULT FALSE,
  published_at    TIMESTAMPTZ,
  expires_at      TIMESTAMPTZ,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- ATTENDANCE (for future AI integration)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.attendance (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  class_id        UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  learner_id      UUID NOT NULL REFERENCES auth.users(id),
  date            DATE NOT NULL,
  status          TEXT NOT NULL DEFAULT 'present'
                    CHECK (status IN ('present', 'absent', 'late', 'excused')),
  notes           TEXT,
  recorded_by     UUID REFERENCES auth.users(id),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(class_id, learner_id, date)
);

-- ============================================================
-- MESSAGES (for future real-time chat)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.messages (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  sender_id       UUID NOT NULL REFERENCES auth.users(id),
  recipient_id    UUID REFERENCES auth.users(id),
  class_id        UUID REFERENCES public.classes(id),
  subject         TEXT,
  content         TEXT NOT NULL,
  read_at         TIMESTAMPTZ,
  message_type    TEXT NOT NULL DEFAULT 'direct'
                    CHECK (message_type IN ('direct', 'class_announcement', 'system')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- AI INTERACTIONS LOG (scalable AI integration)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ai_interactions (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id         UUID NOT NULL REFERENCES auth.users(id),
  interaction_type TEXT NOT NULL,
  context_type    TEXT,
  context_id      UUID,
  prompt_summary  TEXT,
  response_summary TEXT,
  model_used      TEXT,
  tokens_used     INTEGER,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_school_id ON public.profiles(school_id);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_enrollments_learner_id ON public.enrollments(learner_id);
CREATE INDEX IF NOT EXISTS idx_enrollments_class_id ON public.enrollments(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_class_id ON public.assignments(class_id);
CREATE INDEX IF NOT EXISTS idx_assignments_teacher_id ON public.assignments(teacher_id);
CREATE INDEX IF NOT EXISTS idx_assignments_status ON public.assignments(status);
CREATE INDEX IF NOT EXISTS idx_submissions_learner_id ON public.submissions(learner_id);
CREATE INDEX IF NOT EXISTS idx_submissions_assignment_id ON public.submissions(assignment_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.submissions(status);
CREATE INDEX IF NOT EXISTS idx_classes_school_id ON public.classes(school_id);
CREATE INDEX IF NOT EXISTS idx_classes_teacher_id ON public.classes(teacher_id);
CREATE INDEX IF NOT EXISTS idx_parent_students_parent_id ON public.parent_students(parent_id);
CREATE INDEX IF NOT EXISTS idx_announcements_school_id ON public.announcements(school_id);
CREATE INDEX IF NOT EXISTS idx_attendance_class_id ON public.attendance(class_id);
CREATE INDEX IF NOT EXISTS idx_ai_interactions_user_id ON public.ai_interactions(user_id);

-- ============================================================
-- UPDATED_AT AUTO-UPDATE TRIGGER
-- ============================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_schools_updated_at
  BEFORE UPDATE ON public.schools
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_classes_updated_at
  BEFORE UPDATE ON public.classes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_assignments_updated_at
  BEFORE UPDATE ON public.assignments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_submissions_updated_at
  BEFORE UPDATE ON public.submissions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TRIGGER set_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- AUTO-CREATE PROFILE ON USER SIGN UP
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'learner')
  )
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists, then recreate
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
