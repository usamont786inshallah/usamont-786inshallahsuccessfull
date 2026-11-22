const pg = require('pg');

async function fixConstraints() {
  const client = new pg.Client({
    connectionString: 'postgresql://postgres:3DA3Gt-Pq%26n4%40%40z@db.vijcrwcywccvaeeiimgs.supabase.co:5432/postgres'
  });

  await client.connect();
  console.log('Connected to PostgreSQL.');

  // Set default category for candidates if null
  try {
    await client.query("ALTER TABLE public.candidates ALTER COLUMN category SET DEFAULT 'special_education';");
    await client.query("ALTER TABLE public.candidates ALTER COLUMN category DROP NOT NULL;");
    console.log('candidates.category constraint relaxed.');
  } catch (e) {
    console.warn('candidates constraint warning:', e.message);
  }

  // Set default category for staffing_request_positions if needed
  try {
    await client.query("ALTER TABLE public.staffing_request_positions ALTER COLUMN category DROP NOT NULL;");
    console.log('staffing_request_positions.category constraint relaxed.');
  } catch (e) {
    console.warn('staffing_request_positions constraint warning:', e.message);
  }

  await client.end();
}

fixConstraints().catch(console.error);
