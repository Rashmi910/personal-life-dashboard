-- Supabase SQL Migrations for Daily Dashboard App
-- Run these SQL commands in Supabase SQL Editor

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Habits Table
CREATE TABLE public.habits (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  freq TEXT NOT NULL CHECK (
    freq IN ('daily', 'weekdays', 'weekends')
    OR freq ~ '^\[(\s*[0-6]\s*(,\s*[0-6]\s*)*)?\]$'
  ),
  color TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, id)
);

-- 3. Completions Table (tracks habit completion per day)
CREATE TABLE public.completions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  habit_id UUID NOT NULL REFERENCES public.habits(id) ON DELETE CASCADE,
  completion_date DATE NOT NULL,
  completed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, habit_id, completion_date)
);

-- 4. Expenses Table
CREATE TABLE public.expenses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  category TEXT NOT NULL,
  note TEXT,
  expense_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Incomes Table
CREATE TABLE public.incomes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC NOT NULL CHECK (amount > 0),
  source TEXT NOT NULL,
  note TEXT,
  income_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Todos Table
CREATE TABLE public.todos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  done BOOLEAN DEFAULT false,
  todo_date DATE NOT NULL,
  rolled_from DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Tasks Table (achievement log)
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  task_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add indexes for performance
CREATE INDEX idx_habits_user_id ON public.habits(user_id);
CREATE INDEX idx_completions_user_id ON public.completions(user_id);
CREATE INDEX idx_completions_habit_id ON public.completions(habit_id);
CREATE INDEX idx_completions_date ON public.completions(completion_date);
CREATE INDEX idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX idx_expenses_date ON public.expenses(expense_date);
CREATE INDEX idx_incomes_user_id ON public.incomes(user_id);
CREATE INDEX idx_incomes_date ON public.incomes(income_date);
CREATE INDEX idx_todos_user_id ON public.todos(user_id);
CREATE INDEX idx_todos_date ON public.todos(todo_date);
CREATE INDEX idx_tasks_user_id ON public.tasks(user_id);
CREATE INDEX idx_tasks_date ON public.tasks(task_date);

-- Enable Row Level Security (RLS)
ALTER TABLE public.habits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.completions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies (users can only access their own data)
CREATE POLICY "Users can view their own habits"
ON public.habits FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own habits"
ON public.habits FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own habits"
ON public.habits FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own habits"
ON public.habits FOR DELETE USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own completions"
ON public.completions FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own completions"
ON public.completions FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own expenses"
ON public.expenses FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own expenses"
ON public.expenses FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own incomes"
ON public.incomes FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own incomes"
ON public.incomes FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own todos"
ON public.todos FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own todos"
ON public.todos FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own tasks"
ON public.tasks FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own tasks"
ON public.tasks FOR ALL USING (auth.uid() = user_id);

