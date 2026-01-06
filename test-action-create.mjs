// Test script to verify action creation logic
import { createConnection } from 'mysql2/promise';

async function testActionCreate() {
  const connection = await createConnection(process.env.DATABASE_URL);
  
  // Check the most recent action
  const [rows] = await connection.execute(
    'SELECT id, title, actionStatus, approvalStatus, createdAt FROM actions ORDER BY createdAt DESC LIMIT 5'
  );
  
  console.log('Recent actions:');
  console.table(rows);
  
  await connection.end();
}

testActionCreate().catch(console.error);
