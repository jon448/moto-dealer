ALTER TABLE motorcycle_models
  ADD COLUMN image_url TEXT NULL,
  ADD COLUMN image_source_url TEXT NULL,
  ADD COLUMN image_credit VARCHAR(500) NULL,
  ADD COLUMN image_license VARCHAR(120) NULL,
  ADD COLUMN image_checked_at DATETIME(3) NULL;
