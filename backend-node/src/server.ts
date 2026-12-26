import { app } from './app.ts'
import { config } from './config.ts'

app.listen(config.port, () => {
  console.log('Backend đang chạy tại http://localhost:' + config.port)
})
