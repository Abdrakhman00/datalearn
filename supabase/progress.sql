-- Lesson progress for signed-in users.
-- Run once in Supabase → SQL Editor → New query → Run.
--
-- Each row = one completed lesson ("sql/joins/inner-join") of one user.
-- Row level security: a user can read, add and remove only their own rows,
-- so the publishable key in the browser can't touch anyone else's progress.

create table if not exists public.lesson_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_key text not null check (char_length(lesson_key) between 1 and 200),
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_key)
);

alter table public.lesson_progress enable row level security;

drop policy if exists "Users read their own progress" on public.lesson_progress;
create policy "Users read their own progress"
  on public.lesson_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users add their own progress" on public.lesson_progress;
create policy "Users add their own progress"
  on public.lesson_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users remove their own progress" on public.lesson_progress;
create policy "Users remove their own progress"
  on public.lesson_progress for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- No UPDATE policy: rows are only added or removed.
revoke all on public.lesson_progress from anon;
grant select, insert, delete on public.lesson_progress to authenticated;
