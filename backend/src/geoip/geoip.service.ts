import { Injectable, Logger } from '@nestjs/common';

export interface GeoLocation {
  ip: string;
  country: string | null;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
}

const PRIVATE_RANGES = [
  /^10\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^192\.168\./,
  /^127\./,
  /^::1$/,
  /^fc00:/i,
  /^fe80:/i,
];

@Injectable()
export class GeoIpService {
  private readonly logger = new Logger(GeoIpService.name);

  isPrivateIp(ip: string): boolean {
    return PRIVATE_RANGES.some((r) => r.test(ip));
  }

  async lookup(ip: string): Promise<GeoLocation> {
    if (this.isPrivateIp(ip)) {
      return { ip, country: 'Private', city: null, latitude: null, longitude: null };
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);

      const res = await fetch(
        `http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,country,city,lat,lon`,
        { signal: controller.signal },
      );
      clearTimeout(timeout);

      if (!res.ok) {
        this.logger.warn(`GeoIP lookup failed for ${ip}: HTTP ${res.status}`);
        return { ip, country: null, city: null, latitude: null, longitude: null };
      }

      const data = await res.json();
      if (data.status !== 'success') {
        return { ip, country: null, city: null, latitude: null, longitude: null };
      }

      return {
        ip,
        country: data.country ?? null,
        city: data.city ?? null,
        latitude: data.lat ?? null,
        longitude: data.lon ?? null,
      };
    } catch (err) {
      this.logger.warn(`GeoIP lookup error for ${ip}: ${(err as Error).message}`);
      return { ip, country: null, city: null, latitude: null, longitude: null };
    }
  }

  async lookupBatch(ips: string[]): Promise<Map<string, GeoLocation>> {
    const unique = [...new Set(ips)];
    const results = new Map<string, GeoLocation>();

    const lookups = unique.map(async (ip) => {
      const geo = await this.lookup(ip);
      results.set(ip, geo);
    });

    await Promise.allSettled(lookups);
    return results;
  }
}
