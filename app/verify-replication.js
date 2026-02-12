const mysql = require('mysql2/promise');

async function verifyReplication() {
  // Create connections to both databases
  const primaryConn = await mysql.createConnection({
    host: 'localhost',
    port: 3308,
    user: 'root',
    password: 'rootpassword',
    database: 'replication_demo'
  });

  const replicaConn = await mysql.createConnection({
    host: 'localhost',
    port: 3307,
    user: 'root',
    password: 'rootpassword',
    database: 'replication_demo'
  });

  const sequelize = require('./db');
  const Order = require('./order.model');

  try {
    console.log('=== Direct Database Verification ===\n');

    // Get current counts
    const [primaryCount] = await primaryConn.execute('SELECT COUNT(*) as count FROM orders');
    const [replicaCount] = await replicaConn.execute('SELECT COUNT(*) as count FROM orders');

    console.log(`📊 Current Record Count:`);
    console.log(`   PRIMARY (3308):  ${primaryCount[0].count} orders`);
    console.log(`   REPLICA (3307):  ${replicaCount[0].count} orders\n`);

    // Insert a new record via Sequelize (which should go to primary)
    console.log('🔄 Inserting a new test record via Sequelize...\n');
    
    const testOrder = await Order.create({
      item: `VERIFY-TEST-${Date.now()}`
    });
    
    console.log(`✅ Order created via Sequelize with ID: ${testOrder.id}\n`);

    // Immediately check both databases
    console.log('🔍 Checking both databases immediately after insert...\n');
    
    const [primaryAfter] = await primaryConn.execute('SELECT COUNT(*) as count FROM orders');
    const [replicaAfter] = await replicaConn.execute('SELECT COUNT(*) as count FROM orders');
    
    const [primaryLatest] = await primaryConn.execute('SELECT id, item, created_at FROM orders ORDER BY id DESC LIMIT 1');
    const [replicaLatest] = await replicaConn.execute('SELECT id, item, created_at FROM orders ORDER BY id DESC LIMIT 1');

    console.log(`📊 After Insert:`);
    console.log(`   PRIMARY (3308):  ${primaryAfter[0].count} orders`);
    console.log(`   REPLICA (3307):  ${replicaAfter[0].count} orders\n`);

    console.log(`📝 Latest Record on PRIMARY (3308):`);
    if (primaryLatest[0]) {
      console.log(`   ID: ${primaryLatest[0].id}, Item: ${primaryLatest[0].item}`);
      console.log(`   Created: ${primaryLatest[0].created_at}\n`);
    } else {
      console.log(`   No records found\n`);
    }

    console.log(`📝 Latest Record on REPLICA (3307):`);
    if (replicaLatest[0]) {
      console.log(`   ID: ${replicaLatest[0].id}, Item: ${replicaLatest[0].item}`);
      console.log(`   Created: ${replicaLatest[0].created_at}\n`);
    } else {
      console.log(`   No records found\n`);
    }

    // Verification
    console.log('🔬 VERIFICATION RESULTS:\n');
    
    if (primaryAfter[0].count > primaryCount[0].count) {
      console.log('✅ INSERT went to PRIMARY (3308) - Count increased!');
    } else {
      console.log('❌ INSERT did NOT go to PRIMARY (3308) - Count unchanged!');
    }

    if (replicaAfter[0].count === replicaCount[0].count) {
      console.log('✅ REPLICA (3307) count unchanged immediately (replication not yet propagated)');
    } else if (replicaAfter[0].count > replicaCount[0].count) {
      console.log('⚠️  REPLICA (3307) already has the new record (replication is very fast!)');
    }

    // Wait and check again
    console.log('\n⏳ Waiting 3 seconds for replication...\n');
    await new Promise(resolve => setTimeout(resolve, 3000));

    const [replicaFinal] = await replicaConn.execute('SELECT COUNT(*) as count FROM orders');
    const [replicaFinalLatest] = await replicaConn.execute('SELECT id, item, created_at FROM orders ORDER BY id DESC LIMIT 1');

    console.log(`📊 After Replication Wait:`);
    console.log(`   REPLICA (3307):  ${replicaFinal[0].count} orders\n`);

    if (replicaFinal[0].count === primaryAfter[0].count) {
      console.log('✅ REPLICATION WORKING! Both databases have the same count.');
      if (replicaFinalLatest[0] && primaryLatest[0]) {
        if (replicaFinalLatest[0].id === primaryLatest[0].id) {
          console.log(`✅ Latest record (ID: ${replicaFinalLatest[0].id}) replicated successfully!`);
        }
      }
    } else {
      console.log('❌ REPLICATION ISSUE! Counts do not match.');
      console.log(`   Primary: ${primaryAfter[0].count}, Replica: ${replicaFinal[0].count}`);
    }

    // Show all records from both
    console.log('\n📋 All Records Comparison:\n');
    
    const [primaryAll] = await primaryConn.execute('SELECT id, item FROM orders ORDER BY id');
    const [replicaAll] = await replicaConn.execute('SELECT id, item FROM orders ORDER BY id');

    console.log('PRIMARY (3308) Records:');
    primaryAll.forEach(order => {
      console.log(`   ID: ${order.id}, Item: ${order.item}`);
    });

    console.log('\nREPLICA (3307) Records:');
    replicaAll.forEach(order => {
      console.log(`   ID: ${order.id}, Item: ${order.item}`);
    });

    console.log('\n=== Verification Complete ===');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await primaryConn.end();
    await replicaConn.end();
    await sequelize.close();
  }
}

verifyReplication();
