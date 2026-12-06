export const logger = {
  info(message: string, meta?: Record<string, unknown>): void {
    const entry = {
      level: 'info',
      time: new Date().toISOString(),
      message,
      ...(meta || {})
    };
    console.log(JSON.stringify(entry));
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    const entry = {
      level: 'warn',
      time: new Date().toISOString(),
      message,
      ...(meta || {})
    };
    console.warn(JSON.stringify(entry));
  },
  error(message: string, meta?: Record<string, unknown>): void {
    const entry = {
      level: 'error',
      time: new Date().toISOString(),
      message,
      ...(meta || {})
    };
    console.error(JSON.stringify(entry));
  }
};
