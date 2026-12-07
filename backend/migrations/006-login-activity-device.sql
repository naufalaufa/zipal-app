-- Menambahkan metadata perangkat tanpa mengubah atau menghapus log lama.
ALTER TABLE login_activities
    ADD COLUMN device_type VARCHAR(30) NULL AFTER role,
    ADD COLUMN device_name VARCHAR(120) NULL AFTER device_type,
    ADD COLUMN operating_system VARCHAR(100) NULL AFTER device_name,
    ADD COLUMN browser_name VARCHAR(100) NULL AFTER operating_system,
    ADD COLUMN ip_address VARCHAR(45) NULL AFTER browser_name,
    ADD COLUMN screen_resolution VARCHAR(30) NULL AFTER ip_address,
    ADD COLUMN timezone VARCHAR(100) NULL AFTER screen_resolution,
    ADD COLUMN language VARCHAR(35) NULL AFTER timezone,
    ADD COLUMN user_agent TEXT NULL AFTER language,
    ADD INDEX idx_login_activities_login_at (login_at);
