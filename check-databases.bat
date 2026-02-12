@echo off
echo ========================================
echo Checking PRIMARY Database (3308)
echo ========================================
docker exec mysql-primary mysql -uroot -prootpassword -e "SELECT COUNT(*) as total_orders FROM replication_demo.orders;"
docker exec mysql-primary mysql -uroot -prootpassword -e "SELECT id, item, created_at FROM replication_demo.orders ORDER BY id DESC LIMIT 5;"

echo.
echo ========================================
echo Checking REPLICA Database (3307)
echo ========================================
docker exec mysql-replica mysql -uroot -prootpassword -e "SELECT COUNT(*) as total_orders FROM replication_demo.orders;"
docker exec mysql-replica mysql -uroot -prootpassword -e "SELECT id, item, created_at FROM replication_demo.orders ORDER BY id DESC LIMIT 5;"

echo.
echo ========================================
echo Replication Status
echo ========================================
docker exec mysql-replica mysql -uroot -prootpassword -e "SHOW REPLICA STATUS\G" | findstr /C:"Replica_IO_Running" /C:"Replica_SQL_Running" /C:"Seconds_Behind_Source"
pause
