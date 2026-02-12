# Quick Start Guide

## 1. Start Docker Containers

```bash
docker compose up -d
```

Wait for containers to be healthy:
```bash
docker compose ps
```

## 2. Setup Replication

### Option A: Use the automated script (Windows)
```bash
setup-replication.bat
```

### Option B: Use the automated script (Linux/Mac)
```bash
chmod +x setup-replication.sh
./setup-replication.sh
```

### Option C: Manual setup

**On PRIMARY:**
```bash
docker exec -it mysql-primary mysql -uroot -prootpassword
```
Then run:
```sql
CREATE USER IF NOT EXISTS 'repl'@'%' IDENTIFIED BY 'replpassword';
GRANT REPLICATION SLAVE ON *.* TO 'repl'@'%';
FLUSH PRIVILEGES;
SHOW MASTER STATUS;
exit;
```

**On REPLICA:**
```bash
docker exec -it mysql-replica mysql -uroot -prootpassword
```
Then run:
```sql
STOP REPLICA;
CHANGE REPLICATION SOURCE TO
  SOURCE_HOST='mysql-primary',
  SOURCE_PORT=3306,
  SOURCE_USER='repl',
  SOURCE_PASSWORD='replpassword',
  SOURCE_AUTO_POSITION=1;
START REPLICA;
SHOW REPLICA STATUS\G
exit;
```

Verify replication:
- `Replica_IO_Running` = `Yes`
- `Replica_SQL_Running` = `Yes`

## 3. Install Node.js Dependencies

```bash
cd app
npm install
```

## 4. Run the Demo

```bash
node index.js
```

## Expected Output

You should see:
- ✅ INSERT operations → PRIMARY (3308)
- ✅ SELECT operations → REPLICA (3307)
- ✅ SELECT with `useMaster: true` → PRIMARY (3308)
- ✅ All records replicated to replica

## Troubleshooting

**Check replication status:**
```bash
docker exec -it mysql-replica mysql -uroot -prootpassword -e "SHOW REPLICA STATUS\G"
```

**View logs:**
```bash
docker compose logs mysql-primary
docker compose logs mysql-replica
```

**Reset everything:**
```bash
docker compose down -v
docker compose up -d
```
Then repeat setup steps.
