-- Run this in the Supabase SQL Editor.
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null check (char_length(trim(title)) between 1 and 240),
  priority text not null default 'Medium' check (priority in ('Low','Medium','High')),
  category text not null default 'General',
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.tasks enable row level security;

create policy "Users can read their own tasks"
on public.tasks for select to authenticated
using (auth.uid() = user_id);

create policy "Users can create their own tasks"
on public.tasks for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users can update their own tasks"
on public.tasks for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete their own tasks"
on public.tasks for delete to authenticated
using (auth.uid() = user_id);

grant select, insert, update, delete on table public.tasks to authenticated;

-- Enable Realtime for the tasks table from Database > Replication if needed.
