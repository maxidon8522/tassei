import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config();

const sql = neon(process.env.DATABASE_URL);

async function updateUserPosition() {
  // 柴崎優さんの現在の情報を確認
  console.log('現在の情報:');
  const current = await sql`
    SELECT id, name, "displayName", position, role 
    FROM users 
    WHERE name LIKE '%柴崎%' OR "displayName" LIKE '%柴崎%'
  `;
  console.log(current);

  if (current.length === 0) {
    console.log('該当ユーザーが見つかりません');
    return;
  }

  const userId = current[0].id;
  
  // position を manager に変更
  console.log('\npositionをmanagerに変更します...');
  await sql`
    UPDATE users 
    SET position = 'manager'
    WHERE id = ${userId}
  `;

  // 変更後の情報を確認
  console.log('\n変更後:');
  const updated = await sql`
    SELECT id, name, "displayName", position, role 
    FROM users 
    WHERE id = ${userId}
  `;
  console.log(updated);
}

updateUserPosition().catch(console.error);
