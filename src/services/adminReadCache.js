export class AdminReadCache {
  constructor({ ttlMs = 12000, now = () => Date.now() } = {}) {
    this.ttlMs = ttlMs;
    this.now = now;
    this.entries = new Map();
  }

  clear() { this.entries.clear(); }

  async get(key, loader, { force = false } = {}) {
    const current = this.entries.get(key);
    if (!force && current?.value !== undefined && current.expiresAt > this.now()) return current.value;
    if (!force && current?.pending) return current.pending;
    const pending = Promise.resolve().then(loader).then((value) => {
      this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });
      return value;
    }).catch((error) => { this.entries.delete(key); throw error; });
    this.entries.set(key, { pending });
    return pending;
  }
}

export const adminReadCache = new AdminReadCache();
