import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { sql } from 'drizzle-orm';
import 'dotenv/config';

async function migrate() {
  console.log('DATABASE_URL exists:', !!process.env.DATABASE_URL);
  
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const db = drizzle(pool);
  
  try {
    // カラム追加
    await db.execute(sql`
      ALTER TABLE actions 
      ADD COLUMN IF NOT EXISTS approval_requested_to_id INTEGER
    `);
    console.log('✅ approval_requested_to_id カラムを追加しました');
    
    // 確認
    const result = await db.execute(sql`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'actions' AND column_name = 'approval_requested_to_id'
    `);
    console.log('カラム確認:', result.rows);
  } catch (error) {
    console.error('エラー:', error);
  } finally {
    await pool.end();
  }
}

migrate();
