#!/bin/bash

echo "=== MySQL Replication Setup ==="
echo ""

echo "Step 1: Setting up replication user on PRIMARY..."
docker exec -i mysql-primary mysql -uroot -prootpassword <<EOF
CREATE USER IF NOT EXISTS 'repl'@'%' IDENTIFIED BY 'replpassword';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';
FLUSH PRIVILEGES;
SHOW MASTER STATUS;
EOF

echo ""
echo "Step 2: Configuring REPLICA..."
docker exec -i mysql-replica mysql -uroot -prootpassword <<EOF
STOP REPLICA;
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST='mysql-primary',
  SOURCE_PORT=3306,
  SOURCE_USER='repl',
  SOURCE_PASSWORD='replpassword',
  SOURCE_AUTO_POSITION=1;
START REPLICA;
SHOW REPLICA STATUS\G
EOF

echo ""
echo "=== Setup Complete ==="
echo "Check the output above to verify:"
echo "- Replica_IO_Running should be 'Yes'"
echo "- Replica_SQL_Running should be 'Yes'"
