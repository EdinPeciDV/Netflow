export function validateEnv(config: Record<string, unknown>): Record<string, unknown> {
  const errors: string[] = [];

  const requiredStrings: [string, string][] = [
    ['DB_HOST', 'Database host'],
    ['DB_NAME', 'Database name'],
    ['DB_USER', 'Database user'],
  ];

  for (const [key, label] of requiredStrings) {
    if (!config[key] || (config[key] as string).trim() === '') {
      errors.push(`${key} (${label}) is required`);
    }
  }

  const jwtSecret = config.JWT_SECRET as string | undefined;
  if (
    config.NODE_ENV === 'production' &&
    (!jwtSecret || jwtSecret === 'change-me-in-production')
  ) {
    errors.push('JWT_SECRET must be set to a secure value in production');
  }

  const portKeys = ['PORT', 'DB_PORT', 'REDIS_PORT'];
  for (const key of portKeys) {
    if (config[key] !== undefined) {
      const port = parseInt(config[key] as string, 10);
      if (isNaN(port) || port < 1 || port > 65535) {
        errors.push(`${key} must be a valid port number (1-65535)`);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `Environment validation failed:\n  - ${errors.join('\n  - ')}`,
    );
  }

  return config;
}
