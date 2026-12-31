// The 2027 greeting: shown once per browser, from New Year's Eve to 15 January.
export const NEW_YEAR_KEY = 'bpp-new-year-2027';

export function isNewYearGreetingDue(now = new Date()) {
  // Local time; months count from zero.
  if (now < new Date(2026, 11, 31) || now >= new Date(2027, 0, 16)) {
    return false;
  }
  try {
    return !localStorage.getItem(NEW_YEAR_KEY);
  } catch {
    return true;
  }
}
