-- =====================================================
-- Migration: Add password_hash column to user table
-- =====================================================
-- Run this if you already created the tables without password_hash
-- =====================================================

-- Add password_hash column to user table
ALTER TABLE "user" 
ADD COLUMN IF NOT EXISTS password_hash VARCHAR(255);

-- Make it NOT NULL after adding (if you want to enforce it)
-- Note: You'll need to set passwords for existing users first
-- ALTER TABLE "user" ALTER COLUMN password_hash SET NOT NULL;

-- If you have existing users without passwords, you can set a default
-- (Users will need to reset their password)
-- UPDATE "user" 
-- SET password_hash = '$2b$10$rOzJqZqZqZqZqZqZqZqZqOqZqZqZqZqZqZqZqZqZqZqZqZqZqZqZq' 
-- WHERE password_hash IS NULL;

-- =====================================================
-- END OF MIGRATION
-- =====================================================

