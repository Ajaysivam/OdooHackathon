import { query } from '@/lib/db';

async function dropConstraint() {
  try {
    console.log('Dropping users_role_check constraint...');
    await query('ALTER TABLE users DROP CONSTRAINT users_role_check;');
    console.log('Constraint dropped successfully.');
  } catch (error) {
    console.error('Error dropping constraint:', error);
  } finally {
    process.exit(0);
  }
}

dropConstraint();
