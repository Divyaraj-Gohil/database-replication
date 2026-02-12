-- ============================================
-- MySQL Replication Setup Script
-- ============================================
-- Run these commands on mysql-primary container
-- ============================================

-- Step 1: Create replication user
CREATE USER IF NOT EXISTS 'repl'@'%' IDENTIFIED BY 'replpassword';

-- Step 2: Grant replication privileges
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';

-- Step 3: Flush privileges
FLUSH PRIVILEGES;

-- Step 4: Show master status (save the File and Position values)
SHOW MASTER STATUS;

-- ============================================
-- Expected output from SHOW MASTER STATUS:
-- File: mysql-bin.000001 (or similar)
-- Position: 1234 (or similar)
-- ============================================
