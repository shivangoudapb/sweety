export function createNoopReportCacheBackend() {
  return {
    async getOrSet(_userId, _reportType, _selectedDate, factory) {
      const value = await factory();
      return { value, cacheStatus: 'SKIP' };
    },
    async invalidateUser() {},
  };
}
