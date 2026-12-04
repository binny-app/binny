/**
 * Address search and zone lookup against the City of Cranbrook's public map server.
 * Layer 0 = civic address points, layer 2 = collection zone polygons.
 * (Layer 1 holds per-cart data and is never used.)
 */
const BASE = 'https://maps.cranbrook.ca/server/rest/services';
const GARBAGE = `${BASE}/Garbage_Collection_Zones_and_Schedules_MIL1/MapServer`;
const RECYCLING = `${BASE}/Recycle_Collection_Zones_and_Schedule_MIL1/MapServer`;

export interface AddressHit {
  label: string;
  x: number;
  y: number;
}

export interface ZoneResult {
  /** Schedule ids, or null when the address is outside that collection area. */
  garbageId: string | null;
  recyclingId: string | null;
  garbageZone: string | null;
  recyclingZone: string | null;
}

async function query(url: string, params: Record<string, string>) {
  const body = new URLSearchParams({ f: 'json', ...params }).toString();
  const res = await fetch(`${url}/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message ?? 'Map server error');
  return json.features as { attributes: Record<string, string>; geometry?: { x: number; y: number } }[];
}

/** Up to 8 Cranbrook addresses matching what the user typed. */
export async function searchAddresses(text: string): Promise<AddressHit[]> {
  const q = text.trim().toUpperCase().replace(/'/g, "''").replace(/\s+/g, ' ');
  if (q.length < 2) return [];
  const features = await query(`${GARBAGE}/0`, {
    where: `UPPER(CivicAdd) LIKE '%${q}%'`,
    outFields: 'CivicAdd',
    orderByFields: 'Add_Number',
    returnGeometry: 'true',
    outSR: '4326',
    resultRecordCount: '8',
  });
  return features
    .filter((f) => f.geometry)
    .map((f) => ({ label: f.attributes.CivicAdd, x: f.geometry!.x, y: f.geometry!.y }));
}

/** Which garbage and recycling zones an address point falls in. */
export async function lookupZones(hit: AddressHit): Promise<ZoneResult> {
  const point = {
    geometry: `${hit.x},${hit.y}`,
    geometryType: 'esriGeometryPoint',
    inSR: '4326',
    spatialRel: 'esriSpatialRelIntersects',
    returnGeometry: 'false',
  };
  const [g, r] = await Promise.all([
    query(`${GARBAGE}/2`, { ...point, outFields: 'Zone_No' }),
    query(`${RECYCLING}/2`, { ...point, outFields: 'LABEL' }),
  ]);
  const zoneNo = g[0]?.attributes.Zone_No?.match(/\d+/)?.[0] ?? null; // "ZONE 2" -> "2"
  const label = r[0]?.attributes.LABEL ?? null; // "2-A"
  return {
    garbageId: zoneNo ? `cranbrook-garbage-${zoneNo}` : null,
    recyclingId: label ? `cranbrook-recycling-${label.toLowerCase()}` : null,
    garbageZone: zoneNo ? `Zone ${zoneNo}` : null,
    recyclingZone: label,
  };
}
