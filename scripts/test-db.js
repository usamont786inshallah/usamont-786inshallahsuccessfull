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

try {
  console.log('Connecting to Supabase PostgreSQL database...');
  await client.connect();
  console.log('SUCCESS! Connected to Supabase PostgreSQL database.');
  const res = await client.query('SELECT NOW() as now, current_database() as db;');
  console.log('Query result:', res.rows[0]);
  await client.end();
} catch (err) {
  console.error('Connection failed:', err);
  process.exit(1);
}
