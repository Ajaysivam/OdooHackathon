const { Client } = require('pg');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
  // Connect to the default 'postgres' database to create new one
  const rootClient = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'postgres',
    password: process.env.DB_PASSWORD || 'postgres', // fallback to default password
    port: 5432,
  });

  try {
    await rootClient.connect();
    console.log("Connected to PostgreSQL root.");

    // Check if database exists
    const res = await rootClient.query(`SELECT datname FROM pg_catalog.pg_database WHERE datname = 'plm_odoo'`);
    if (res.rowCount === 0) {
      console.log("Creating database 'plm_odoo'...");
      await rootClient.query('CREATE DATABASE plm_odoo');
      console.log("Database 'plm_odoo' created.");
    } else {
      console.log("Database 'plm_odoo' already exists.");
    }
  } catch (error) {
    if (error.message.includes("password authentication failed")) {
      console.error("\n❌ PASSWORD REQUIRED: We need your PostgreSQL password.");
      console.error("Please run this script again with your password:");
      console.error("    $env:DB_PASSWORD=\"YOUR_actual_postgres_password\"; node setup-db.js\n");
      process.exit(1);
    }
    console.error("Error creating database:", error);
    process.exit(1);
  } finally {
    await rootClient.end();
  }

  // Connect to the newly created plm_odoo database
  const plmClient = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'plm_odoo',
    password: process.env.DB_PASSWORD || 'postgres',
    port: 5432,
  });

  try {
    await plmClient.connect();
    console.log("Connected to 'plm_odoo' database.");

    // Load schema and seed
    const schemaSql = fs.readFileSync(path.join(__dirname, 'server', 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(__dirname, 'server', 'seed.sql'), 'utf8');

    // Remove psql specific commands and database creation since we are already connected to plm_odoo
    const cleanSchemaSql = schemaSql
      .replace(/\\c plm_odoo/g, '')
      .replace(/DROP DATABASE IF EXISTS plm_odoo;/g, '')
      .replace(/CREATE DATABASE plm_odoo;/g, '');

    console.log("Running schema.sql...");
    await plmClient.query(cleanSchemaSql);
    
    console.log("Running seed.sql...");
    // Only run seed if users table is empty
    const usersRes = await plmClient.query('SELECT COUNT(*) FROM users');
    if (parseInt(usersRes.rows[0].count) === 0) {
      await plmClient.query(seedSql);
      console.log("Seed data inserted successfully.");
    } else {
      console.log("Data already exists in tables, skipping seed.");
    }

    console.log("✅ Database setup complete!");
  } catch (error) {
    console.error("Error setting up schema or seed data:", error);
  } finally {
    await plmClient.end();
  }
}

setupDatabase();
