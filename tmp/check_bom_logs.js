const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '1234',
  database: 'plm_odoo',
});

async function checkBoMLogs() {
  try {
    console.log("Checking for BoM-related logs...");
    const res = await pool.query(`
      SELECT action, details, data 
      FROM audit_logs 
      WHERE action ILIKE '%BoM%' OR details ILIKE '%BoM%'
      ORDER BY created_at DESC LIMIT 20
    `);
    
    console.log(`Found ${res.rows.length} BoM logs:`);
    res.rows.forEach(log => {
      console.log(`- Action: [${log.action}], Details: [${log.details}]`);
      if (log.data) console.log(`  Data: ${JSON.stringify(log.data)}`);
    });

  } catch (err) {
    console.error(err.message);
  } finally {
    await pool.end();
  }
}

checkBoMLogs();
