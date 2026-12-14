-- ============================================================================
-- BusTrip Polinela — Enterprise MySQL 8 SQL Objects
-- Mencakup Kontrak Proyek PBD:
-- F27 (CHECK), F47 & F111 (VIEW), F55/F66/F67/F92 (TRIGGER),
-- F63/F70 (FUNCTION), F64/F65/F69/F112/F113 (PROCEDURE + OUT/SIGNAL/SAVEPOINT/CURSOR),
-- F68 (EVENT), F153 (FULLTEXT INDEX)
-- ============================================================================

-- 1. FULLTEXT INDEX (F153: Pencarian teks penuh dengan peringkat relevansi)
SET @idx_exists := (
  SELECT COUNT(*) FROM information_schema.statistics
  WHERE table_schema = DATABASE()
    AND table_name = 'reservations'
    AND index_name = 'ft_reservations_search'
);
SET @sql_ft := IF(@idx_exists = 0,
  'ALTER TABLE reservations ADD FULLTEXT INDEX ft_reservations_search (activity_name, destination, description)',
  'SELECT 1'
);
PREPARE stmt_ft FROM @sql_ft;
EXECUTE stmt_ft;
DEALLOCATE PREPARE stmt_ft;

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
  DATE_FORMAT(r.departure_time, '%Y-%m') AS period_month,
  r.participant_count,
  r.status,
  TIMESTAMPDIFF(HOUR, r.departure_time, r.return_time) AS duration_hours,
  r.created_at
FROM reservations r
INNER JOIN tenants t ON t.id = r.tenant_id
INNER JOIN study_programs sp ON sp.id = t.study_program_id
INNER JOIN departments d ON d.id = sp.department_id
WHERE r.deleted_at IS NULL;

-- 3. STORED FUNCTIONS (F63 & F70)
DELIMITER $$

DROP FUNCTION IF EXISTS fn_calculate_trip_duration_hours$$
CREATE FUNCTION fn_calculate_trip_duration_hours(p_start DATETIME, p_end DATETIME)
RETURNS DECIMAL(10,2)
DETERMINISTIC
BEGIN
  IF p_start IS NULL OR p_end IS NULL OR p_end <= p_start THEN
    RETURN 0.00;
  END IF;
  RETURN ROUND(TIMESTAMPDIFF(MINUTE, p_start, p_end) / 60.0, 2);
END$$

DROP FUNCTION IF EXISTS fn_is_valid_polinela_code$$
CREATE FUNCTION fn_is_valid_polinela_code(p_code VARCHAR(50))
RETURNS TINYINT(1)
DETERMINISTIC
BEGIN
  IF p_code IS NULL OR CHAR_LENGTH(TRIM(p_code)) < 4 THEN
    RETURN 0;
  END IF;
  IF p_code REGEXP '^[A-Z0-9][A-Z0-9_-]{3,49}$' THEN
    RETURN 1;
  END IF;
  RETURN 0;
END$$

DROP FUNCTION IF EXISTS fn_estimate_trip_cost$$
CREATE FUNCTION fn_estimate_trip_cost(p_hours DECIMAL(10,2), p_participants INT)
RETURNS DECIMAL(12,2)
DETERMINISTIC
BEGIN
  DECLARE v_buses INT DEFAULT 1;
  IF p_hours <= 0 OR p_participants <= 0 THEN
    RETURN 0.00;
  END IF;
  SET v_buses = CEIL(p_participants / 40.0);
  RETURN ROUND(v_buses * (350000 + (p_hours * 75000)), 2);
END$$

-- 4. STORED PROCEDURES (F64, F65, F69, F112, F113)
DROP PROCEDURE IF EXISTS sp_refresh_daily_summary$$
CREATE PROCEDURE sp_refresh_daily_summary(IN p_summary_date VARCHAR(10))
BEGIN
  DECLARE v_total INT DEFAULT 0;
  DECLARE v_approved INT DEFAULT 0;
  DECLARE v_rejected INT DEFAULT 0;
  DECLARE v_completed INT DEFAULT 0;
  DECLARE v_participants INT DEFAULT 0;

  SELECT
    COUNT(*),
    COALESCE(SUM(CASE WHEN status IN ('APPROVED', 'ON_TRIP', 'COMPLETED') THEN 1 ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN status = 'COMPLETED' THEN 1 ELSE 0 END), 0),
    COALESCE(SUM(participant_count), 0)
  INTO v_total, v_approved, v_rejected, v_completed, v_participants
  FROM reservations
  WHERE deleted_at IS NULL
    AND DATE_FORMAT(created_at, '%Y-%m-%d') <= p_summary_date;

  INSERT INTO daily_summary_snapshots (
    summary_date, total_reservations, approved_count, rejected_count, completed_trips, total_participants, updated_at
  ) VALUES (
    p_summary_date, v_total, v_approved, v_rejected, v_completed, v_participants, NOW()
  )
  ON DUPLICATE KEY UPDATE
    total_reservations = VALUES(total_reservations),
    approved_count = VALUES(approved_count),
    rejected_count = VALUES(rejected_count),
    completed_trips = VALUES(completed_trips),
    total_participants = VALUES(total_participants),
    updated_at = NOW();
END$$

DROP PROCEDURE IF EXISTS sp_record_reservation_status_safe$$
CREATE PROCEDURE sp_record_reservation_status_safe(
  IN p_reservation_id INT,
  IN p_new_status VARCHAR(30),
  IN p_actor_id INT,
  IN p_notes TEXT,
  OUT p_status_code VARCHAR(40),
  OUT p_message VARCHAR(255)
)
BEGIN
  DECLARE v_current_status VARCHAR(30);
  DECLARE v_requester_id INT;
  DECLARE v_period_key VARCHAR(10);
  DECLARE v_is_locked TINYINT(1) DEFAULT 0;
  DECLARE v_not_found TINYINT(1) DEFAULT 0;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_not_found = 1;

  SELECT status, requester_id, DATE_FORMAT(departure_time, '%Y-%m')
  INTO v_current_status, v_requester_id, v_period_key
  FROM reservations
  WHERE id = p_reservation_id AND deleted_at IS NULL;

  IF v_not_found = 1 THEN
    SET p_status_code = 'NOT_FOUND';
    SET p_message = 'Reservasi tidak ditemukan';
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reservasi tidak ditemukan';
  END IF;

  SELECT COALESCE(MAX(is_locked), 0) INTO v_is_locked
  FROM period_locks WHERE period_key = v_period_key;

  IF v_is_locked = 1 THEN
    SET p_status_code = 'PERIOD_LOCKED';
    SET p_message = 'Periode transaksi sudah ditutup dan terkunci';
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Periode transaksi sudah ditutup dan terkunci';
  END IF;

  IF p_new_status = 'APPROVED' AND v_requester_id = p_actor_id THEN
    SET p_status_code = 'SOD_VIOLATION';
    SET p_message = 'Pembuat pengajuan tidak diperbolehkan menyetujui pengajuannya sendiri';
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemisahan tugas: pembuat tidak boleh menyetujui sendiri';
  END IF;

  START TRANSACTION;
    UPDATE reservations
    SET status = p_new_status,
        approved_by_id = IF(p_new_status = 'APPROVED', p_actor_id, approved_by_id),
        approved_at = IF(p_new_status = 'APPROVED', NOW(), approved_at),
        updated_at = NOW()
    WHERE id = p_reservation_id;

    SAVEPOINT sp_before_history;
    INSERT INTO reservation_status_histories (
      reservation_id, from_status, to_status, changed_by_id, notes, approval_level, created_at
    ) VALUES (
      p_reservation_id, v_current_status, p_new_status, p_actor_id, p_notes, 1, NOW()
    );
  COMMIT;

  SET p_status_code = 'OK';
  SET p_message = 'Status reservasi berhasil diperbarui';
END$$

DROP PROCEDURE IF EXISTS sp_flag_overdue_reservations_cursor$$
CREATE PROCEDURE sp_flag_overdue_reservations_cursor(OUT p_flagged_count INT)
BEGIN
  DECLARE v_done TINYINT(1) DEFAULT 0;
  DECLARE v_res_id INT;
  DECLARE v_res_code VARCHAR(40);
  DECLARE v_tenant_id INT;
  DECLARE v_requester_id INT;
  DECLARE v_already_notified INT DEFAULT 0;

  DECLARE cur_overdue CURSOR FOR
    SELECT id, reservation_code, tenant_id, requester_id
    FROM reservations
    WHERE deleted_at IS NULL
      AND status = 'PENDING'
      AND ((deadline_at IS NOT NULL AND deadline_at < NOW()) OR departure_time < NOW());

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  SET p_flagged_count = 0;

  OPEN cur_overdue;
  read_loop: LOOP
    FETCH cur_overdue INTO v_res_id, v_res_code, v_tenant_id, v_requester_id;
    IF v_done = 1 THEN
      LEAVE read_loop;
    END IF;

    SELECT COUNT(*) INTO v_already_notified
    FROM notifications
    WHERE reference_id = CONCAT('OVERDUE-', v_res_id) AND user_id = v_requester_id;

    IF v_already_notified = 0 THEN
      INSERT INTO notifications (user_id, tenant_id, type, title, message, reference_id, is_read, created_at)
      VALUES (
        v_requester_id,
        v_tenant_id,
        'DEPARTURE_REMINDER',
        CONCAT('Tenggat Reservasi Terlewati: ', v_res_code),
        CONCAT('Pengajuan ', v_res_code, ' melewati batas waktu persetujuan dan perlu segera ditinjau.'),
        CONCAT('OVERDUE-', v_res_id),
        0,
        NOW()
      );
      SET p_flagged_count = p_flagged_count + 1;
    END IF;
  END LOOP;
  CLOSE cur_overdue;
END$$

DROP PROCEDURE IF EXISTS sp_anonymize_user_pii$$
CREATE PROCEDURE sp_anonymize_user_pii(IN p_user_id INT, IN p_actor_id INT)
BEGIN
  START TRANSACTION;
    UPDATE users
    SET
      full_name = CONCAT('Pengguna Anonim #', id),
      email = CONCAT('anon-', id, '@anonymized.local'),
      nip_nim = NULL,
      phone = NULL,
      encrypted_phone = NULL,
      encrypted_nip_nim = NULL,
      is_active = 0,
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
      CAST(p_user_id AS CHAR),
      JSON_OBJECT('anonymizedUserId', p_user_id, 'reason', 'GDPR/PDP Privacy Deletion'),
      NOW()
    );
  COMMIT;
END$$

-- 5. TRIGGERS (F55, F66, F67, F92)
DROP TRIGGER IF EXISTS trg_buses_before_update_guard$$
CREATE TRIGGER trg_buses_before_update_guard
BEFORE UPDATE ON buses
FOR EACH ROW
BEGIN
  IF NEW.capacity <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Kapasitas bus harus lebih dari 0';
  END IF;
  IF NEW.last_odometer_km < OLD.last_odometer_km THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Odometer bus tidak boleh berkurang dari nilai sebelumnya';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_reservations_before_update_guard$$
CREATE TRIGGER trg_reservations_before_update_guard
BEFORE UPDATE ON reservations
FOR EACH ROW
BEGIN
  DECLARE v_locked TINYINT(1) DEFAULT 0;
  IF NEW.participant_count <= 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Jumlah peserta harus lebih dari 0';
  END IF;
  IF NEW.return_time <= NEW.departure_time THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Waktu kepulangan harus lebih besar dari waktu keberangkatan';
  END IF;
  IF NEW.status = 'APPROVED' AND NEW.approved_by_id IS NOT NULL AND NEW.approved_by_id = OLD.requester_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pemisahan tugas: pembuat reservasi tidak boleh menyetujui sendiri';
  END IF;
  SELECT COALESCE(MAX(is_locked), 0) INTO v_locked
  FROM period_locks WHERE period_key = DATE_FORMAT(OLD.departure_time, '%Y-%m');
  IF v_locked = 1 AND (NEW.status <> OLD.status OR NEW.departure_time <> OLD.departure_time) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Periode reservasi telah ditutup dan terkunci';
  END IF;
END$$

DROP TRIGGER IF EXISTS trg_reservations_after_update_audit$$
CREATE TRIGGER trg_reservations_after_update_audit
AFTER UPDATE ON reservations
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs (user_id, tenant_id, action, entity_type, entity_id, old_values, new_values, created_at)
    VALUES (
      COALESCE(NEW.approved_by_id, NEW.requester_id),
      NEW.tenant_id,
      'DB_TRIGGER_RESERVATION_STATUS',
      'RESERVATION',
      CAST(NEW.id AS CHAR),
      JSON_OBJECT('status', OLD.status),
      JSON_OBJECT('status', NEW.status),
      NOW()
    );
  END IF;
END$$

-- 6. SCHEDULED EVENT (F68: Event terjadwal rekap harian)
DROP EVENT IF EXISTS evt_daily_summary_refresh$$
CREATE EVENT evt_daily_summary_refresh
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 23 HOUR + INTERVAL 55 MINUTE)
DO
  CALL sp_refresh_daily_summary(DATE_FORMAT(NOW(), '%Y-%m-%d'))$$

DELIMITER ;

CALL sp_refresh_daily_summary(DATE_FORMAT(NOW(), '%Y-%m-%d'));
