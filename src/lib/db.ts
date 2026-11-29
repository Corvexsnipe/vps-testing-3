import mysql, { type ExecuteValues } from 'mysql2/promise'

let pool: mysql.Pool | null = null

function getPool() {
  if (!process.env.MYSQL_URL) {
    throw new Error('MYSQL_URL is not set')
  }

  if (!pool) {
    const url = new URL(process.env.MYSQL_URL)
    pool = mysql.createPool({
      host: url.hostname,
      port: Number(url.port || 3306),
      user: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.replace(/^\//, ''),
      waitForConnections: true,
      connectionLimit: 10,
      dateStrings: true,
      decimalNumbers: true,
    })
  }

  return pool
}

export async function query<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
  const [rows] = await getPool().query(sql, params)
  return rows as T[]
}

export async function queryOne<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params)
  return rows[0] ?? null
}

export async function execute(sql: string, params: ExecuteValues[] = []): Promise<{ affectedRows: number; insertId: number }> {
  const [result] = await getPool().execute(sql, params)
  return result as { affectedRows: number; insertId: number }
}

export function toMySQLDateTime(date = new Date()) {
  return date.toISOString().slice(0, 19).replace('T', ' ')
}
