import { Pool } from 'pg'

// Create a new pool instance with the connection string from the environment variable
export const pool = new Pool({ connectionString: process.env.DATABASE_URL })

export async function checkDbConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1')
    return true
  } catch (error) {
    return false
  }
}
