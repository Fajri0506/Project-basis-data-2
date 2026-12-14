# Entity Relationship Diagram (ERD) & Alur Sistem
## BusTrip Polinela

---

## 1. Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    DEPARTMENTS ||--o{ STUDY_PROGRAMS : memiliki
    STUDY_PROGRAMS ||--|| TENANTS : dipetakan_ke
    TENANTS ||--o{ USERS : menaungi
    TENANTS ||--o{ RESERVATIONS : memiliki
    TENANTS ||--o{ RESERVATION_PARTICIPANTS : memiliki
    TENANTS ||--o{ NOTIFICATIONS : menerima
    TENANTS ||--o{ AUDIT_LOGS : mencatat

    USERS ||--o| DRIVERS : memiliki_profil
    USERS ||--o{ RESERVATIONS : mengajukan
    USERS ||--o{ RESERVATIONS : memproses
    USERS ||--o{ RESERVATION_BUSES : menugaskan
    USERS ||--o{ MAINTENANCE_SCHEDULES : membuat
    USERS ||--o{ NOTIFICATIONS : ditujukan_ke
    USERS ||--o{ AUDIT_LOGS : melakukan
    USERS ||--o{ SYSTEM_SETTINGS : memperbarui

    BUSES ||--o{ RESERVATIONS : preferensi
    BUSES ||--o{ RESERVATION_BUSES : dialokasikan_ke
    BUSES ||--o{ MAINTENANCE_SCHEDULES : menjalani
    BUSES ||--o{ TRIP_LOGS : mencatat

    DRIVERS ||--o{ RESERVATION_BUSES : mengemudikan
    DRIVERS ||--o{ TRIP_LOGS : melaporkan

    RESERVATIONS ||--o{ RESERVATION_BUSES : menggunakan
    RESERVATIONS ||--o{ RESERVATION_PARTICIPANTS : beranggotakan
    RESERVATIONS ||--o{ TRIP_LOGS : menghasilkan

    RESERVATION_BUSES ||--o| TRIP_LOGS : melacak

    DEPARTMENTS {
        int id PK
        varchar code UK
        varchar name
        text description
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    STUDY_PROGRAMS {
        int id PK
        int department_id FK
        varchar code UK
        varchar name
        varchar degree_level
        varchar accreditation
        boolean is_active
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    TENANTS {
        int id PK
        int study_program_id FK
        varchar code UK
        varchar name
        varchar slug UK
        varchar contact_email
        varchar contact_phone
        text address
        enum status
        int max_active_reservations
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    USERS {
        int id PK
        int tenant_id FK
        enum role
        varchar full_name
        varchar email UK
        varchar nip_nim
        varchar phone
        varchar password_hash
        boolean is_active
        datetime last_login_at
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    BUSES {
        int id PK
        varchar code UK
        varchar plate_number UK
        varchar name
        varchar brand_model
        int capacity
        int year
        enum status
        varchar photo_url
        json facilities
        int last_odometer_km
        text notes
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    DRIVERS {
        int id PK
        int user_id FK
        varchar employee_code UK
        varchar license_number UK
        varchar license_type
        datetime license_expiry
        enum status
        int experience_years
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    RESERVATIONS {
        int id PK
        varchar reservation_code UK
        int tenant_id FK
        int requester_id FK
        int preferred_bus_id FK
        varchar activity_name
        enum activity_type
        varchar pic_name
        varchar pic_phone
        varchar destination
        varchar departure_point
        datetime departure_time
        datetime return_time
        int participant_count
        text description
        varchar request_letter_url
        enum status
        int approved_by_id FK
        datetime approved_at
        text rejection_reason
        text cancelled_reason
        text activity_report_summary
        varchar activity_report_url
        datetime created_at
        datetime updated_at
        datetime deleted_at
    }

    RESERVATION_BUSES {
        int id PK
        int reservation_id FK
        int bus_id FK
        int driver_id FK
        int assigned_by_id FK
        datetime effective_start
        datetime effective_end
        boolean driver_confirmed
        datetime driver_confirmed_at
        boolean checklist_passed
        json checklist_data
        text checklist_notes
        datetime created_at
        datetime updated_at
    }

    RESERVATION_PARTICIPANTS {
        int id PK
        int tenant_id FK
        int reservation_id FK
        varchar full_name
        varchar identifier_number
        enum participant_role
        varchar phone
        text notes
        datetime created_at
        datetime updated_at
    }

    MAINTENANCE_SCHEDULES {
        int id PK
        int bus_id FK
        varchar title
        enum maintenance_type
        text description
        datetime start_time
        datetime end_time
        enum status
        decimal cost
        varchar vendor_name
        int created_by_id FK
        datetime created_at
        datetime updated_at
    }

    TRIP_LOGS {
        int id PK
        int reservation_id FK
        int reservation_bus_id FK
        int bus_id FK
        int driver_id FK
        enum status
        datetime departed_at
        datetime arrived_at
        int start_odometer_km
        int end_odometer_km
        decimal fuel_liters
        text incident_report
        text driver_notes
        varchar weather_condition
        datetime created_at
        datetime updated_at
    }

    NOTIFICATIONS {
        int id PK
        int user_id FK
        int tenant_id FK
        enum type
        varchar title
        text message
        varchar reference_id
        boolean is_read
        datetime read_at
        datetime created_at
    }

    AUDIT_LOGS {
        int id PK
        int user_id FK
        int tenant_id FK
        varchar action
        varchar entity_type
        varchar entity_id
        json old_values
        json new_values
        varchar ip_address
        varchar user_agent
        datetime created_at
    }

    SYSTEM_SETTINGS {
        int id PK
        varchar setting_key UK
        varchar setting_value
        varchar value_type
        varchar description
        int updated_by_id FK
        datetime updated_at
    }
```

---

## 2. Penjelasan Relasi & Indeks Kritis

1. **Hierarki Akademik & Multi-Tenancy**:
   - `departments` (1) -> (N) `study_programs` (1) -> (1) `tenants`.
   - `tenants.id` menjadi kunci isolasi (`tenant_id`) pada `users`, `reservations`, `reservation_participants`, `notifications`, dan `audit_logs`.
2. **Pencarian & Anti Bentrok Jadwal**:
   - `reservations` memiliki composite index `(tenant_id, status)` dan `(departure_time, return_time)`.
   - `reservation_buses` memiliki unique constraint `(reservation_id, bus_id)` dan composite index `(bus_id, effective_start, effective_end)` serta `(driver_id, effective_start, effective_end)` untuk mempercepat pengecekan tumpang tindih interval waktu.
   - `maintenance_schedules` memiliki composite index `(bus_id, start_time, end_time, status)` untuk mencegah bus yang sedang dalam perawatan dijadwalkan untuk perjalanan.

---

## 3. Flowchart Proses Reservasi & Anti Bentrok Jadwal

```mermaid
flowchart TD
    A["Admin Prodi membuka Kalender Bus"] --> B["Admin Prodi mengisi form reservasi dan unggah surat PDF"]
    B --> C{"Validasi form dan file PDF valid?"}
    C -- Tidak --> B
    C -- Ya --> D["Simpan reservasi berstatus PENDING di MySQL"]
    D --> E["Kirim notifikasi pengajuan baru ke Pengelola Transportasi"]
    E --> F["Pengelola Transportasi meninjau pengajuan"]
    F --> G{"Keputusan Pengelola"}
    G -- Ditolak --> H["Isi alasan penolakan wajib"]
    H --> I["Ubah status menjadi REJECTED dan kirim notifikasi ke Admin Prodi"]
    I --> J{"Admin Prodi ingin merevisi?"}
    J -- Ya --> B
    J -- Tidak --> Z["Selesai"]

    G -- Disetujui --> K["Pilih satu atau lebih pasangan Armada Bus dan Sopir"]
    K --> L["Mulai Transaksi InnoDB dan Kunci Baris SELECT ... FOR UPDATE"]
    L --> M{"Status bus ACTIVE dan Total Kapasitas >= Peserta?"}
    M -- Tidak --> N["Rollback Transaksi dan kembalikan error kapasitas/status"]
    M -- Ya --> O{"Cek Overlap Jadwal Bus, Perawatan, dan Sopir"}
    O -- Bentrok --> P["Rollback Transaksi dan kembalikan 409 Conflict"]
    O -- Aman --> Q["Simpan reservation_buses dan trip_logs awal"]
    Q --> R["Ubah status reservasi menjadi APPROVED dan Commit Transaksi"]
    R --> S["Kirim notifikasi ke Admin Prodi dan Sopir"]
    S --> T["Admin Prodi mengunduh Bukti Reservasi PDF"]
    T --> U["Sopir konfirmasi kesiapan dan isi checklist kendaraan"]
    U --> V["Sopir mulai perjalanan status ON_TRIP dan KM awal"]
    V --> W["Sopir menyelesaikan perjalanan status COMPLETED dan KM akhir"]
    W --> Z
```
