-- 0003_transactional_rpcs.sql
-- Transactional RPCs for atomic parent + child-row replacement on
-- businesses/business_hours and visits/visit_items/visit_mechanics.

-- ============================================================================
-- RPC: public.save_business_info(...)
-- Atomically updates public.businesses and replaces public.business_hours.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.save_business_info(
  p_slug text,
  p_address text DEFAULT NULL,
  p_place_id text DEFAULT NULL,
  p_lat double precision DEFAULT NULL,
  p_lng double precision DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_whatsapp_number text DEFAULT NULL,
  p_whatsapp_message text DEFAULT NULL,
  p_hours jsonb DEFAULT '[]'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_hours jsonb := COALESCE(p_hours, '[]'::jsonb);
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(v_hours) <> 'array' THEN
    RAISE EXCEPTION 'p_hours must be a JSON array' USING ERRCODE = '22023';
  END IF;

  UPDATE public.businesses
  SET
    address = NULLIF(btrim(p_address), ''),
    place_id = NULLIF(btrim(p_place_id), ''),
    lat = p_lat,
    lng = p_lng,
    phone = NULLIF(btrim(p_phone), ''),
    whatsapp_number = NULLIF(btrim(p_whatsapp_number), ''),
    whatsapp_message = NULLIF(btrim(p_whatsapp_message), '')
  WHERE slug = p_slug;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Business "%" not found', p_slug USING ERRCODE = 'P0002';
  END IF;

  DELETE FROM public.business_hours
  WHERE business_slug = p_slug;

  IF jsonb_array_length(v_hours) > 0 THEN
    INSERT INTO public.business_hours (business_slug, weekday, opens_at, closes_at)
    SELECT
      p_slug,
      (entry ->> 'weekday')::smallint,
      left(btrim(entry ->> 'opens_at'), 5)::time,
      left(btrim(entry ->> 'closes_at'), 5)::time
    FROM jsonb_array_elements(v_hours) AS entry;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.save_business_info(
  text, text, text, double precision, double precision, text, text, text, jsonb
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_business_info(
  text, text, text, double precision, double precision, text, text, text, jsonb
) TO authenticated, service_role;

-- ============================================================================
-- RPC: public.update_visit(...)
-- Atomically updates public.visits and replaces visit_items & visit_mechanics.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_visit(
  p_visit_id uuid,
  p_visit_date date,
  p_odometer_km integer,
  p_next_service_km integer DEFAULT NULL,
  p_next_service_date date DEFAULT NULL,
  p_internal_note text DEFAULT NULL,
  p_items jsonb DEFAULT '[]'::jsonb,
  p_mechanic_ids uuid[] DEFAULT ARRAY[]::uuid[]
)
RETURNS text
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid := (SELECT auth.uid());
  v_items jsonb := COALESCE(p_items, '[]'::jsonb);
  v_plate text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated' USING ERRCODE = '42501';
  END IF;

  IF jsonb_typeof(v_items) <> 'array' OR jsonb_array_length(v_items) = 0 THEN
    RAISE EXCEPTION 'At least one work item is required' USING ERRCODE = '22023';
  END IF;

  IF p_mechanic_ids IS NULL OR COALESCE(array_length(p_mechanic_ids, 1), 0) = 0 THEN
    RAISE EXCEPTION 'At least one mechanic is required' USING ERRCODE = '22023';
  END IF;

  SELECT v.plate
  INTO v_plate
  FROM public.visits vis
  JOIN public.vehicles v ON v.id = vis.vehicle_id
  WHERE vis.id = p_visit_id
    AND vis.deleted_at IS NULL
    AND v.deleted_at IS NULL
  FOR UPDATE OF vis;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Visit "%" not found', p_visit_id USING ERRCODE = 'P0002';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(v_items) AS entry
    JOIN public.work_categories wc ON wc.id = (entry ->> 'category_id')::uuid
    WHERE wc.archived_at IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM public.visit_items existing_vi
        WHERE existing_vi.visit_id = p_visit_id
          AND existing_vi.category_id = wc.id
      )
  ) THEN
    RAISE EXCEPTION 'Archived category cannot be newly added' USING ERRCODE = '22023';
  END IF;

  UPDATE public.visits
  SET
    visit_date = p_visit_date,
    odometer_km = p_odometer_km,
    next_service_km = p_next_service_km,
    next_service_date = p_next_service_date,
    internal_note = NULLIF(btrim(p_internal_note), '')
  WHERE id = p_visit_id
    AND deleted_at IS NULL;

  DELETE FROM public.visit_items
  WHERE visit_id = p_visit_id;

  INSERT INTO public.visit_items (visit_id, position, category_id, description, parts)
  SELECT
    p_visit_id,
    (entry.ordinality - 1)::smallint,
    (entry.item ->> 'category_id')::uuid,
    NULLIF(btrim(entry.item ->> 'description'), ''),
    NULLIF(btrim(entry.item ->> 'parts'), '')
  FROM jsonb_array_elements(v_items) WITH ORDINALITY AS entry(item, ordinality);

  DELETE FROM public.visit_mechanics
  WHERE visit_id = p_visit_id;

  INSERT INTO public.visit_mechanics (visit_id, profile_id)
  SELECT DISTINCT p_visit_id, mech_id
  FROM unnest(p_mechanic_ids) AS mech_id;

  RETURN v_plate;
END;
$$;

REVOKE ALL ON FUNCTION public.update_visit(
  uuid, date, integer, integer, date, text, jsonb, uuid[]
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_visit(
  uuid, date, integer, integer, date, text, jsonb, uuid[]
) TO authenticated, service_role;
