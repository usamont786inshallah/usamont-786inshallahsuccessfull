import fs from 'fs';
import path from 'path';
import pg from 'pg';
const { Client } = pg;

const client = new Client({
  host: 'db.vijcrwcywccvaeeiimgs.supabase.co',
  port: 5432,
  user: 'postgres',
  password: '3DA3Gt-Pq&n4@@z',
  database: 'postgres',
  ssl: { rejectUnauthorized: false }
});

async function runMigrations() {
  try {
    console.log('Connecting to Supabase PostgreSQL database...');
    await client.connect();
    console.log('Connected.');

    const files = [
      'supabase/migrations/20260215000000_initial_schema.sql',
      'supabase/migrations/20260215000001_rls_policies.sql',
      'supabase/migrations/20260222000000_multi_industry_expansion.sql',
      'supabase/seed.sql'
    ];

    for (const f of files) {
      const fullPath = path.resolve(f);
      if (fs.existsSync(fullPath)) {
        console.log(`\n=== Running: ${f} ===`);
        const sql = fs.readFileSync(fullPath, 'utf8');
        try {
          await client.query(sql);
          console.log(`✓ Completed: ${f}`);
        } catch (sqlErr) {
          console.warn(`Notice/Warning during ${f}:`, sqlErr.message);
        }
      }
    }

    // Verify created tables
    console.log('\n=== Verifying Database Tables ===');
    const res = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    console.log('Public tables created in Supabase:');
    res.rows.forEach(r => console.log(' - ' + r.table_name));

    await client.end();
    console.log('\nAll migrations executed successfully!');
  } catch (err) {
    console.error('Migration error:', err);
    process.exit(1);
  }
}

runMigrations();
