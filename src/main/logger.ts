import { createLogger, format, transports } from 'winston'
import { app } from 'electron'
import path from 'path'

const logPath = path.join(app.getPath('userData'), 'logs', 'app.log')

const logger = createLogger({
  level: 'info',
  format: format.combine(format.timestamp(), format.errors({ stack: true }), format.json()),
  transports: [
    new transports.File({ filename: logPath, maxsize: 5 * 1024 * 1024, maxFiles: 3 }),
    new transports.Console({ format: format.combine(format.colorize(), format.simple()) })
  ]
})

export default logger
