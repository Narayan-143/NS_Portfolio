const CLEANUP_EVERY = 256;

/**
 * Timer-free fixed-window store for a single Workers isolate.
 *
 * Each limiter must receive its own instance. Counters are not shared between
 * isolates, so this store does not provide globally coordinated enforcement.
 * Expired entries are removed when accessed and during a full sweep every 256
 * increments. As with any in-memory store, active distinct keys in a window
 * consume memory until they expire; idle isolates rely on runtime eviction.
 */
export class IsolateRateLimitStore {
  #clients = new Map();
  #increments = 0;
  #windowMs;
  #now;

  constructor({ now = () => Date.now() } = {}) {
    this.#now = now;
    this.localKeys = true;
  }

  init(options) {
    this.#windowMs = options.windowMs;
  }

  async increment(key) {
    const now = this.#now();
    this.#increments += 1;
    if (this.#increments % CLEANUP_EVERY === 0) this.#removeExpired(now);

    let client = this.#clients.get(key);
    if (!client || client.resetTime.getTime() <= now) {
      client = { totalHits: 0, resetTime: new Date(now + this.#windowMs) };
      this.#clients.set(key, client);
    }
    client.totalHits += 1;
    return client;
  }

  async decrement(key) {
    const client = this.#clients.get(key);
    if (client && client.resetTime.getTime() > this.#now() && client.totalHits > 0) {
      client.totalHits -= 1;
    }
  }

  async resetKey(key) {
    this.#clients.delete(key);
  }

  async resetAll() {
    this.#clients.clear();
  }

  async get(key) {
    const client = this.#clients.get(key);
    if (!client || client.resetTime.getTime() <= this.#now()) {
      this.#clients.delete(key);
      return undefined;
    }
    return client;
  }

  get size() {
    return this.#clients.size;
  }

  #removeExpired(now) {
    for (const [key, client] of this.#clients) {
      if (client.resetTime.getTime() <= now) this.#clients.delete(key);
    }
  }
}
