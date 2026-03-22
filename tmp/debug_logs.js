const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5432,
  user: 'postgres',
  password: '1234',
  database: 'plm_odoo',
});

async function checkLogs() {
  try {
    console.log("Checking audit_logs...");
    const logs = await pool.query("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 10");
    console.log("Last 10 logs:");
    logs.rows.forEach(log => {
      console.log(`[${log.created_at}] ${log.action}: ${log.details}`);
      // console.log(`Data: ${log.data}`);
    });

    const bomId = 1; // From the screenshot /bom/1
    console.log(`\nChecking logs for BoM #${bomId}...`);
    
    // Get product name for BoM #1
    const bomRes = await pool.query("SELECT p.name FROM bom b JOIN products p ON b.product_id = p.id WHERE b.id = $1", [bomId]);
    const productName = bomRes.rows[0]?.name;
    console.log(`Product Name for BoM #1: ${productName}`);

    const filteredLogs = await pool.query(
      `SELECT * FROM audit_logs 
       WHERE (details LIKE $1 OR details LIKE $2 OR data->>'bomId' = $3)
       OR (details LIKE $4 AND action LIKE 'BoM%')`,
      [`%#${bomId}%`, `%BoM #${bomId}%`, String(bomId), productName ? `%${productName}%` : null]
    );

    console.log(`Found ${filteredLogs.rows.length} logs for BoM #${bomId}`);
    filteredLogs.rows.forEach(log => {
       console.log(`- ${log.action}: ${log.details}`);
    });

  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

checkLogs();
