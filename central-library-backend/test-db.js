
import 'dotenv/config';
import pg from 'pg';

const client = new pg.Client({
  connectionString: process.env.DIRECT_URL,
  ssl: {
    rejectUnauthorized: false
  },
  connectionTimeoutMillis: 10000
});

try {
  await client.connect();
  console.log('SUCCESS: Connected to Supabase PostgreSQL!');

  const result = await client.query('SELECT NOW()');
  console.log('Database time:', result.rows[0].now);

  await client.end();
} catch (error) {
  console.error('DATABASE CONNECTION FAILED');
  console.error('Error code:', error.code);
  console.error('Error message:', error.message);
  process.exitCode = 1;
}
