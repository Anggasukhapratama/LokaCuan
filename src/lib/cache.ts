import fs from "fs";
import path from "path";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MEMORY_CACHE = new Map<string, CacheEntry<unknown>>();
const CACHE_DIR = path.join(process.cwd(), "data", "cache");
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

function getCacheFilePath(key: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9_.-]/g, "_");
  return path.join(CACHE_DIR, `${safeKey}.json`);
}

export function getCached<T>(key: string): T | null {
  const now = Date.now();
  const mem = MEMORY_CACHE.get(key) as CacheEntry<T> | undefined;
  if (mem && mem.expiresAt > now) {
    return mem.value;
  }

  try {
    const filePath = getCacheFilePath(key);
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf-8");
      const parsed = JSON.parse(raw) as CacheEntry<T>;
      if (parsed.expiresAt > now) {
        MEMORY_CACHE.set(key, parsed);
        return parsed.value;
      }
    }
  } catch {
    // Ignore disk cache errors in read-only environments
  }

  return null;
}

export function setCached<T>(
  key: string,
  value: T,
  ttlMs: number = DEFAULT_TTL_MS
): void {
  const entry: CacheEntry<T> = {
    value,
    expiresAt: Date.now() + ttlMs,
  };
  MEMORY_CACHE.set(key, entry);

  try {
    if (!fs.existsSync(CACHE_DIR)) {
      fs.mkdirSync(CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(getCacheFilePath(key), JSON.stringify(entry), "utf-8");
  } catch {
    // Gracefully skip disk persistence on read-only serverless environments (e.g. Vercel)
  }
}
