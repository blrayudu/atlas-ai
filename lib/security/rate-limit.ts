type Bucket = {
  timestamps: number[];
  lastSeen: number;
};

export type RateLimitConfig = {
  windowMs: number;
  maxRequests: number;
  maxBuckets?: number;
};

const buckets = new Map<string, Bucket>();
const DEFAULT_MAX_BUCKETS = 10_000;

function prune(now: number, windowMs: number, maxBuckets: number) {
  for (const [key, bucket] of buckets) {
    if (now - bucket.lastSeen >= windowMs) buckets.delete(key);
  }

  if (buckets.size <= maxBuckets) return;

  const oldest = [...buckets.entries()]
    .sort(([, a], [, b]) => a.lastSeen - b.lastSeen)
    .slice(0, buckets.size - maxBuckets);
  for (const [key] of oldest) buckets.delete(key);
}

export function checkRateLimit(key: string, config: RateLimitConfig) {
  const now = Date.now();
  const maxBuckets = config.maxBuckets ?? DEFAULT_MAX_BUCKETS;
  prune(now, config.windowMs, maxBuckets);

  const bucket = buckets.get(key) ?? { timestamps: [], lastSeen: now };
  bucket.timestamps = bucket.timestamps.filter((timestamp) => now - timestamp < config.windowMs);
  bucket.lastSeen = now;

  if (bucket.timestamps.length >= config.maxRequests) {
    buckets.set(key, bucket);
    const retryAfter = Math.max(1, Math.ceil((config.windowMs - (now - bucket.timestamps[0])) / 1000));
    return { allowed: false, retryAfter };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);
  return { allowed: true, retryAfter: 0 };
}

export function getClientKey(request: Request, prefix: string) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = request.headers.get("x-real-ip")?.trim();
  return `${prefix}:${forwarded || realIp || "unknown"}`;
}

export function rateLimitResponse(retryAfter: number) {
  return new Response(JSON.stringify({ error: "Too many requests. Please try again shortly." }), {
    status: 429,
    headers: {
      "content-type": "application/json",
      "retry-after": String(retryAfter),
      "cache-control": "no-store",
    },
  });
}
