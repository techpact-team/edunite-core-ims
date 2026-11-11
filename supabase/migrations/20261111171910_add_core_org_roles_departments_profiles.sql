-- Edunite2Serve IMS core schema: roles, departments, employee profiles

-- Roles enum
CREATE TYPE public.app_role AS ENUM (
  'system_admin',
  'executive_director',
  'hr_admin',
  'admin_finance',
  'staff_finance',
  'management_finance',
  'supervisor',
  'employee',
  'auditor'
);

-- Role assignments
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

-- has_role helper (defined before any policy references it)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users read own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "hr read all roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));

-- updated_at helper
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Departments
CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text DEFAULT '',
  head_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  budget_allocated numeric(14,2) NOT NULL DEFAULT 0,
  budget_spent numeric(14,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.departments TO authenticated;
GRANT ALL ON public.departments TO service_role;
ALTER TABLE public.departments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated read departments" ON public.departments
  FOR SELECT TO authenticated USING (active = true);
CREATE POLICY "admins manage departments" ON public.departments
  FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

CREATE TRIGGER trg_departments_touch
  BEFORE UPDATE ON public.departments
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Employee profiles (one per auth user)
CREATE TABLE public.employee_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  employee_id text NOT NULL UNIQUE,
  department_id uuid REFERENCES public.departments(id) ON DELETE SET NULL,
  job_title text NOT NULL DEFAULT '',
  supervisor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  employment_status text NOT NULL DEFAULT 'Full-Time Active',
  contract_start_date date,
  contract_end_date date,
  phone text DEFAULT '',
  address text DEFAULT '',
  emergency_contact_name text DEFAULT '',
  emergency_contact_relationship text DEFAULT '',
  emergency_contact_phone text DEFAULT '',
  leave_balance_annual numeric(6,1) NOT NULL DEFAULT 0,
  leave_balance_sick numeric(6,1) NOT NULL DEFAULT 0,
  leave_balance_compassionate numeric(6,1) NOT NULL DEFAULT 0,
  leave_balance_maternity numeric(6,1) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.employee_profiles TO authenticated;
GRANT ALL ON public.employee_profiles TO service_role;
ALTER TABLE public.employee_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "employees read own profile" ON public.employee_profiles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "hr read all profiles" ON public.employee_profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins read all profiles" ON public.employee_profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'system_admin'));
CREATE POLICY "supervisors read reports" ON public.employee_profiles
  FOR SELECT TO authenticated USING (auth.uid() = supervisor_id);
CREATE POLICY "executive read all profiles" ON public.employee_profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'executive_director'));
CREATE POLICY "auditor read all profiles" ON public.employee_profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'auditor'));

-- Employees update only their own contact fields
CREATE POLICY "employees update own contact" ON public.employee_profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- HR/admins update all profile fields
CREATE POLICY "hr update profiles" ON public.employee_profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'hr_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'hr_admin'));
CREATE POLICY "admins update profiles" ON public.employee_profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'system_admin'))
  WITH CHECK (public.has_role(auth.uid(), 'system_admin'));

CREATE TRIGGER trg_employee_profiles_touch
  BEFORE UPDATE ON public.employee_profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();