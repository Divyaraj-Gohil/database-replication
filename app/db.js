const { Sequelize } = require('sequelize');

// Sequelize replication configuration
// Write operations go to primary, read operations go to replica
const sequelize = new Sequelize('replication_demo', 'root', 'rootpassword', {
  host: 'localhost',
  dialect: 'mysql',
  dialectModule: require('mysql2'),
  logging: (msg) => {
    // Sequelize's built-in logging shows the actual SQL being executed
    // We'll enhance it to show which connection is used
    console.log(`[SQL] ${msg}`);
  },
  replication: {
    read: [
      {
        host: 'localhost',
        port: 3307, // Replica port
        username: 'root',
        password: 'rootpassword',
      }
    ],
    write: {
      host: 'localhost',
      port: 3308, // Primary port
      username: 'root',
      password: 'rootpassword',
    }
  },
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
});

// Track operations to correlate with Sequelize logging
let lastOperation = null;

// Enhanced logging that parses SQL from Sequelize's output
const originalLogging = sequelize.options.logging;
sequelize.options.logging = (msg) => {
  // Parse the SQL from Sequelize's log message
  const sqlMatch = msg.match(/Executing \(default\): (.+)/);
  if (sqlMatch) {
    const sql = sqlMatch[1].toUpperCase().trim();
    let hostInfo = 'REPLICA (3307)';
    let operationType = 'READ';
    
    // Check if this is a write operation
    if (sql.startsWith('INSERT') || sql.startsWith('UPDATE') || sql.startsWith('DELETE') || 
        sql.startsWith('CREATE') || sql.startsWith('ALTER') || sql.startsWith('DROP') ||
        sql.startsWith('TRUNCATE')) {
      hostInfo = 'PRIMARY (3308) [WRITE operation]';
      operationType = 'WRITE';
    } else {
      hostInfo = 'REPLICA (3307) [READ operation]';
      operationType = 'READ';
    }
    
    console.log(`[DB] ${operationType} → ${hostInfo}`);
  }
  console.log(`[SQL] ${msg}`);
};

// Hook to detect useMaster flag
sequelize.addHook('beforeQuery', (options) => {
  if (options?.useMaster) {
    console.log(`[DB] READ (forced to master) → PRIMARY (3308) [useMaster: true]`);
  }
});

module.exports = sequelize;
