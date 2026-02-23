-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Users table
create table public.users (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  birth_date timestamp with time zone not null,
  gender text not null, -- 'male' or 'female'
  calendar_type text default 'solar', -- 'solar' or 'lunar'
  birth_time_unknown boolean default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Reports table
create table public.reports (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade,
  
  -- Manse Data (The raw calculated Saju data)
  manse_data jsonb not null,
  
  -- Analysis Result (The structured AI generated content)
  analysis_result jsonb,
  
  -- Metadata
  target_year integer, -- For annual fortune
  type text default 'basic', -- 'basic', 'monthly', 'yearly'
  
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- RLS Policies (Simple for now, can be expanded)
alter table public.users enable row level security;
alter table public.reports enable row level security;

create policy "Enable read access for all users" on public.users for select using (true);
create policy "Enable insert for all users" on public.users for insert with check (true);

create policy "Enable read access for all users" on public.reports for select using (true);
create policy "Enable insert for all users" on public.reports for insert with check (true);
