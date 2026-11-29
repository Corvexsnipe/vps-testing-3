CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS sessions (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_sessions_user_id (user_id),
  INDEX idx_sessions_expires_at (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  token_hash CHAR(64) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  used TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_password_reset_user_id (user_id),
  CONSTRAINT fk_password_reset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vps (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  hostname VARCHAR(255) NOT NULL,
  ip_address VARCHAR(255) NOT NULL,
  operating_system VARCHAR(255) NOT NULL,
  cpu_model VARCHAR(255) NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending_installation',
  agent_token_hash CHAR(64) NOT NULL,
  agent_last_seen DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_vps_user_id (user_id),
  INDEX idx_vps_status (status),
  INDEX idx_vps_agent_last_seen (agent_last_seen),
  INDEX idx_vps_agent_token_hash (agent_token_hash),
  CONSTRAINT fk_vps_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS vps_metrics (
  id CHAR(36) PRIMARY KEY,
  vps_id CHAR(36) NOT NULL,
  cpu_usage DECIMAL(5,2) NOT NULL,
  ram_usage DECIMAL(5,2) NOT NULL,
  ram_used BIGINT NOT NULL,
  ram_total BIGINT NOT NULL,
  disk_usage DECIMAL(5,2) NOT NULL,
  disk_used BIGINT NOT NULL,
  disk_total BIGINT NOT NULL,
  load_average DECIMAL(5,2) NULL,
  uptime BIGINT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_vps_metrics_vps_id (vps_id),
  INDEX idx_vps_metrics_recorded_at (recorded_at),
  INDEX idx_vps_metrics_vps_recorded (vps_id, recorded_at),
  CONSTRAINT fk_vps_metrics_vps FOREIGN KEY (vps_id) REFERENCES vps(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS smtp_settings (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  smtp_host VARCHAR(255) NOT NULL,
  smtp_port INT NOT NULL,
  smtp_username VARCHAR(255) NOT NULL,
  encrypted_smtp_password TEXT NOT NULL,
  smtp_security VARCHAR(16) NOT NULL DEFAULT 'tls',
  from_name VARCHAR(255) NOT NULL DEFAULT 'Caspian Host',
  from_email VARCHAR(255) NOT NULL DEFAULT 'no-reply@caspian.host',
  alert_recipient VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_smtp_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS alert_settings (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  cpu_threshold DECIMAL(5,2) NOT NULL DEFAULT 95,
  ram_threshold DECIMAL(5,2) NOT NULL DEFAULT 95,
  disk_threshold DECIMAL(5,2) NOT NULL DEFAULT 95,
  alert_interval_seconds INT NOT NULL DEFAULT 60,
  alerts_enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_alert_settings_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS alert_events (
  id CHAR(36) PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  vps_id CHAR(36) NOT NULL,
  alert_type VARCHAR(16) NOT NULL,
  current_value DECIMAL(5,2) NOT NULL,
  threshold DECIMAL(5,2) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  error_message TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_alert_events_user_id (user_id),
  INDEX idx_alert_events_vps_id (vps_id),
  INDEX idx_alert_events_status (status),
  INDEX idx_alert_events_created_at (created_at),
  CONSTRAINT fk_alert_events_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_alert_events_vps FOREIGN KEY (vps_id) REFERENCES vps(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
