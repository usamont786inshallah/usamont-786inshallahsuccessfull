const pg = require('pg');

async function fixPermissions() {
  const client = new pg.Client({
    connectionString: 'postgresql://postgres:3DA3Gt-Pq%26n4%40%40z@db.vijcrwcywccvaeeiimgs.supabase.co:5432/postgres'
  });

  await client.connect();
  console.log('Connected to PostgreSQL successfully.');

  await client.query('GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;');
  await client.query('GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated, service_role;');
  await client.query('GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;');
  await client.query('GRANT ALL ON ALL ROUTINES IN SCHEMA public TO anon, authenticated, service_role;');
  await client.query('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;');
  await client.query('ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;');

  const tables = [
    'client_leads',
    'staffing_requests',
    'staffing_request_positions',
    'contact_submissions',
    'consent_records',
    'applications',
    'candidates',
    'activities',
    'candidate_documents',
    'candidate_credentials',
    'jobs',
    'organizations',
    'profiles',
    'email_logs'
  ];

  for (const t of tables) {
    try {
      await client.query(`ALTER TABLE public.${t} DISABLE ROW LEVEL SECURITY;`);
      console.log(`RLS disabled for ${t}`);
    } catch (e) {
      console.warn(`Error on table ${t}:`, e.message);
    }
  }

  console.log('All permissions granted and RLS disabled on public tables!');
  await client.end();
}

fixPermissions().catch(console.error);
