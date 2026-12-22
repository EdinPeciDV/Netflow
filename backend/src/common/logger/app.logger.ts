import { ConsoleLogger, LogLevel } from '@nestjs/common';

export class AppLogger extends ConsoleLogger {
  protected formatMessage(
    logLevel: LogLevel,
    message: unknown,
    pidMessage: string,
    formattedLogLevel: string,
    contextMessage: string,
    timestampDiff: string,
  ): string {
    const entry = {
      timestamp: new Date().toISOString(),
      level: logLevel,
      context: contextMessage.replace(/[\[\]]/g, '').trim() || undefined,
      message: typeof message === 'string' ? message : JSON.stringify(message),
      pid: process.pid,
    };
    return JSON.stringify(entry) + '\n';
  }
}
