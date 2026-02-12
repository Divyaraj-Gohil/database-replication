// bulk insert 10000 records into the database using the order model
const Order = require('./order.model');

async function bulkInsert() {
    for (let i = 0; i < 10000; i++) {
        await Order.create({
            item: `Order-${i}`
        });
        console.log(`Inserted record ${i}`);
    }
}

bulkInsert().then(() => {
    console.log('Bulk insert completed');
}).catch((error) => {
    console.error('Error:', error);
});