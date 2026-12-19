/** The GW2 API itself caches account endpoints for about five minutes, so refetching sooner gains nothing. */
export const ACCOUNT_DATA_TTL_MS = 5 * 60 * 1000
/** Trading Post prices move slowly enough for a ~15 minute cache. */
export const TRADING_POST_TTL_MS = 15 * 60 * 1000
/** Public definitions only change with game updates. */
export const GAME_DEFINITIONS_TTL_MS = 24 * 60 * 60 * 1000
