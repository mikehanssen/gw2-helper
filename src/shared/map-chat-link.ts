/** Chat link type for points of interest and waypoints. */
const MAP_LINK_TYPE = 0x04

/** In-game chat link (`[&BA…]`) for a point of interest or waypoint. */
export function encodeMapChatLink(poiId: number): string {
  const bytes = [MAP_LINK_TYPE, poiId & 0xff, (poiId >> 8) & 0xff, (poiId >> 16) & 0xff, (poiId >>> 24) & 0xff]
  return `[&${btoa(String.fromCharCode(...bytes))}]`
}
