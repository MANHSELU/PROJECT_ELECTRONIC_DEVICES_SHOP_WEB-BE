import { readFileSync } from 'node:fs'
import mysql from 'mysql2/promise'
import { config } from '../src/config.ts'

const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8')
const connection = await mysql.createConnection({
  host: config.db.host,
  port: config.db.port,
  user: config.db.user,
  password: config.db.password,
  multipleStatements: true,
})
try {
  await connection.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [config.db.name])
  await connection.query('USE ??', [config.db.name])
  await connection.query('SET FOREIGN_KEY_CHECKS = 0')
  await connection.query(schema)
  await connection.query('SET FOREIGN_KEY_CHECKS = 1')
  console.log('Đã tạo xong database ' + config.db.name)
} finally {
  await connection.end()
}
