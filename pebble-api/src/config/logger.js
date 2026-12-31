import winston from "winston";

const { combine, timestamp, printf } = winston.format;

const logger = winston.createLogger({
  level: "info",
  format: combine(
    timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
    printf(({ level, message, timestamp: time }) => `[${time}] ${level}: ${message}`)
  ),
  transports: [new winston.transports.Console()],
});

// Lets morgan (the request logger) write through winston
export const logStream = { write: (message) => logger.info(message.trim()) };

export default logger;
