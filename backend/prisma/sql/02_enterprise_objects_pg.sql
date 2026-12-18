-- ============================================================================
-- BusTrip Polinela — Enterprise PostgreSQL (Neon) SQL Objects
-- Mencakup Kontrak Proyek PBD:
-- F27 (CHECK), F47 & F111 (VIEW), F55/F66/F67/F92 (TRIGGER),
-- F63/F70 (FUNCTION), F64/F65/F69/F112/F113 (PROCEDURE + CURSOR),
-- F153 (FULLTEXT GIN INDEX)
-- ============================================================================

-- 1. FULLTEXT GIN INDEX (F153: Pencarian teks penuh dengan peringkat relevansi)
CREATE INDEX IF NOT EXISTS ft_reservations_search
ON reservations
USING GIN (
  to_tsvector('simple', COALESCE(activity_name, '') || ' ' || COALESCE(destination, '') || ' ' || COALESCE(description, ''))
);

-- 2. SQL VIEWS (F47: Dashboard dari View & F111: View berlapis pembatas kolom/baris)
CREATE OR REPLACE VIEW vw_dashboard_tenant_summary AS
SELECT
  t.id AS tenant_id,
  t.code AS tenant_code,
  t.name AS tenant_name,
  COUNT(r.id) AS total_reservations,
  SUM(CASE WHEN r.status = 'PENDING' THEN 1 ELSE 0 END) AS pending_count,
  SUM(CASE WHEN r.status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_count,
  SUM(CASE WHEN r.status = 'ON_TRIP' THEN 1 ELSE 0 END) AS on_trip_count,
  SUM(CASE WHEN r.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_count,
  SUM(CASE WHEN r.status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_count,
  COALESCE(SUM(r.participant_count), 0) AS total_participants
FROM tenants t
LEFT JOIN reservations r ON r.tenant_id = t.id AND r.deleted_at IS NULL
WHERE t.deleted_at IS NULL
GROUP BY t.id, t.code, t.name;

CREATE OR REPLACE VIEW vw_fleet_utilization_summary AS
SELECT
  b.id AS bus_id,
  b.code AS bus_code,
  b.plate_number,
  b.name AS bus_name,
  b.capacity,
  b.status,
  b.last_odometer_km,
  COUNT(rb.id) AS total_assignments,
  SUM(CASE WHEN r.status = 'COMPLETED' THEN 1 ELSE 0 END) AS completed_trips,
  COALESCE(SUM(CASE WHEN tl.end_odometer_km IS NOT NULL AND tl.start_odometer_km IS NOT NULL
    THEN GREATEST(0, tl.end_odometer_km - tl.start_odometer_km) ELSE 0 END), 0) AS total_distance_km
FROM buses b
LEFT JOIN reservation_buses rb ON rb.bus_id = b.id
LEFT JOIN reservations r ON r.id = rb.reservation_id AND r.deleted_at IS NULL
LEFT JOIN trip_logs tl ON tl.reservation_bus_id = rb.id
WHERE b.deleted_at IS NULL
GROUP BY b.id, b.code, b.plate_number, b.name, b.capacity, b.status, b.last_odometer_km;

CREATE OR REPLACE VIEW vw_public_bus_availability AS
SELECT
  b.id AS bus_id,
  b.code AS bus_code,
  b.name AS bus_name,
  b.brand_model,
  b.capacity,
  b.year,
  b.status,
  (SELECT COUNT(*) FROM reservation_buses rb
   INNER JOIN reservations r ON r.id = rb.reservation_id
   WHERE rb.bus_id = b.id AND r.deleted_at IS NULL
     AND r.status IN ('APPROVED', 'ON_TRIP')
     AND rb.effective_end >= NOW()) AS upcoming_locked_slots
FROM buses b
WHERE b.deleted_at IS NULL;

CREATE OR REPLACE VIEW vw_reservation_analytics AS
SELECT
  r.id AS reservation_id,
  r.reservation_code,
  r.tenant_id,
  t.code AS tenant_code,
  t.name AS tenant_name,
  sp.name AS study_program_name,
  d.name AS department_name,
  r.activity_name,
  r.activity_type,
  r.destination,
  r.departure_time,
  r.return_time,
  TO_CHAR(r.departure_time, 'YYYY-MM') AS period_month,
  r.participant_count,
  r.status,
  FLOOR(EXTRACT(EPOCH FROM (r.return_time - r.departure_time)) / 3600)::INT AS duration_hours,
  r.created_at
FROM reservations r
INNER JOIN tenants t ON t.id = r.tenant_id
INNER JOIN study_programs sp ON sp.id = t.study_program_id
INNER JOIN departments d ON d.id = sp.department_id
WHERE r.deleted_at IS NULL;

-- 3. STORED FUNCTIONS (F63 & F70)
CREATE OR REPLACE FUNCTION fn_calculate_trip_duration_hours(p_start TIMESTAMP, p_end TIMESTAMP)
RETURNS NUMERIC(10, 2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_start IS NULL OR p_end IS NULL OR p_end <= p_start THEN
    RETURN 0.00;
  END IF;
  RETURN ROUND((EXTRACT(EPOCH FROM (p_end - p_start)) / 3600.0)::NUMERIC, 2);
END;
$$;

CREATE OR REPLACE FUNCTION fn_is_valid_polinela_code(p_code VARCHAR)
RETURNS BOOLEAN
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF p_code IS NULL OR CHAR_LENGTH(TRIM(p_code)) < 4 THEN
    RETURN FALSE;
  END IF;
  RETURN p_code ~ '^[A-Z0-9][A-Z0-9_-]{3,49}$';
END;
$$;

CREATE OR REPLACE FUNCTION fn_estimate_trip_cost(p_hours NUMERIC, p_participants INT)
RETURNS NUMERIC(12, 2)
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_buses INT := 1;
BEGIN
  IF p_hours <= 0 OR p_participants <= 0 THEN
    RETURN 0.00;
  END IF;
  v_buses := CEIL(p_participants / 40.0);
  RETURN ROUND((v_buses * (350000 + (p_hours * 75000)))::NUMERIC, 2);
END;
$$;

-- 4. STORED PROCEDURES & CURSOR FUNCTION (F64, F65, F69, F112, F113)
CREATE OR REPLACE PROCEDURE sp_refresh_daily_summary(p_summary_date VARCHAR)
LANGUAGE plpgsql
AS $$
DECLARE
  v_total INT := 0;
  v_approved INT := 0;
  v_rejected INT := 0;
  v_completed INT := 0;
  v_participants INT := 0;
BEGIN
  SELECT
    COUNT(*)::INT,
    COALESCE(SUM(CASE WHEN status IN ('APPROVED', 'ON_TRIP', 'COMPLETED') THEN 1 ELSE 0 END), 0)::INT,
    COALESCE(SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END), 0)::INT,
    COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0)::INT,
    COALESCE(SUM(participant_count), 0)::INT
  INTO v_total, v_approved, v_rejected, v_completed, v_participants
  FROM reservations
  WHERE deleted_at IS NULL
    AND TO_CHAR(created_at, 'YYYY-MM-DD') <= p_summary_date;

  INSERT INTO daily_summary_snapshots (
    summary_date, total_reservations, approved_count, rejected_count, completed_trips, total_participants, updated_at
  ) VALUES (
    p_summary_date, v_total, v_approved, v_rejected, v_completed, v_participants, NOW()
  )
  ON CONFLICT (summary_date) DO UPDATE SET
    total_reservations = EXCLUDED.total_reservations,
    approved_count = EXCLUDED.approved_count,
    rejected_count = EXCLUDED.rejected_count,
    completed_trips = EXCLUDED.completed_trips,
    total_participants = EXCLUDED.total_participants,
    updated_at = NOW();
END;
$$;

CREATE OR REPLACE FUNCTION fn_flag_overdue_reservations_cursor()
RETURNS INT
LANGUAGE plpgsql
AS $$
DECLARE
  v_flagged_count INT := 0;
  v_already_notified INT := 0;
  cur_overdue CURSOR FOR
    SELECT id, reservation_code, tenant_id, requester_id
    FROM reservations
    WHERE deleted_at IS NULL
      AND status = 'PENDING'
      AND ((deadline_at IS NOT NULL AND deadline_at < NOW()) OR departure_time < NOW());
  rec RECORD;
BEGIN
  OPEN cur_overdue;
  LOOP
    FETCH cur_overdue INTO rec;
    EXIT WHEN NOT FOUND;

    SELECT COUNT(*)::INT INTO v_already_notified
    FROM notifications
    WHERE reference_id = 'OVERDUE-' || rec.id::TEXT AND user_id = rec.requester_id;

    IF v_already_notified = 0 THEN
      INSERT INTO notifications (user_id, tenant_id, type, title, message, reference_id, is_read, created_at)
      VALUES (
        rec.requester_id,
        rec.tenant_id,
        'DEPARTURE_REMINDER',
        'Tenggat Reservasi Terlewati: ' || rec.reservation_code,
        'Pengajuan ' || rec.reservation_code || ' melewati batas waktu persetujuan dan perlu segera ditinjau.',
        'OVERDUE-' || rec.id::TEXT,
        FALSE,
        NOW()
      );
      v_flagged_count := v_flagged_count + 1;
    END IF;
  END LOOP;
  CLOSE cur_overdue;

  RETURN v_flagged_count;
END;
$$;

CREATE OR REPLACE PROCEDURE sp_anonymize_user_pii(p_user_id INT, p_actor_id INT)
LANGUAGE plpgsql
AS $$
BEGIN
  UPDATE users
  SET
    full_name = 'Pengguna Anonim #' || id::TEXT,
    email = 'anon-' || id::TEXT || '@anonymized.local',
    nip_nim = NULL,
    phone = NULL,
    encrypted_phone = NULL,
    encrypted_nip_nim = NULL,
    is_active = FALSE,
    status_reason = 'Anonimisasi hak hapus data pribadi',
    status_changed_by_id = p_actor_id,
    status_changed_at = NOW(),
    deleted_at = NOW()
  WHERE id = p_user_id;

  UPDATE user_sessions
  SET revoked_at = NOW()
  WHERE user_id = p_user_id AND revoked_at IS NULL;

  UPDATE data_deletion_requests
  SET status = 'COMPLETED', processed_by_id = p_actor_id, processed_at = NOW()
  WHERE user_id = p_user_id AND status IN ('PENDING', 'APPROVED');

  INSERT INTO audit_logs (user_id, action, entity_type, entity_id, new_values, created_at)
  VALUES (
    p_actor_id,
    'USER_PII_ANONYMIZED',
    'USER',
    p_user_id::TEXT,
    jsonb_build_object('anonymizedUserId', p_user_id, 'reason', 'GDPR/PDP Privacy Deletion'),
    NOW()
  );
END;
$$;

-- 5. TRIGGERS (F55, F66, F67, F92)
CREATE OR REPLACE FUNCTION fn_trg_buses_before_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.capacity <= 0 THEN
    RAISE EXCEPTION 'Kapasitas bus harus lebih dari 0';
  END IF;
  IF NEW.last_odometer_km < OLD.last_odometer_km THEN
    RAISE EXCEPTION 'Odometer bus tidak boleh berkurang dari nilai sebelumnya';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_buses_before_update_guard ON buses;
CREATE TRIGGER trg_buses_before_update_guard
BEFORE UPDATE ON buses
FOR EACH ROW
EXECUTE FUNCTION fn_trg_buses_before_update_guard();

CREATE OR REPLACE FUNCTION fn_trg_reservations_before_update_guard()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  v_locked BOOLEAN := FALSE;
BEGIN
  IF NEW.participant_count <= 0 THEN
    RAISE EXCEPTION 'Jumlah peserta harus lebih dari 0';
  END IF;
  IF NEW.return_time <= NEW.departure_time THEN
    RAISE EXCEPTION 'Waktu kepulangan harus lebih besar dari waktu keberangkatan';
  END IF;
  IF NEW.status = 'APPROVED' AND NEW.approved_by_id IS NOT NULL AND NEW.approved_by_id = OLD.requester_id THEN
    RAISE EXCEPTION 'Pemisahan tugas: pembuat reservasi tidak boleh menyetujui sendiri';
  END IF;

  SELECT COALESCE(BOOL_OR(is_locked), FALSE) INTO v_locked
  FROM period_locks WHERE period_key = TO_CHAR(OLD.departure_time, 'YYYY-MM');

  IF v_locked AND (NEW.status <> OLD.status OR NEW.departure_time <> OLD.departure_time) THEN
    RAISE EXCEPTION 'Periode reservasi telah ditutup dan terkunci';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reservations_before_update_guard ON reservations;
CREATE TRIGGER trg_reservations_before_update_guard
BEFORE UPDATE ON reservations
FOR EACH ROW
EXECUTE FUNCTION fn_trg_reservations_before_update_guard();

CREATE OR REPLACE FUNCTION fn_trg_reservations_after_update_audit()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs (user_id, tenant_id, action, entity_type, entity_id, old_values, new_values, created_at)
    VALUES (
      COALESCE(NEW.approved_by_id, NEW.requester_id),
      NEW.tenant_id,
      'DB_TRIGGER_RESERVATION_STATUS',
      'RESERVATION',
      NEW.id::TEXT,
      jsonb_build_object('status', OLD.status),
      jsonb_build_object('status', NEW.status),
      NOW()
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_reservations_after_update_audit ON reservations;
CREATE TRIGGER trg_reservations_after_update_audit
AFTER UPDATE ON reservations
FOR EACH ROW
EXECUTE FUNCTION fn_trg_reservations_after_update_audit();

-- Jalankan snapshot ringkasan harian awal
CALL sp_refresh_daily_summary(TO_CHAR(NOW(), 'YYYY-MM-DD'));
