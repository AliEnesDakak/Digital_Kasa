/**
 * Purge records older than 90 days.
 * @param {Array} records - Array of objects with a `createdAt` timestamp.
 * @returns {Array} Filtered array with only records from the last 90 days.
 */
const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

export function purgeOldRecords(records) {
  const cutoff = Date.now() - NINETY_DAYS_MS;
  return records.filter(record => new Date(record.createdAt).getTime() > cutoff);
}
