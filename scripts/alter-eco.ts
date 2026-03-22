import { query } from '../lib/db';

async function main() {
  try {
    console.log("Adding submission_comment...");
    await query('ALTER TABLE eco ADD COLUMN IF NOT EXISTS submission_comment TEXT');
    console.log("Adding rejection_comment...");
    await query('ALTER TABLE eco ADD COLUMN IF NOT EXISTS rejection_comment TEXT');
    console.log("Columns added successfully.");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    process.exit(0);
  }
}

main();
