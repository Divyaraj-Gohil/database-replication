const sequelize = require('./db');
const Order = require('./order.model');

async function main() {
  try {
    console.log('=== MySQL Replication Demo ===\n');

    // Test connection to primary
    console.log('1. Testing connection to PRIMARY (3308)...');
    await sequelize.authenticate();
    console.log('✓ Connected to database successfully\n');

    // Sync database (creates tables on primary)
    console.log('2. Syncing database schema (creates tables on PRIMARY)...');
    await sequelize.sync({ force: false, alter: true });
    console.log('✓ Database schema synced\n');

    // Insert a record (write operation - goes to primary)
    console.log('3. Inserting a new order (WRITE operation -> PRIMARY)...');
    const newOrder = await Order.create({
      item: `Order-${Date.now()}`
    });
    console.log(`✓ Order created with ID: ${newOrder.id}, Item: ${newOrder.item}`);
    console.log(`  [Expected: This should go to PRIMARY (3308)]\n`);

    // Wait a moment for replication to propagate
    console.log('4. Waiting 2 seconds for replication to propagate...');
    await new Promise(resolve => setTimeout(resolve, 2000));
    console.log('✓ Wait complete\n');

    // Read using normal findAll (should go to replica)
    console.log('5. Reading all orders (READ operation -> REPLICA)...');
    const orders = await Order.findAll();
    console.log(`✓ Found ${orders.length} order(s):`);
    orders.forEach(order => {
      console.log(`  - ID: ${order.id}, Item: ${order.item}, Created: ${order.created_at}`);
    });
    console.log(`  [Expected: This should go to REPLICA (3307)]\n`);

    // Read using useMaster: true (should go to primary)
    console.log('6. Reading orders with useMaster: true (READ operation -> PRIMARY)...');
    const ordersFromMaster = await Order.findAll({
      useMaster: true
    });
    console.log(`✓ Found ${ordersFromMaster.length} order(s) from master:`);
    ordersFromMaster.forEach(order => {
      console.log(`  - ID: ${order.id}, Item: ${order.item}, Created: ${order.created_at}`);
    });
    console.log(`  [Expected: This should go to PRIMARY (3308)]\n`);

    // Insert another order to demonstrate replication
    console.log('7. Inserting another order (WRITE operation -> PRIMARY)...');
    const anotherOrder = await Order.create({
      item: `Order-${Date.now()}-replicated`
    });
    console.log(`✓ Order created with ID: ${anotherOrder.id}, Item: ${anotherOrder.item}\n`);

    // Wait for replication
    console.log('8. Waiting 2 seconds for replication...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Verify replication by reading from replica
    console.log('9. Verifying replication - reading from REPLICA...');
    const allOrders = await Order.findAll();
    console.log(`✓ Total orders found on REPLICA: ${allOrders.length}`);
    allOrders.forEach(order => {
      console.log(`  - ID: ${order.id}, Item: ${order.item}`);
    });
    console.log(`  [Expected: Should see all orders including the new one]\n`);

    console.log('=== Demo Complete ===');
    console.log('\nSummary:');
    console.log('- WRITE operations (INSERT, UPDATE, DELETE) → PRIMARY (3308)');
    console.log('- READ operations (SELECT) → REPLICA (3307)');
    console.log('- READ with useMaster: true → PRIMARY (3308)');
    console.log('- Replication is working if you see all orders on the replica!');

  } catch (error) {
    console.error('Error:', error.message);
    console.error(error);
  } finally {
    await sequelize.close();
    console.log('\n✓ Database connection closed');
  }
}

// Run the demo
main();
