-- ============================================================
-- SLATE — Row Level Security (RLS) Policies
-- POPIA-compliant access control
-- ============================================================
-- Run AFTER 001_initial_schema.sql
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.parent_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_interactions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- HELPER FUNCTIONS
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

CREATE OR REPLACE FUNCTION public.get_user_school_id()
RETURNS UUID AS $$
  SELECT school_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ============================================================
-- SCHOOLS POLICIES
-- ============================================================
CREATE POLICY "Users can view their own school"
  ON public.schools FOR SELECT
  USING (id = public.get_user_school_id());

CREATE POLICY "Admins can update their school"
  ON public.schools FOR UPDATE
  USING (id = public.get_user_school_id() AND public.get_user_role() = 'admin');

-- ============================================================
-- PROFILES POLICIES
-- ============================================================
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users in same school can view each other"
  ON public.profiles FOR SELECT
  USING (school_id = public.get_user_school_id());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can manage school profiles"
  ON public.profiles FOR ALL
  USING (
    school_id = public.get_user_school_id()
    AND public.get_user_role() = 'admin'
  );

-- ============================================================
-- CLASSES POLICIES
-- ============================================================
CREATE POLICY "School members can view classes"
  ON public.classes FOR SELECT
  USING (school_id = public.get_user_school_id());

CREATE POLICY "Teachers can manage their own classes"
  ON public.classes FOR ALL
  USING (
    teacher_id = auth.uid()
    AND public.get_user_role() = 'teacher'
  );

CREATE POLICY "Admins can manage all classes"
  ON public.classes FOR ALL
  USING (
    school_id = public.get_user_school_id()
    AND public.get_user_role() = 'admin'
  );

-- ============================================================
-- ENROLLMENTS POLICIES
-- ============================================================
CREATE POLICY "Learners can view own enrollments"
  ON public.enrollments FOR SELECT
  USING (learner_id = auth.uid());

CREATE POLICY "Teachers can view class enrollments"
  ON public.enrollments FOR SELECT
  USING (
    class_id IN (
      SELECT id FROM public.classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage enrollments"
  ON public.enrollments FOR ALL
  USING (
    class_id IN (
      SELECT id FROM public.classes
      WHERE school_id = public.get_user_school_id()
    )
    AND public.get_user_role() = 'admin'
  );

-- ============================================================
-- ASSIGNMENTS POLICIES
-- ============================================================
CREATE POLICY "Enrolled learners can view published assignments"
  ON public.assignments FOR SELECT
  USING (
    status = 'published'
    AND class_id IN (
      SELECT class_id FROM public.enrollments WHERE learner_id = auth.uid()
    )
  );

CREATE POLICY "Teachers can manage their assignments"
  ON public.assignments FOR ALL
  USING (
    teacher_id = auth.uid()
    AND public.get_user_role() = 'teacher'
  );

CREATE POLICY "Admins can view all assignments"
  ON public.assignments FOR SELECT
  USING (
    class_id IN (
      SELECT id FROM public.classes WHERE school_id = public.get_user_school_id()
    )
    AND public.get_user_role() = 'admin'
  );

-- ============================================================
-- SUBMISSIONS POLICIES
-- ============================================================
CREATE POLICY "Learners can manage their own submissions"
  ON public.submissions FOR ALL
  USING (learner_id = auth.uid());

CREATE POLICY "Teachers can view and grade submissions in their classes"
  ON public.submissions FOR ALL
  USING (
    assignment_id IN (
      SELECT id FROM public.assignments WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Parents can view their children's submissions"
  ON public.submissions FOR SELECT
  USING (
    learner_id IN (
      SELECT student_id FROM public.parent_students WHERE parent_id = auth.uid()
    )
  );

-- ============================================================
-- PARENT_STUDENTS POLICIES
-- ============================================================
CREATE POLICY "Parents can view their own relationships"
  ON public.parent_students FOR SELECT
  USING (parent_id = auth.uid());

CREATE POLICY "Learners can view their parent links"
  ON public.parent_students FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Admins can manage relationships"
  ON public.parent_students FOR ALL
  USING (public.get_user_role() = 'admin');

-- ============================================================
-- ANNOUNCEMENTS POLICIES
-- ============================================================
CREATE POLICY "School members can view published announcements for their role"
  ON public.announcements FOR SELECT
  USING (
    school_id = public.get_user_school_id()
    AND published = TRUE
    AND (
      target_roles @> ARRAY[public.get_user_role()]
      OR public.get_user_role() = 'admin'
    )
  );

CREATE POLICY "Admins can manage announcements"
  ON public.announcements FOR ALL
  USING (
    school_id = public.get_user_school_id()
    AND public.get_user_role() = 'admin'
  );

-- ============================================================
-- ATTENDANCE POLICIES
-- ============================================================
CREATE POLICY "Learners can view own attendance"
  ON public.attendance FOR SELECT
  USING (learner_id = auth.uid());

CREATE POLICY "Teachers can manage attendance for their classes"
  ON public.attendance FOR ALL
  USING (
    class_id IN (
      SELECT id FROM public.classes WHERE teacher_id = auth.uid()
    )
  );

CREATE POLICY "Parents can view children's attendance"
  ON public.attendance FOR SELECT
  USING (
    learner_id IN (
      SELECT student_id FROM public.parent_students WHERE parent_id = auth.uid()
    )
  );

-- ============================================================
-- AI INTERACTIONS POLICIES
-- ============================================================
CREATE POLICY "Users can view own AI interactions"
  ON public.ai_interactions FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own AI interactions"
  ON public.ai_interactions FOR INSERT
  WITH CHECK (user_id = auth.uid());
