CREATE DATABASE IF NOT EXISTS motodeal_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE motodeal_db;

CREATE TABLE IF NOT EXISTS motorcycle_models (
  make_id INT UNSIGNED NOT NULL,
  model_id INT UNSIGNED NOT NULL,
  make_name VARCHAR(120) NOT NULL,
  model_name VARCHAR(150) NOT NULL,
  model_year SMALLINT UNSIGNED NOT NULL,
  vehicle_type VARCHAR(80) NOT NULL,
  source VARCHAR(60) NOT NULL DEFAULT 'NHTSA vPIC',
  synced_at DATETIME(3) NOT NULL,
  image_url TEXT NULL,
  image_source_url TEXT NULL,
  image_credit VARCHAR(500) NULL,
  image_license VARCHAR(120) NULL,
  image_checked_at DATETIME(3) NULL,
  PRIMARY KEY (make_id, model_id, model_year),
  INDEX idx_motorcycle_brand_year (make_name, model_year),
  INDEX idx_motorcycle_name (model_name)
) ENGINE=InnoDB;
