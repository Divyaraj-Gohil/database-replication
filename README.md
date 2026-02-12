# MySQL Replication Demo

A complete demonstration of MySQL master-slave replication using Docker, Node.js, and Sequelize.

## Project Structure

```
mysql-replication-demo/
├── docker-compose.yml          # Docker Compose configuration
├── mysql-primary.cnf           # MySQL primary server configuration
├── mysql-replica.cnf           # MySQL replica server configuration
├── setup-replication.sql       # SQL script for primary setup
├── setup-replica.sql           # SQL script for replica setup
├── README.md                   # This file
└── app/
    ├── package.json            # Node.js dependencies
    ├── db.js                   # Sequelize replication configuration
    ├── order.model.js          # Order model definition
    └── index.js                # Demo application
```

## Prerequisites

- Docker and Docker Compose installed
- Node.js (v14 or higher) installed
- npm or yarn installed

## Step-by-Step Setup

### 1. Start Docker Containers

```bash
docker compose up -d
```

This will start:
- `mysql-primary` on port 3308 (mapped from container port 3306)
- `mysql-replica` on port 3307

Wait for both containers to be healthy (check with `docker compose ps`).

### 2. Setup Replication on Primary

Execute the following commands to set up the replication user on the primary:

```bash
# Connect to primary container
docker exec -it mysql-primary mysql -uroot -prootpassword

# Inside MySQL, run:
CREATE USER IF NOT EXISTS 'repl'@'%' IDENTIFIED BY 'replpassword';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';
FLUSH PRIVILEGES;
SHOW MASTER STATUS;
```

**Important:** Note the `File` and `Position` values from `SHOW MASTER STATUS` output (though with GTID, we'll use `SOURCE_AUTO_POSITION=1`).

Exit MySQL: `exit`

### 3. Setup Replica

Execute the following commands to configure the replica:

```bash
# Connect to replica container
docker exec -it mysql-replica mysql -uroot -prootpassword

# Inside MySQL, run:
STOP REPLICA;

CHANGE REPLICATION SOURCE TO
  SOURCE_HOST='mysql-primary',
  SOURCE_PORT=3306,
  SOURCE_USER='repl',
  SOURCE_PASSWORD='replpassword',
  SOURCE_AUTO_POSITION=1;

START REPLICA;

# Check replica status
SHOW REPLICA STATUS\G
```

**Verify replication is working:**
- `Replica_IO_Running` should be `Yes`
- `Replica_SQL_Running` should be `Yes`
- `Seconds_Behind_Source` should be `0` or a small number

Exit MySQL: `exit`

### 4. Install Node.js Dependencies

```bash
cd app
npm install
```

### 5. Run the Demo Application

```bash
node index.js
```

## What the Demo Does

1. **Connects** to the database (primary)
2. **Syncs** the schema (creates tables on primary)
3. **Inserts** a new order (write → primary)
4. **Waits** for replication to propagate
5. **Reads** all orders (read → replica)
6. **Reads** with `useMaster: true` (read → primary)
7. **Inserts** another order
8. **Verifies** replication by reading from replica

## Expected Output

You should see:
- INSERT operations going to PRIMARY (3308)
- SELECT operations going to REPLICA (3307)
- SELECT with `useMaster: true` going to PRIMARY (3308)
- All inserted records appearing on the replica

## Verifying Replication

### Method 1: Use the Verification Script (Recommended)

Run the verification script that directly queries both databases:

```bash
cd app
node verify-replication.js
```

This script will:
- Insert a test record via Sequelize
- Immediately check both databases to see where the insert went
- Wait for replication and verify the record appears on replica
- Show all records from both databases for comparison

### Method 2: Use the Batch Script (Windows)

```bash
check-databases.bat
```

This shows:
- Record counts on both databases
- Latest 5 records from each database
- Replication status

### Method 3: Manual Database Queries

**Check PRIMARY (3308):**
```bash
docker exec mysql-primary mysql -uroot -prootpassword -e "SELECT COUNT(*) as count FROM replication_demo.orders;"
docker exec mysql-primary mysql -uroot -prootpassword -e "SELECT * FROM replication_demo.orders ORDER BY id DESC LIMIT 5;"
```

**Check REPLICA (3307):**
```bash
docker exec mysql-replica mysql -uroot -prootpassword -e "SELECT COUNT(*) as count FROM replication_demo.orders;"
docker exec mysql-replica mysql -uroot -prootpassword -e "SELECT * FROM replication_demo.orders ORDER BY id DESC LIMIT 5;"
```

**Compare counts:**
```bash
# Primary count
docker exec mysql-primary mysql -uroot -prootpassword -e "SELECT COUNT(*) FROM replication_demo.orders;" -N

# Replica count  
docker exec mysql-replica mysql -uroot -prootpassword -e "SELECT COUNT(*) FROM replication_demo.orders;" -N
```

### Method 4: Connect with MySQL Client

You can also connect directly using any MySQL client:
- **Primary**: `localhost:3308` (user: `root`, password: `rootpassword`)
- **Replica**: `localhost:3307` (user: `root`, password: `rootpassword`)

## Troubleshooting

### Check Container Status
```bash
docker compose ps
```

### View Primary Logs
```bash
docker compose logs mysql-primary
```

### View Replica Logs
```bash
docker compose logs mysql-replica
```

### Check Replication Status
```bash
docker exec mysql-replica mysql -uroot -prootpassword -e "SHOW REPLICA STATUS\G"
```

### Reset Everything
```bash
docker compose down -v
docker compose up -d
```

Then repeat the setup steps.

## How Sequelize Replication Works

Sequelize automatically routes:
- **Write operations** (INSERT, UPDATE, DELETE) → Primary database
- **Read operations** (SELECT) → Replica database
- **Read with `useMaster: true`** → Primary database

This is configured in `app/db.js` using the `replication` option.

## Configuration Details

### Primary MySQL (mysql-primary)
- Host Port: 3308 (container port: 3306)
- Server ID: 1
- Binary logging: Enabled (ROW format)
- GTID: Enabled

### Replica MySQL (mysql-replica)
- Port: 3307
- Server ID: 2
- Read-only: Yes
- GTID: Enabled

## Clean Up

To stop and remove all containers and volumes:

```bash
docker compose down -v
```

## Notes

- The replica is configured as read-only to prevent accidental writes
- GTID (Global Transaction Identifier) is enabled for easier replication management
- The demo uses a 2-second wait for replication, which is usually sufficient for local testing
- In production, you would monitor replication lag and handle errors appropriately
