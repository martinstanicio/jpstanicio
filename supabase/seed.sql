-- seed.sql
-- Initial reference catalogs, business info, dev staff users, and sample workshop data.

-- ============================================================================
-- Businesses & opening hours (Villa Crespo, Buenos Aires)
-- ============================================================================

INSERT INTO public.businesses (
  slug,
  name,
  address,
  place_id,
  lat,
  lng,
  phone,
  whatsapp_number,
  whatsapp_message
)
VALUES
  (
    'spracing',
    'SP Racing',
    'Av. Warnes 1250, Villa Crespo, CABA',
    NULL,
    -34.5988,
    -58.4452,
    '+541148551234',
    '5491148551234',
    'Hola SP Racing! Quería consultar por un turno para mi vehículo.'
  ),
  (
    'elnuevopalacio',
    'El Nuevo Palacio',
    'Av. Warnes 1280, Villa Crespo, CABA',
    NULL,
    -34.5991,
    -58.4456,
    '+541148555678',
    '5491148555678',
    'Hola El Nuevo Palacio! Quería consultar por un repuesto.'
  )
ON CONFLICT (slug) DO NOTHING;

-- Monday (1) to Friday (5): split shifts 08:30-12:30 and 14:00-18:30
-- Saturday (6): 09:00-13:00
-- Sunday (0): closed (no rows)
INSERT INTO public.business_hours (business_slug, weekday, opens_at, closes_at)
SELECT b.slug, d.weekday, s.opens_at, s.closes_at
FROM (VALUES ('spracing'), ('elnuevopalacio')) AS b(slug)
CROSS JOIN (VALUES (1), (2), (3), (4), (5)) AS d(weekday)
CROSS JOIN (
  VALUES
    ('08:30'::time, '12:30'::time),
    ('14:00'::time, '18:30'::time)
) AS s(opens_at, closes_at);

INSERT INTO public.business_hours (business_slug, weekday, opens_at, closes_at)
VALUES
  ('spracing', 6, '09:00'::time, '13:00'::time),
  ('elnuevopalacio', 6, '09:00'::time, '13:00'::time);

-- ============================================================================
-- Vehicle makes (Argentina common brands + locked "Otra")
-- ============================================================================

INSERT INTO public.vehicle_makes (name, sort_order, is_locked)
VALUES
  ('Volkswagen', 1, false),
  ('Ford', 2, false),
  ('Chevrolet', 3, false),
  ('Renault', 4, false),
  ('Peugeot', 5, false),
  ('Fiat', 6, false),
  ('Toyota', 7, false),
  ('Citroën', 8, false),
  ('Honda', 9, false),
  ('Nissan', 10, false),
  ('Hyundai', 11, false),
  ('Kia', 12, false),
  ('Jeep', 13, false),
  ('Mercedes-Benz', 14, false),
  ('BMW', 15, false),
  ('Audi', 16, false),
  ('Chery', 17, false),
  ('Otra', 999, true)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- Work categories (13 spec categories)
-- ============================================================================

INSERT INTO public.work_categories (name, sort_order)
VALUES
  ('Cambio de aceite y filtros', 1),
  ('Frenos', 2),
  ('Suspensión', 3),
  ('Distribución', 4),
  ('Embrague', 5),
  ('Motor', 6),
  ('Electricidad', 7),
  ('Neumáticos/Alineación y balanceo', 8),
  ('Refrigeración', 9),
  ('Aire acondicionado', 10),
  ('Diagnóstico/Escáner', 11),
  ('Service general', 12),
  ('Otro', 13)
ON CONFLICT (name) DO NOTHING;

-- ============================================================================
-- Local dev staff users (GoTrue auth.users + auth.identities -> public.profiles)
-- ============================================================================

INSERT INTO auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at,
  confirmation_token,
  email_change,
  email_change_token_new,
  recovery_token
)
VALUES
  (
    '00000000-0000-0000-0000-000000000000',
    '11111111-1111-4111-8111-111111111111',
    'authenticated',
    'authenticated',
    'taller@spracing.local',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Juan Pablo"}'::jsonb,
    now(),
    now(),
    '',
    '',
    '',
    ''
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '22222222-2222-4222-8222-222222222222',
    'authenticated',
    'authenticated',
    'repuestos@elnuevopalacio.local',
    '',
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{"display_name":"Martín"}'::jsonb,
    now(),
    now(),
    '',
    '',
    '',
    ''
  )
ON CONFLICT (id) DO NOTHING;

INSERT INTO auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
VALUES
  (
    '11111111-1111-4111-8111-111111111111',
    '11111111-1111-4111-8111-111111111111',
    '{"sub":"11111111-1111-4111-8111-111111111111","email":"taller@spracing.local","email_verified":true}'::jsonb,
    'email',
    '11111111-1111-4111-8111-111111111111',
    now(),
    now(),
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222222',
    '22222222-2222-4222-8222-222222222222',
    '{"sub":"22222222-2222-4222-8222-222222222222","email":"repuestos@elnuevopalacio.local","email_verified":true}'::jsonb,
    'email',
    '22222222-2222-4222-8222-222222222222',
    now(),
    now(),
    now()
  )
ON CONFLICT (provider_id, provider) DO NOTHING;

-- ============================================================================
-- Sample vehicles & visits for local development
-- ============================================================================

DO $$
DECLARE
  v_staff_id uuid := '11111111-1111-4111-8111-111111111111';
  v_vw_id uuid;
  v_ford_id uuid;
  v_toyota_id uuid;
  v_cat_aceite uuid;
  v_cat_frenos uuid;
  v_cat_distribucion uuid;
  v_cat_scanner uuid;
  v_veh_ab123cd uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_veh_abc123 uuid := 'aaaa2222-2222-4222-8222-222222222222';
  v_veh_deleted uuid := 'aaaa3333-3333-4333-8333-333333333333';
  v_vis_1 uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_vis_2 uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_vis_3 uuid := 'bbbb3333-3333-4333-8333-333333333333';
  v_vis_4 uuid := 'bbbb4444-4444-4444-8444-444444444444';
  v_today date := public.today_ar();
BEGIN
  SELECT id INTO v_vw_id FROM public.vehicle_makes WHERE name = 'Volkswagen';
  SELECT id INTO v_ford_id FROM public.vehicle_makes WHERE name = 'Ford';
  SELECT id INTO v_toyota_id FROM public.vehicle_makes WHERE name = 'Toyota';

  SELECT id INTO v_cat_aceite FROM public.work_categories WHERE name = 'Cambio de aceite y filtros';
  SELECT id INTO v_cat_frenos FROM public.work_categories WHERE name = 'Frenos';
  SELECT id INTO v_cat_distribucion FROM public.work_categories WHERE name = 'Distribución';
  SELECT id INTO v_cat_scanner FROM public.work_categories WHERE name = 'Diagnóstico/Escáner';

  INSERT INTO public.vehicles (
    id, plate, make_id, model, version, year, vin, engine, created_by, updated_by
  )
  VALUES
    (
      v_veh_ab123cd, 'AB123CD', v_vw_id, 'Gol Trend', '1.6 MSI', 2018,
      '9BWAB45U8JP000001', 'CFZ 1.6 8V', v_staff_id, v_staff_id
    ),
    (
      v_veh_abc123, 'ABC123', v_ford_id, 'Focus', '2.0 Titanium', 2014,
      '8AFZZZFFC8E000002', 'Duratec 2.0', v_staff_id, v_staff_id
    ),
    (
      v_veh_deleted, 'ZZ999ZZ', v_toyota_id, 'Corolla', '1.8 XEi', 2020,
      '9BRBL3FE0L0000003', '2ZR-FE', v_staff_id, v_staff_id
    )
  ON CONFLICT (id) DO NOTHING;

  UPDATE public.vehicles
  SET deleted_at = now(), deleted_by = v_staff_id
  WHERE id = v_veh_deleted AND deleted_at IS NULL;

  INSERT INTO public.visits (
    id, vehicle_id, visit_date, odometer_km, next_service_km, next_service_date, internal_note, created_by, updated_by
  )
  VALUES
    (
      v_vis_1,
      v_veh_ab123cd,
      v_today - 180,
      76900,
      86900,
      v_today - 10,
      'Cliente pidió revisar ruido en tren delantero en próximo turno.',
      v_staff_id,
      v_staff_id
    ),
    (
      v_vis_2,
      v_veh_ab123cd,
      v_today - 5,
      85230,
      95000,
      v_today + 15,
      'Nota interna privada: pérdida mínima en retén de cigüeñal, controlar.',
      v_staff_id,
      v_staff_id
    ),
    (
      v_vis_3,
      v_veh_abc123,
      v_today - 120,
      112400,
      122400,
      v_today - 7,
      'Nota interna: pastillas traseras al 30%.',
      v_staff_id,
      v_staff_id
    ),
    (
      v_vis_4,
      v_veh_deleted,
      v_today - 30,
      45000,
      55000,
      v_today + 5,
      'Registro de vehículo archivado/eliminado.',
      v_staff_id,
      v_staff_id
    )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.visit_items (visit_id, position, category_id, description, parts)
  VALUES
    (v_vis_1, 0, v_cat_distribucion, 'Cambio de kit completo de distribución y bomba de agua', 'Kit SKF + bomba Dolz'),
    (v_vis_2, 0, v_cat_aceite, 'Cambio de aceite sintético 5W30 y filtros', 'Aceite Castrol 5W30, filtro aceite y aire'),
    (v_vis_2, 1, v_cat_frenos, 'Cambio de pastillas delanteras y rectificado de discos', 'Pastillas Fras-le'),
    (v_vis_3, 0, v_cat_scanner, 'Diagnóstico por luz de check engine, limpieza de cuerpo mariposa', NULL),
    (v_vis_4, 0, v_cat_aceite, 'Service 45.000 km', 'Filtros originales')
  ON CONFLICT DO NOTHING;

  INSERT INTO public.visit_mechanics (visit_id, profile_id)
  VALUES
    (v_vis_1, v_staff_id),
    (v_vis_2, v_staff_id),
    (v_vis_3, v_staff_id),
    (v_vis_4, v_staff_id)
  ON CONFLICT DO NOTHING;
END;
$$;
