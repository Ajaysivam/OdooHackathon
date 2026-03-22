const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '1234',
  database: 'plm_odoo',
});

async function inspectTable() {
  try {
    console.log("Inspecting audit_logs table...");
    const res = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'audit_logs'
    `);
    console.log("Columns:");
    res.rows.forEach(col => console.log(`- ${col.column_name} (${col.data_type})`));

    const total = await pool.query("SELECT COUNT(*) FROM audit_logs");
    console.log(`\nTotal rows: ${total.rows[0].count}`);

    const sample = await pool.query("SELECT * FROM audit_logs LIMIT 5");
    console.log("\nSample rows (first 5):");
    sample.rows.forEach(row => {
      console.log(`Action: ${row.action}, Details: ${row.details}`);
    });

  } catch (err) {
    console.error("Error inspecting table:", err.message);
  } finally {
    await pool.end();
  }
}

inspectTable();
