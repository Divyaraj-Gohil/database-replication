@echo off
echo === MySQL Replication Setup ===
echo.

echo Step 1: Setting up replication user on PRIMARY...
docker exec -i mysql-primary mysql -uroot -prootpassword -e "CREATE USER IF NOT EXISTS 'repl'@'%%' IDENTIFIED BY 'replpassword';"
docker exec -i mysql-primary mysql -uroot -prootpassword -e "GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%%';"
docker exec -i mysql-primary mysql -uroot -prootpassword -e "FLUSH PRIVILEGES;"
docker exec -i mysql-primary mysql -uroot -prootpassword -e "SHOW MASTER STATUS;"

echo.
echo Step 2: Configuring REPLICA...
docker exec -i mysql-replica mysql -uroot -prootpassword -e "STOP REPLICA;"
docker exec -i mysql-replica mysql -uroot -prootpassword -e "CHANGE REPLICATION SOURCE TO SOURCE_HOST='mysql-primary', SOURCE_PORT=3306, SOURCE_USER='repl', SOURCE_PASSWORD='replpassword', SOURCE_AUTO_POSITION=1;"
docker exec -i mysql-replica mysql -uroot -prootpassword -e "START REPLICA;"
docker exec -i mysql-replica mysql -uroot -prootpassword -e "SHOW REPLICA STATUS\G"

echo.
echo === Setup Complete ===
echo Check the output above to verify:
echo - Replica_IO_Running should be 'Yes'
echo - Replica_SQL_Running should be 'Yes'
pause
