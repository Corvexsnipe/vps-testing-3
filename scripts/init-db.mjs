import mysql from 'mysql2/promise'
import { readFile } from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

async function main() {
  if (!process.env.MYSQL_URL) {
    throw new Error('MYSQL_URL is not set')
  }

  const url = new URL(process.env.MYSQL_URL)
  const connection = await mysql.createConnection({
    host: url.hostname,
    port: Number(url.port || 3306),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: url.pathname.replace(/^\//, ''),
  })

  const schema = await readFile(path.join(__dirname, '../db/schema.sql'), 'utf8')
  const statements = schema
    .split(';')
    .map((statement) =>
      statement
        .split('\n')
        .filter((line) => !line.trim().startsWith('--'))
        .join('\n')
        .trim()
    )
    .filter(Boolean)

  for (const statement of statements) {
    await connection.query(statement)
  }

  await connection.end()
  console.log('MySQL schema initialized')
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
