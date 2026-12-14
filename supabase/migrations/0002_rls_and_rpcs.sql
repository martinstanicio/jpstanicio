-- 0002_rls_and_rpcs.sql
-- Row Level Security grants/policies and RPCs for public lookup and dashboard stats.

-- ============================================================================
-- Enable Row Level Security on all public tables
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicle_makes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.work_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vehicles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visit_mechanics ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Explicit schema & table grants (least privilege)
-- ============================================================================

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.businesses TO anon, authenticated;
GRANT UPDATE ON public.businesses TO authenticated;

GRANT SELECT ON public.business_hours TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.business_hours TO authenticated;

GRANT SELECT, INSERT, UPDATE ON public.vehicle_makes TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.work_categories TO authenticated;

-- No hard DELETE granted on vehicles or visits (soft delete via UPDATE only)
GRANT SELECT, INSERT, UPDATE ON public.vehicles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.visits TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visit_mechanics TO authenticated;

GRANT SELECT, UPDATE ON public.profiles TO authenticated;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- ============================================================================
-- RLS Policies
-- ============================================================================

-- businesses
CREATE POLICY "businesses_select_public"
  ON public.businesses
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "businesses_update_authenticated"
  ON public.businesses
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

-- business_hours
CREATE POLICY "business_hours_select_public"
  ON public.business_hours
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "business_hours_insert_authenticated"
  ON public.business_hours
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "business_hours_update_authenticated"
  ON public.business_hours
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "business_hours_delete_authenticated"
  ON public.business_hours
  FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL);

-- vehicle_makes
CREATE POLICY "vehicle_makes_select_authenticated"
  ON public.vehicle_makes
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "vehicle_makes_insert_authenticated"
  ON public.vehicle_makes
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "vehicle_makes_update_authenticated"
  ON public.vehicle_makes
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

-- work_categories
CREATE POLICY "work_categories_select_authenticated"
  ON public.work_categories
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "work_categories_insert_authenticated"
  ON public.work_categories
  FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "work_categories_update_authenticated"
  ON public.work_categories
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) IS NOT NULL)
  WITH CHECK ((SELECT auth.uid()) IS NOT NULL);

-- vehicles (soft delete via soft_delete_vehicle RPC)
CREATE POLICY "vehicles_select_authenticated"
  ON public.vehicles
  FOR SELECT
  TO authenticated
  USING (deleted_at IS NULL);

CREATE POLICY "vehicles_insert_authenticated"
  ON public.vehicles
  FOR INSERT
  TO authenticated
  WITH CHECK (deleted_at IS NULL AND (SELECT auth.uid()) IS NOT NULL);

CREATE POLICY "vehicles_update_authenticated"
  ON public.vehicles
  FOR UPDATE
  TO authenticated
  USING (deleted_at IS NULL AND (SELECT auth.uid()) IS NOT NULL)
  WITH CHECK (deleted_at IS NULL AND (SELECT auth.uid()) IS NOT NULL);

-- visits (soft delete via soft_delete_visit RPC)
CREATE POLICY "visits_select_authenticated"
  ON public.visits
  FOR SELECT
  TO authenticated
  USING (deleted_at IS NULL);

CREATE POLICY "visits_insert_authenticated"
  ON public.visits
  FOR INSERT
  TO authenticated
  WITH CHECK (
    deleted_at IS NULL
    AND (SELECT auth.uid()) IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.vehicles v
      WHERE v.id = vehicle_id
        AND v.deleted_at IS NULL
    )
  );

CREATE POLICY "visits_update_authenticated"
  ON public.visits
  FOR UPDATE
  TO authenticated
  USING (deleted_at IS NULL AND (SELECT auth.uid()) IS NOT NULL)
  WITH CHECK (deleted_at IS NULL AND (SELECT auth.uid()) IS NOT NULL);

-- visit_items (full CRUD when parent visit is not deleted)
CREATE POLICY "visit_items_select_authenticated"
  ON public.visit_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_items_insert_authenticated"
  ON public.visit_items
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_items_update_authenticated"
  ON public.visit_items
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_items_delete_authenticated"
  ON public.visit_items
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

-- visit_mechanics (full CRUD when parent visit is not deleted)
CREATE POLICY "visit_mechanics_select_authenticated"
  ON public.visit_mechanics
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_mechanics_insert_authenticated"
  ON public.visit_mechanics
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_mechanics_update_authenticated"
  ON public.visit_mechanics
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

CREATE POLICY "visit_mechanics_delete_authenticated"
  ON public.visit_mechanics
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.visits vis
      WHERE vis.id = visit_id
        AND vis.deleted_at IS NULL
    )
  );

-- profiles
CREATE POLICY "profiles_select_authenticated"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = id)
  WITH CHECK ((SELECT auth.uid()) = id);

-- ============================================================================
-- RPC: public.get_vehicle_history(p_plate text)
-- Public plate lookup returning ONLY whitelisted fields.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_vehicle_history(p_plate text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_plate text;
  v_vehicle record;
  v_next_service jsonb;
  v_visits jsonb;
BEGIN
  IF p_plate IS NULL THEN
    RETURN NULL;
  END IF;

  v_plate := public.normalize_plate(p_plate);
  IF NOT public.is_valid_plate(v_plate) THEN
    RETURN NULL;
  END IF;

  SELECT
    v.id,
    v.plate,
    CASE
      WHEN vm.is_locked AND NULLIF(btrim(v.make_other), '') IS NOT NULL
        THEN btrim(v.make_other)
      ELSE vm.name
    END AS make_name,
    v.model,
    v.version,
    v.year
  INTO v_vehicle
  FROM public.vehicles v
  JOIN public.vehicle_makes vm ON vm.id = v.make_id
  WHERE v.plate = v_plate
    AND v.deleted_at IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT
    CASE
      WHEN latest.next_service_km IS NOT NULL OR latest.next_service_date IS NOT NULL
        THEN jsonb_build_object(
          'km', latest.next_service_km,
          'date', latest.next_service_date
        )
      ELSE NULL
    END
  INTO v_next_service
  FROM (
    SELECT vis.next_service_km, vis.next_service_date
    FROM public.visits vis
    WHERE vis.vehicle_id = v_vehicle.id
      AND vis.deleted_at IS NULL
    ORDER BY vis.visit_date DESC, vis.created_at DESC
    LIMIT 1
  ) AS latest;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'visit_date', vis.visit_date,
        'odometer_km', vis.odometer_km,
        'items', COALESCE(
          (
            SELECT jsonb_agg(
              jsonb_build_object(
                'category', wc.name,
                'description', vi.description,
                'parts', vi.parts
              )
              ORDER BY vi.position ASC, vi.id ASC
            )
            FROM public.visit_items vi
            JOIN public.work_categories wc ON wc.id = vi.category_id
            WHERE vi.visit_id = vis.id
          ),
          '[]'::jsonb
        )
      )
      ORDER BY vis.visit_date DESC, vis.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_visits
  FROM public.visits vis
  WHERE vis.vehicle_id = v_vehicle.id
    AND vis.deleted_at IS NULL;

  RETURN jsonb_build_object(
    'plate', v_vehicle.plate,
    'make', v_vehicle.make_name,
    'model', v_vehicle.model,
    'version', v_vehicle.version,
    'year', v_vehicle.year,
    'next_service', v_next_service,
    'visits', v_visits
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_vehicle_history(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_vehicle_history(text) TO anon, authenticated, service_role;

-- ============================================================================
-- RPC: public.get_dashboard_stats(p_period text, p_series_mode text)
-- Authenticated dashboard statistics (SECURITY INVOKER, excludes soft deletes).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.get_dashboard_stats(
  p_period text DEFAULT 'month',
  p_series_mode text DEFAULT '30d'
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_today date := public.today_ar();
  v_week_start date := date_trunc('week', public.today_ar()::timestamp)::date;
  v_month_start date := date_trunc('month', public.today_ar()::timestamp)::date;
  v_period_start date;
  v_kpis jsonb;
  v_series jsonb;
  v_top_categories jsonb;
  v_top_models jsonb;
  v_upcoming_services jsonb;
  v_recent_visits jsonb;
BEGIN
  v_period_start := CASE p_period
    WHEN 'month' THEN v_month_start
    WHEN '3m' THEN (v_today - interval '3 months')::date
    WHEN 'year' THEN (v_today - interval '1 year')::date
    WHEN 'all' THEN NULL
    ELSE v_month_start
  END;

  -- KPIs
  SELECT jsonb_build_object(
    'visits_today', COUNT(*) FILTER (WHERE vis.visit_date = v_today),
    'visits_this_week', COUNT(*) FILTER (WHERE vis.visit_date >= v_week_start AND vis.visit_date <= v_today),
    'visits_this_month', COUNT(*) FILTER (WHERE vis.visit_date >= v_month_start AND vis.visit_date <= v_today),
    'distinct_vehicles_this_month', COUNT(DISTINCT vis.vehicle_id) FILTER (WHERE vis.visit_date >= v_month_start AND vis.visit_date <= v_today),
    'distinct_vehicles_all_time', COUNT(DISTINCT vis.vehicle_id)
  )
  INTO v_kpis
  FROM public.visits vis
  JOIN public.vehicles v ON v.id = vis.vehicle_id
  WHERE vis.deleted_at IS NULL
    AND v.deleted_at IS NULL;

  -- Visits series
  IF p_series_mode = 'weeks' THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(b.bucket_date, 'YYYY-MM-DD'),
          'label', to_char(b.bucket_date, 'DD/MM'),
          'count', COALESCE(c.cnt, 0)
        )
        ORDER BY b.bucket_date ASC
      ),
      '[]'::jsonb
    )
    INTO v_series
    FROM generate_series(
      (v_week_start - interval '11 weeks')::date,
      v_week_start,
      interval '1 week'
    ) AS b(bucket_date)
    LEFT JOIN (
      SELECT
        date_trunc('week', vis.visit_date::timestamp)::date AS bucket_date,
        COUNT(*)::integer AS cnt
      FROM public.visits vis
      JOIN public.vehicles v ON v.id = vis.vehicle_id
      WHERE vis.deleted_at IS NULL
        AND v.deleted_at IS NULL
        AND vis.visit_date >= (v_week_start - interval '11 weeks')::date
        AND vis.visit_date <= v_today
      GROUP BY 1
    ) c ON c.bucket_date = b.bucket_date::date;
  ELSIF p_series_mode = 'months' THEN
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(b.bucket_date, 'YYYY-MM-DD'),
          'label', to_char(b.bucket_date, 'MM/YYYY'),
          'count', COALESCE(c.cnt, 0)
        )
        ORDER BY b.bucket_date ASC
      ),
      '[]'::jsonb
    )
    INTO v_series
    FROM generate_series(
      (v_month_start - interval '11 months')::date,
      v_month_start,
      interval '1 month'
    ) AS b(bucket_date)
    LEFT JOIN (
      SELECT
        date_trunc('month', vis.visit_date::timestamp)::date AS bucket_date,
        COUNT(*)::integer AS cnt
      FROM public.visits vis
      JOIN public.vehicles v ON v.id = vis.vehicle_id
      WHERE vis.deleted_at IS NULL
        AND v.deleted_at IS NULL
        AND vis.visit_date >= (v_month_start - interval '11 months')::date
        AND vis.visit_date <= v_today
      GROUP BY 1
    ) c ON c.bucket_date = b.bucket_date::date;
  ELSE
    SELECT COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'date', to_char(b.bucket_date, 'YYYY-MM-DD'),
          'label', to_char(b.bucket_date, 'DD/MM'),
          'count', COALESCE(c.cnt, 0)
        )
        ORDER BY b.bucket_date ASC
      ),
      '[]'::jsonb
    )
    INTO v_series
    FROM generate_series(
      v_today - 29,
      v_today,
      interval '1 day'
    ) AS b(bucket_date)
    LEFT JOIN (
      SELECT
        vis.visit_date AS bucket_date,
        COUNT(*)::integer AS cnt
      FROM public.visits vis
      JOIN public.vehicles v ON v.id = vis.vehicle_id
      WHERE vis.deleted_at IS NULL
        AND v.deleted_at IS NULL
        AND vis.visit_date >= (v_today - 29)
        AND vis.visit_date <= v_today
      GROUP BY 1
    ) c ON c.bucket_date = b.bucket_date::date;
  END IF;

  -- Top work categories
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'category_id', cat.category_id,
        'name', cat.name,
        'count', cat.cnt
      )
      ORDER BY cat.cnt DESC, cat.name ASC
    ),
    '[]'::jsonb
  )
  INTO v_top_categories
  FROM (
    SELECT
      wc.id AS category_id,
      wc.name,
      COUNT(*)::integer AS cnt
    FROM public.visit_items vi
    JOIN public.work_categories wc ON wc.id = vi.category_id
    JOIN public.visits vis ON vis.id = vi.visit_id
    JOIN public.vehicles v ON v.id = vis.vehicle_id
    WHERE vis.deleted_at IS NULL
      AND v.deleted_at IS NULL
      AND (v_period_start IS NULL OR vis.visit_date >= v_period_start)
    GROUP BY wc.id, wc.name
    ORDER BY cnt DESC, wc.name ASC
    LIMIT 8
  ) AS cat;

  -- Top makes/models serviced
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'make', m.make_name,
        'model', m.model,
        'label', m.make_name || ' ' || m.model,
        'count', m.cnt
      )
      ORDER BY m.cnt DESC, m.make_name ASC, m.model ASC
    ),
    '[]'::jsonb
  )
  INTO v_top_models
  FROM (
    SELECT
      CASE
        WHEN vm.is_locked AND NULLIF(btrim(v.make_other), '') IS NOT NULL
          THEN btrim(v.make_other)
        ELSE vm.name
      END AS make_name,
      v.model,
      COUNT(*)::integer AS cnt
    FROM public.visits vis
    JOIN public.vehicles v ON v.id = vis.vehicle_id
    JOIN public.vehicle_makes vm ON vm.id = v.make_id
    WHERE vis.deleted_at IS NULL
      AND v.deleted_at IS NULL
      AND (v_period_start IS NULL OR vis.visit_date >= v_period_start)
    GROUP BY 1, v.model
    ORDER BY cnt DESC, 1 ASC, v.model ASC
    LIMIT 8
  ) AS m;

  -- Upcoming services (latest visit per active vehicle has next_service_date <= today + 30)
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'vehicle_id', up.vehicle_id,
        'plate', up.plate,
        'make', up.make_name,
        'model', up.model,
        'year', up.year,
        'next_service_date', up.next_service_date,
        'next_service_km', up.next_service_km,
        'is_overdue', up.is_overdue
      )
      ORDER BY up.is_overdue DESC, up.next_service_date ASC, up.plate ASC
    ),
    '[]'::jsonb
  )
  INTO v_upcoming_services
  FROM (
    SELECT
      latest.vehicle_id,
      latest.plate,
      latest.make_name,
      latest.model,
      latest.year,
      latest.next_service_date,
      latest.next_service_km,
      (latest.next_service_date < v_today) AS is_overdue
    FROM (
      SELECT DISTINCT ON (v.id)
        v.id AS vehicle_id,
        v.plate,
        CASE
          WHEN vm.is_locked AND NULLIF(btrim(v.make_other), '') IS NOT NULL
            THEN btrim(v.make_other)
          ELSE vm.name
        END AS make_name,
        v.model,
        v.year,
        vis.next_service_date,
        vis.next_service_km
      FROM public.vehicles v
      JOIN public.vehicle_makes vm ON vm.id = v.make_id
      JOIN public.visits vis ON vis.vehicle_id = v.id
      WHERE v.deleted_at IS NULL
        AND vis.deleted_at IS NULL
      ORDER BY v.id, vis.visit_date DESC, vis.created_at DESC
    ) AS latest
    WHERE latest.next_service_date IS NOT NULL
      AND latest.next_service_date <= (v_today + 30)
    ORDER BY (latest.next_service_date < v_today) DESC, latest.next_service_date ASC, latest.plate ASC
  ) AS up;

  -- Last 10 visits
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', rec.id,
        'visit_date', rec.visit_date,
        'odometer_km', rec.odometer_km,
        'vehicle_id', rec.vehicle_id,
        'plate', rec.plate,
        'make', rec.make_name,
        'model', rec.model,
        'year', rec.year,
        'categories', rec.categories
      )
      ORDER BY rec.visit_date DESC, rec.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_recent_visits
  FROM (
    SELECT
      vis.id,
      vis.visit_date,
      vis.created_at,
      vis.odometer_km,
      v.id AS vehicle_id,
      v.plate,
      CASE
        WHEN vm.is_locked AND NULLIF(btrim(v.make_other), '') IS NOT NULL
          THEN btrim(v.make_other)
        ELSE vm.name
      END AS make_name,
      v.model,
      v.year,
      COALESCE(
        (
          SELECT jsonb_agg(wc.name ORDER BY vi.position ASC, vi.id ASC)
          FROM public.visit_items vi
          JOIN public.work_categories wc ON wc.id = vi.category_id
          WHERE vi.visit_id = vis.id
        ),
        '[]'::jsonb
      ) AS categories
    FROM public.visits vis
    JOIN public.vehicles v ON v.id = vis.vehicle_id
    JOIN public.vehicle_makes vm ON vm.id = v.make_id
    WHERE vis.deleted_at IS NULL
      AND v.deleted_at IS NULL
    ORDER BY vis.visit_date DESC, vis.created_at DESC
    LIMIT 10
  ) AS rec;

  RETURN jsonb_build_object(
    'kpis', v_kpis,
    'visits_series', v_series,
    'top_categories', v_top_categories,
    'top_models', v_top_models,
    'upcoming_services', v_upcoming_services,
    'recent_visits', v_recent_visits
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_dashboard_stats(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_stats(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.normalize_plate(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_valid_plate(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.today_ar() TO authenticated, service_role;

-- ============================================================================
-- RPCs: public.soft_delete_vehicle(uuid) & public.soft_delete_visit(uuid)
-- Required because PostgreSQL checks SELECT USING (deleted_at IS NULL) against
-- the new row on UPDATE ... WHERE statements.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.soft_delete_vehicle(p_vehicle_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  UPDATE public.vehicles
  SET
    deleted_at = now(),
    deleted_by = v_uid,
    updated_at = now(),
    updated_by = v_uid
  WHERE id = p_vehicle_id
    AND deleted_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_vehicle(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.soft_delete_vehicle(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.soft_delete_visit(p_visit_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  UPDATE public.visits
  SET
    deleted_at = now(),
    deleted_by = v_uid,
    updated_at = now(),
    updated_by = v_uid
  WHERE id = p_visit_id
    AND deleted_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.soft_delete_visit(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.soft_delete_visit(uuid) TO authenticated, service_role;
