import { app } from './app.ts'
import { config } from './config.ts'
import { startJobs } from './jobs.ts'

app.listen(config.port, () => {
  console.log('Backend đang chạy tại http://localhost:' + config.port)
  startJobs()
})
