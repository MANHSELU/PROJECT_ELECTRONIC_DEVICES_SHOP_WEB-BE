import { AsyncLocalStorage } from 'node:async_hooks'
import mysql from 'mysql2/promise'
import type { PoolConnection, ResultSetHeader } from 'mysql2/promise'
import { config } from './config.ts'

export type Row = Record<string, any>

export const pool = mysql.createPool({
  host: config.db.host,
  port: config.db.port,
  database: config.db.name,
  user: config.db.user,
  password: config.db.password,
  charset: 'utf8mb4',
  connectionLimit: 10,
  decimalNumbers: true,
  dateStrings: true,
  typeCast(field: any, next: () => unknown) {
    if (field.type === 'BIT' && field.length === 1) {
      const bytes = field.buffer()
      if (bytes === null) {
        return null
      }
      return bytes[0] === 1
    }
    if (field.type === 'TINY' && field.length === 1) {
      const text = field.string()
      if (text === null) {
        return null
      }
      return text === '1'
    }
    if (field.type === 'DATETIME' || field.type === 'TIMESTAMP') {
      const text = field.string()
      if (text === null) {
        return null
      }
      return text.replace(' ', 'T').replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')
    }
    return next()
  },
})

const currentConnection = new AsyncLocalStorage<PoolConnection>()

async function run(sql: string, params: any[]): Promise<any> {
  const connection = currentConnection.getStore()
  if (connection !== undefined) {
    const [result] = await connection.query(sql, params)
    return result
  }
  const [result] = await pool.query(sql, params)
  return result
}

export async function findAll(sql: string, params: any[] = []): Promise<Row[]> {
  return await run(sql, params)
}

export async function findOne(sql: string, params: any[] = []): Promise<Row | null> {
  const rows = await findAll(sql, params)
  if (rows.length === 0) {
    return null
  }
  return rows[0]
}

export async function execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
  return await run(sql, params)
}

export async function insert(table: string, data: Row): Promise<number> {
  const result = await execute('INSERT INTO ?? SET ?', [table, data])
  return result.insertId
}

export async function lockRow(table: string, idColumn: string, id: number | string | null): Promise<void> {
  await findOne('SELECT ?? FROM ?? WHERE ?? = ? FOR UPDATE', [idColumn, table, idColumn, id])
}

export async function transaction<T>(work: () => Promise<T>): Promise<T> {
  if (currentConnection.getStore() !== undefined) {
    return await work()
  }
  const connection = await pool.getConnection()
  try {
    await connection.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED')
    await connection.beginTransaction()
    const result = await currentConnection.run(connection, work)
    await connection.commit()
    return result
  } catch (error) {
    await connection.rollback()
    throw error
  } finally {
    connection.release()
  }
}
