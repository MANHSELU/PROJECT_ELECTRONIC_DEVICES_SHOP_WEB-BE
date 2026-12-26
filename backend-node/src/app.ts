import cookieParser from 'cookie-parser'
import cors from 'cors'
import express from 'express'
import { config } from './config.ts'
import { authenticate } from './middleware/auth.ts'
import { handleError, handleNotFound } from './middleware/errorHandler.ts'
import { routers } from './routes/index.ts'

export const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: config.frontendUrl, credentials: true }))
app.use(cookieParser())
app.use(express.json({ limit: '2mb' }))
app.use(authenticate)
for (const router of routers) {
  app.use(router)
}
app.use(handleNotFound)
app.use(handleError)
