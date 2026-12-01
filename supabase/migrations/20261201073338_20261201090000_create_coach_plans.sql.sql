/*
# Create coach_plans table (enrollable AI coach recommendations)

1. Purpose
- Lets users enroll in the coach's suggested classes and track simple
  progress ("Practiced X of N recommended sessions") on the Practice screen.
- One row per enrolled course per user.

2. New Tables
- `coach_plans`
  - `id` (uuid, primary key, auto-generated)
  - `user_id` (uuid, not null, defaults to the authenticated user, references auth.users, cascades on delete)
  - `course_id` (text, not null) — the app's course/sequence identifier from the coach catalog
  - `title` (text, not null) — class title shown in the plan list
  - `reason` (text, nullable) — why the coach suggested this class
  - `modification_tip` (text, nullable) — coach's safety/modification note
  - `status` (text, not null, default 'active', check in ('active','completed')) — user can mark done
  - `created_at` (timestamptz, default now())
  - `completed_at` (timestamptz, nullable) — set when status flips to 'completed'
  - Unique constraint on (user_id, course_id) so enrolling twice updates instead of duplicating.

3. Security
- Enable RLS on `coach_plans`.
- Grant SELECT, INSERT, UPDATE, DELETE to `authenticated` (owners only via policies).
- Grant ALL to `service_role` (edge function reads plans for plan-aware prompting).
- Four owner-scoped policies (select/insert/update/delete) using auth.uid().
- UPDATE restricted to status/completed_at via column grant; course content columns
  (course_id, title, reason, modification_tip) are not updatable after insert.
*/

CREATE TABLE IF NOT EXISTS coach_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id text NOT NULL,
  title text NOT NULL,
  reason text,
  modification_tip text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (user_id, course_id)
);

CREATE INDEX IF NOT EXISTS coach_plans_user_created_idx
  ON coach_plans (user_id, created_at DESC);

ALTER TABLE coach_plans ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON coach_plans TO authenticated;
GRANT UPDATE (status, completed_at) ON coach_plans TO authenticated;
GRANT ALL ON coach_plans TO service_role;

DROP POLICY IF EXISTS "select_own_coach_plans" ON coach_plans;
CREATE POLICY "select_own_coach_plans" ON coach_plans
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_coach_plans" ON coach_plans;
CREATE POLICY "insert_own_coach_plans" ON coach_plans
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_coach_plans" ON coach_plans;
CREATE POLICY "update_own_coach_plans" ON coach_plans
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_coach_plans" ON coach_plans;
CREATE POLICY "delete_own_coach_plans" ON coach_plans
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
