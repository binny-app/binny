/**
 * Address search and zone lookup against the City of Cranbrook's public map server.
 * Layer 0 = civic address points, layer 2 = collection zone polygons.
 * (Layer 1 holds per-cart data and is never used.)
 */
const BASE = 'https://maps.cranbrook.ca/server/rest/services';
const GARBAGE = `${BASE}/Garbage_Collection_Zones_and_Schedules_MIL1/MapServer`;
const RECYCLING = `${BASE}/Recycle_Collection_Zones_and_Schedule_MIL1/MapServer`;

export interface AddressHit {
  /** Street line, e.g. "518 7th Street South". */
  label: string;
  /** Locality line, e.g. "Cranbrook, BC, Canada". */
  locality: string;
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

export const LOCALITY = 'Cranbrook, BC, Canada';

/** Full one-line address, e.g. "518 7th Street South, Cranbrook, BC". */
export function fullAddress(h: { label: string }) {
  return `${h.label}, Cranbrook, BC`;
}

/** Up to 8 Cranbrook addresses matching what the user typed (one row per address). */
export async function searchAddresses(text: string): Promise<AddressHit[]> {
  const q = text.trim().toUpperCase().replace(/'/g, "''").replace(/\s+/g, ' ');
  if (q.length < 2) return [];
  const features = await query(`${GARBAGE}/0`, {
    where: `UPPER(CivicAdd) LIKE '%${q}%'`,
    outFields: 'CivicAdd,Unit',
    orderByFields: 'Add_Number',
    returnGeometry: 'true',
    outSR: '4326',
    resultRecordCount: '40',
  });
  // Some lots have more than one address point (e.g. two buildings): show each address once.
  const seen = new Set<string>();
  const hits: AddressHit[] = [];
  for (const f of features) {
    if (!f.geometry) continue;
    const unit = f.attributes.Unit?.trim();
    const civic = f.attributes.CivicAdd.trim();
    const label = unit && !civic.includes(unit) ? `${unit}-${civic}` : civic;
    if (seen.has(label.toUpperCase())) continue;
    seen.add(label.toUpperCase());
    hits.push({ label, locality: LOCALITY, x: f.geometry.x, y: f.geometry.y });
    if (hits.length === 8) break;
  }
  return hits;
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
