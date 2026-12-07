/** In-memory report cache (tests and local demos). */
export function createMemoryReportCacheBackend() {
  const entries = new Map();
  const versions = new Map();

  function versionKey(userId) {
    return String(userId);
  }

  function entryKey(userId, reportType, selectedDate, version) {
    return `${userId}:v${version}:${reportType}:${selectedDate}`;
  }

  return {
    async getOrSet(userId, reportType, selectedDate, factory) {
      const version = versions.get(versionKey(userId)) ?? 0;
      const key = entryKey(userId, reportType, selectedDate, version);
      if (entries.has(key)) {
        return { value: JSON.parse(entries.get(key)), cacheStatus: 'HIT' };
      }
      const value = await factory();
      entries.set(key, JSON.stringify(value));
      return { value, cacheStatus: 'MISS' };
    },
    async invalidateUser(userId) {
      const k = versionKey(userId);
      versions.set(k, (versions.get(k) ?? 0) + 1);
    },
  };
}
