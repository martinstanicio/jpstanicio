-- 0001_schema_and_functions.sql
-- Core schema, constraints, helper functions, and audit triggers for jpstanicio.

-- ============================================================================
-- Helper functions
-- ============================================================================

-- Mirrors TypeScript normalizePlate() in @workspace/core:
-- trim whitespace, uppercase ASCII, strip any character outside A-Z and 0-9.
CREATE OR REPLACE FUNCTION public.normalize_plate(raw_plate text)
RETURNS text
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
  SELECT regexp_replace(
    upper(btrim(raw_plate)),
    '[^ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789]',
    '',
    'g'
  );
$$;

-- Mirrors TypeScript isValidPlate() in @workspace/core:
-- Argentine car/pickup plates only (ABC123 or AB123CD).
CREATE OR REPLACE FUNCTION public.is_valid_plate(normalized_plate text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
STRICT
SET search_path = ''
AS $$
  SELECT normalized_plate ~ '^(?:[ABCDEFGHIJKLMNOPQRSTUVWXYZ]{3}[0123456789]{3}|[ABCDEFGHIJKLMNOPQRSTUVWXYZ]{2}[0123456789]{3}[ABCDEFGHIJKLMNOPQRSTUVWXYZ]{2})$';
$$;

-- Current calendar date in Argentina (America/Argentina/Buenos_Aires).
CREATE OR REPLACE FUNCTION public.today_ar()
RETURNS date
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
$$;

-- ============================================================================
-- Tables
-- ============================================================================

CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.businesses (
  slug text PRIMARY KEY CHECK (slug IN ('spracing', 'elnuevopalacio')),
  name text NOT NULL CHECK (char_length(btrim(name)) > 0),
  address text,
  place_id text,
  lat double precision CHECK (lat IS NULL OR (lat >= -90 AND lat <= 90)),
  lng double precision CHECK (lng IS NULL OR (lng >= -180 AND lng <= 180)),
  phone text,
  whatsapp_number text,
  whatsapp_message text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id)
);

CREATE TABLE public.business_hours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  business_slug text NOT NULL REFERENCES public.businesses(slug) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday >= 0 AND weekday <= 6),
  opens_at time NOT NULL,
  closes_at time NOT NULL,
  CHECK (closes_at > opens_at)
);

CREATE INDEX business_hours_slug_weekday_idx
  ON public.business_hours (business_slug, weekday, opens_at);

CREATE TABLE public.vehicle_makes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) > 0),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  is_locked boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  CONSTRAINT vehicle_makes_name_key UNIQUE (name)
);

CREATE UNIQUE INDEX vehicle_makes_name_lower_uidx
  ON public.vehicle_makes (lower(btrim(name)));

CREATE TABLE public.work_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) > 0),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  CONSTRAINT work_categories_name_key UNIQUE (name)
);

CREATE UNIQUE INDEX work_categories_name_lower_uidx
  ON public.work_categories (lower(btrim(name)));

CREATE TABLE public.vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plate text NOT NULL CHECK (
    plate = public.normalize_plate(plate)
    AND public.is_valid_plate(plate)
  ),
  make_id uuid NOT NULL REFERENCES public.vehicle_makes(id),
  make_other text,
  model text NOT NULL CHECK (char_length(btrim(model)) > 0),
  version text,
  year smallint NOT NULL CHECK (
    year >= 1950
    AND year <= (EXTRACT(YEAR FROM (now() AT TIME ZONE 'America/Argentina/Buenos_Aires'))::integer + 1)
  ),
  vin text,
  engine text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.profiles(id)
);

CREATE UNIQUE INDEX vehicles_plate_active_uidx
  ON public.vehicles (plate)
  WHERE deleted_at IS NULL;

CREATE INDEX vehicles_make_id_idx
  ON public.vehicles (make_id);

CREATE TABLE public.visits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid NOT NULL REFERENCES public.vehicles(id),
  visit_date date NOT NULL DEFAULT public.today_ar() CHECK (visit_date <= public.today_ar()),
  odometer_km integer NOT NULL CHECK (odometer_km >= 0),
  next_service_km integer CHECK (next_service_km IS NULL OR next_service_km > odometer_km),
  next_service_date date CHECK (next_service_date IS NULL OR next_service_date > visit_date),
  internal_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES public.profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES public.profiles(id),
  deleted_at timestamptz,
  deleted_by uuid REFERENCES public.profiles(id)
);

CREATE INDEX visits_vehicle_id_active_idx
  ON public.visits (vehicle_id, visit_date DESC, created_at DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX visits_visit_date_active_idx
  ON public.visits (visit_date DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX visits_next_service_date_active_idx
  ON public.visits (next_service_date)
  WHERE deleted_at IS NULL AND next_service_date IS NOT NULL;

CREATE TABLE public.visit_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  position smallint NOT NULL DEFAULT 0 CHECK (position >= 0),
  category_id uuid NOT NULL REFERENCES public.work_categories(id),
  description text,
  parts text
);

CREATE INDEX visit_items_visit_id_idx
  ON public.visit_items (visit_id, position);

CREATE INDEX visit_items_category_id_idx
  ON public.visit_items (category_id);

CREATE TABLE public.visit_mechanics (
  visit_id uuid NOT NULL REFERENCES public.visits(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id),
  PRIMARY KEY (visit_id, profile_id)
);

CREATE INDEX visit_mechanics_profile_id_idx
  ON public.visit_mechanics (profile_id);

-- ============================================================================
-- Trigger functions & triggers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_display_name text;
BEGIN
  v_display_name := COALESCE(
    NULLIF(btrim(NEW.raw_user_meta_data ->> 'display_name'), ''),
    NULLIF(split_part(COALESCE(NEW.email, ''), '@', 1), ''),
    'Usuario'
  );

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, v_display_name)
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_profiles_updated_at();

CREATE OR REPLACE FUNCTION public.set_updated_audit_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at := now();
  NEW.updated_by := COALESCE((SELECT auth.uid()), NEW.updated_by);
  RETURN NEW;
END;
$$;

CREATE TRIGGER businesses_set_audit_fields
  BEFORE INSERT OR UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_audit_fields();

CREATE OR REPLACE FUNCTION public.set_audit_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := COALESCE(NEW.created_at, now());
    NEW.created_by := COALESCE(v_uid, NEW.created_by);
    NEW.updated_at := now();
    NEW.updated_by := COALESCE(v_uid, NEW.updated_by, NEW.created_by);
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.created_at := OLD.created_at;
    NEW.created_by := OLD.created_by;
    NEW.updated_at := now();
    NEW.updated_by := COALESCE(v_uid, NEW.updated_by, OLD.updated_by);
  END IF;

  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.set_soft_delete_fields()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.deleted_at IS NOT NULL THEN
      NEW.deleted_by := COALESCE(v_uid, NEW.deleted_by);
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL THEN
      NEW.deleted_by := COALESCE(v_uid, NEW.deleted_by);
    ELSIF NEW.deleted_at IS NULL AND OLD.deleted_at IS NOT NULL THEN
      NEW.deleted_by := NULL;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER vehicle_makes_set_audit_fields
  BEFORE INSERT OR UPDATE ON public.vehicle_makes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_audit_fields();

CREATE TRIGGER work_categories_set_audit_fields
  BEFORE INSERT OR UPDATE ON public.work_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.set_audit_fields();

CREATE TRIGGER vehicles_set_audit_fields
  BEFORE INSERT OR UPDATE ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_audit_fields();

CREATE TRIGGER vehicles_set_soft_delete_fields
  BEFORE INSERT OR UPDATE ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_soft_delete_fields();

CREATE TRIGGER visits_set_audit_fields
  BEFORE INSERT OR UPDATE ON public.visits
  FOR EACH ROW
  EXECUTE FUNCTION public.set_audit_fields();

CREATE TRIGGER visits_set_soft_delete_fields
  BEFORE INSERT OR UPDATE ON public.visits
  FOR EACH ROW
  EXECUTE FUNCTION public.set_soft_delete_fields();

CREATE OR REPLACE FUNCTION public.normalize_vehicle_plate()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.plate := public.normalize_plate(NEW.plate);
  RETURN NEW;
END;
$$;

CREATE TRIGGER vehicles_normalize_plate
  BEFORE INSERT OR UPDATE OF plate ON public.vehicles
  FOR EACH ROW
  EXECUTE FUNCTION public.normalize_vehicle_plate();

CREATE OR REPLACE FUNCTION public.protect_locked_vehicle_make()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF OLD.is_locked THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Locked vehicle make "%" cannot be deleted', OLD.name;
    END IF;

    IF NEW.name IS DISTINCT FROM OLD.name
      OR NEW.archived_at IS NOT NULL
      OR NEW.is_locked IS DISTINCT FROM OLD.is_locked
    THEN
      RAISE EXCEPTION 'Locked vehicle make "%" cannot be renamed or archived', OLD.name;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER vehicle_makes_protect_locked
  BEFORE UPDATE OR DELETE ON public.vehicle_makes
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_locked_vehicle_make();

CREATE OR REPLACE FUNCTION public.check_business_hours_no_overlap()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.business_hours bh
    WHERE bh.business_slug = NEW.business_slug
      AND bh.weekday = NEW.weekday
      AND bh.id <> NEW.id
      AND NEW.opens_at < bh.closes_at
      AND bh.opens_at < NEW.closes_at
  ) THEN
    RAISE EXCEPTION 'Business hours overlap for "%" on weekday %', NEW.business_slug, NEW.weekday
      USING ERRCODE = '23P01';
  END IF;

  RETURN NEW;
END;
$$;

CREATE CONSTRAINT TRIGGER business_hours_no_overlap
  AFTER INSERT OR UPDATE ON public.business_hours
  DEFERRABLE INITIALLY DEFERRED
  FOR EACH ROW
  EXECUTE FUNCTION public.check_business_hours_no_overlap();

-- Restrict internal trigger helper functions from direct RPC execution
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_profiles_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_audit_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_audit_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_soft_delete_fields() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.normalize_vehicle_plate() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.protect_locked_vehicle_make() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_business_hours_no_overlap() FROM PUBLIC, anon, authenticated;
