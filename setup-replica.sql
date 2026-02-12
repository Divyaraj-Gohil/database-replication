-- ============================================
-- MySQL Replica Setup Script
-- ============================================
-- Run these commands on mysql-replica container
-- ============================================

-- Step 1: Stop the replica
STOP REPLICA;

-- Step 2: Configure replica to connect to primary
-- Replace the values below with actual values from SHOW MASTER STATUS on primary
-- For Docker Compose, use service name 'mysql-primary' as host
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST='mysql-primary',
  SOURCE_PORT=3306,
  SOURCE_USER='repl',
  SOURCE_PASSWORD='replpassword',
  SOURCE_AUTO_POSITION=1;

-- Alternative (if SOURCE_AUTO_POSITION doesn't work, use manual position):
-- CHANGE REPLICATION SOURCE TO
--   SOURCE_HOST='mysql-primary',
--   SOURCE_PORT=3306,
--   SOURCE_USER='repl',
--   SOURCE_PASSWORD='replpassword',
--   SOURCE_LOG_FILE='mysql-bin.000001',
--   SOURCE_LOG_POS=1234;

-- Step 3: Start the replica
START REPLICA;

-- Step 4: Check replica status
SHOW REPLICA STATUS\G

-- ============================================
-- Verify replication is working:
-- - Replica_IO_Running should be 'Yes'
-- - Replica_SQL_Running should be 'Yes'
-- - Seconds_Behind_Source should be 0 or a small number
-- ============================================
