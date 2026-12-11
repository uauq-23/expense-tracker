import pg from 'pg';

// bigint (amounts, ids) comes back as a string by default; numbers are exact below 2^53, far above any amount here.
pg.types.setTypeParser(pg.types.builtins.INT8, Number);

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
