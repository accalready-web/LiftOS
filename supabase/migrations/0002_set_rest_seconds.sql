-- Add optional per-set rest_seconds (used for warm-up sets with custom rest)
ALTER TABLE public.routine_sets
  ADD COLUMN IF NOT EXISTS rest_seconds INTEGER NULL;

ALTER TABLE public.workout_sets
  ADD COLUMN IF NOT EXISTS rest_seconds INTEGER NULL;
