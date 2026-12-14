-- ============================================================================
-- BusTrip Polinela — Akun Basis Data Hak Minimum (F19 & F58)
-- Jalankan oleh DBA (root) pada MySQL 8 XAMPP:
--   mysql -u root < backend/prisma/sql/03_db_roles_grants.sql
-- ============================================================================

CREATE USER IF NOT EXISTS 'bustrip_app'@'localhost' IDENTIFIED BY 'BusTripApp#2026!';
CREATE USER IF NOT EXISTS 'bustrip_readonly'@'localhost' IDENTIFIED BY 'BusTripRead#2026!';

-- Hak aplikasi terbatas (tanpa DROP, ALTER, SUPER, FILE)
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON bustrip_polinela.* TO 'bustrip_app'@'localhost';

-- F58: Log & audit tidak boleh diubah/dihapus oleh akun aplikasi (append-only)
REVOKE UPDATE, DELETE ON bustrip_polinela.audit_logs FROM 'bustrip_app'@'localhost';
REVOKE UPDATE, DELETE ON bustrip_polinela.error_logs FROM 'bustrip_app'@'localhost';
GRANT SELECT, INSERT ON bustrip_polinela.audit_logs TO 'bustrip_app'@'localhost';
GRANT SELECT, INSERT ON bustrip_polinela.error_logs TO 'bustrip_app'@'localhost';

-- F111 & F120: Akun baca-saja khusus VIEW (dipakai analitik & Text-to-SQL aman)
GRANT SELECT ON bustrip_polinela.vw_dashboard_tenant_summary TO 'bustrip_readonly'@'localhost';
GRANT SELECT ON bustrip_polinela.vw_fleet_utilization_summary TO 'bustrip_readonly'@'localhost';
GRANT SELECT ON bustrip_polinela.vw_public_bus_availability TO 'bustrip_readonly'@'localhost';
GRANT SELECT ON bustrip_polinela.vw_reservation_analytics TO 'bustrip_readonly'@'localhost';

FLUSH PRIVILEGES;
