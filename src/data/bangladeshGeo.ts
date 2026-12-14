import { DISTRICTS_DATA } from './districtsData';
import { DistrictData } from '../types/district';

export interface Vec2 {
  x: number;
  y: number;
}

export interface DistrictPolygon {
  district: DistrictData;
  centroid: Vec2;
  vertices: Vec2[];
}

// Geographic projection centered on Bangladesh
const LON0 = 90.35;
const LAT0 = 23.75;
const COS_LAT = Math.cos((LAT0 * Math.PI) / 180);
const MAP_SCALE = 2.05;

export function projectLonLat(lon: number, lat: number): Vec2 {
  return {
    x: (lon - LON0) * COS_LAT * MAP_SCALE,
    y: (lat - LAT0) * MAP_SCALE,
  };
}

// Detailed outer boundary of Bangladesh (in [lon, lat], clockwise)
const BANGLADESH_OUTER_LONLAT: [number, number][] = [
  [88.35, 26.63], // Tetulia NW tip
  [88.62, 26.54],
  [88.88, 26.39],
  [89.18, 26.32],
  [89.48, 26.26],
  [89.76, 26.15], // Kurigram north
  [89.91, 25.88],
  [89.86, 25.56],
  [89.83, 25.29],
  [90.02, 25.21], // Sherpur Garo foothills
  [90.42, 25.19],
  [90.82, 25.20],
  [91.22, 25.21], // Sunamganj north
  [91.68, 25.19],
  [92.04, 25.18], // Jaflong
  [92.39, 25.03], // Sylhet NE tip
  [92.48, 24.78], // Zakiganj
  [92.26, 24.58],
  [92.18, 24.36],
  [91.96, 24.18], // Maulvibazar south
  [91.64, 24.12],
  [91.38, 24.16], // Habiganj
  [91.24, 23.94], // Brahmanbaria
  [91.29, 23.62], // Cumilla east
  [91.34, 23.26],
  [91.50, 23.02], // Feni Belonia
  [91.68, 22.92],
  [91.85, 23.18], // Khagrachhari west
  [92.08, 23.48],
  [92.28, 23.64], // Sajek north tip
  [92.44, 23.22],
  [92.52, 22.74], // Rangamati Barkal
  [92.60, 22.24], // Bandarban east
  [92.64, 21.68], // Thanchi / Modok
  [92.36, 21.24], // Naikhongchhari
  [92.33, 20.86], // Teknaf southern tip
  [92.17, 20.96],
  [92.05, 21.34], // Inani
  [91.95, 21.52], // Cox's Bazar
  [91.86, 21.84], // Maheshkhali
  [91.78, 22.24], // Patenga
  [91.64, 22.58], // Sitakunda
  [91.42, 22.82], // Feni estuary
  [91.18, 22.76],
  [91.02, 22.54], // Noakhali / Hatia
  [90.80, 22.36],
  [90.66, 22.02], // Bhola south
  [90.46, 21.96],
  [90.24, 21.84], // Kuakata
  [90.02, 21.92], // Barguna
  [89.76, 21.86], // Sundarbans east
  [89.44, 21.74], // Sundarbans central
  [89.10, 21.70], // Sundarbans west
  [88.94, 22.12], // Satkhira west
  [88.90, 22.64],
  [88.80, 23.06], // Benapole
  [88.58, 23.48], // Chuadanga
  [88.54, 23.86], // Meherpur
  [88.74, 24.16], // Rajshahi Charghat
  [88.36, 24.42],
  [88.04, 24.66], // Chapainawabganj western tip
  [88.34, 24.96],
  [88.74, 25.16], // Naogaon
  [88.92, 25.30], // Hili
  [88.64, 25.43],
  [88.36, 25.66], // Dinajpur Birol
  [88.14, 25.98], // Thakurgaon west
  [88.24, 26.36], // Panchagarh Atwari
];

// Major river paths in [lon, lat] for 3D river channels
export const MAJOR_RIVER_PATHS_LONLAT: { name: string; points: [number, number][] }[] = [
  {
    name: 'Jamuna-Padma',
    points: [
      [89.76, 25.92],
      [89.64, 25.48],
      [89.73, 24.95],
      [89.77, 24.42],
      [89.76, 23.84],
      [90.08, 23.56],
      [90.48, 23.35],
      [90.68, 23.05],
      [90.75, 22.58],
    ],
  },
  {
    name: 'Ganges-Padma',
    points: [
      [88.08, 24.62],
      [88.58, 24.34],
      [89.08, 24.08],
      [89.52, 23.89],
      [89.76, 23.84],
    ],
  },
  {
    name: 'Surma-Meghna',
    points: [
      [92.34, 24.88],
      [91.87, 24.89],
      [91.38, 25.04],
      [91.04, 24.62],
      [90.96, 24.08],
      [90.72, 23.62],
      [90.66, 23.23],
    ],
  },
  {
    name: 'Karnaphuli',
    points: [
      [92.38, 22.84],
      [92.18, 22.55],
      [91.96, 22.40],
      [91.78, 22.24],
    ],
  },
];

// Clip polygon against a half-plane: dot(p - origin, normal) <= 0
function clipPolygonHalfPlane(poly: Vec2[], origin: Vec2, normal: Vec2): Vec2[] {
  if (poly.length < 3) return [];
  const out: Vec2[] = [];

  const signedDist = (p: Vec2) => (p.x - origin.x) * normal.x + (p.y - origin.y) * normal.y;

  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const da = signedDist(a);
    const db = signedDist(b);
    const aIn = da <= 1e-6;
    const bIn = db <= 1e-6;

    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = da / (da - db);
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
    } else if (!aIn && bIn) {
      const t = da / (da - db);
      out.push({
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      });
      out.push(b);
    }
  }

  // Deduplicate near-identical consecutive vertices
  const cleaned: Vec2[] = [];
  for (const pt of out) {
    const prev = cleaned[cleaned.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 1e-4) {
      cleaned.push(pt);
    }
  }
  if (cleaned.length > 1) {
    const first = cleaned[0];
    const last = cleaned[cleaned.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 1e-4) {
      cleaned.pop();
    }
  }
  return cleaned.length >= 3 ? cleaned : [];
}

function polygonAreaSigned(poly: Vec2[]): number {
  let area = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    area += a.x * b.y - b.x * a.y;
  }
  return area * 0.5;
}

function ensureCCW(poly: Vec2[]): Vec2[] {
  return polygonAreaSigned(poly) < 0 ? [...poly].reverse() : poly;
}

// Inset polygon slightly toward its centroid to create crisp inter-district hairline seams
function insetPolygon(poly: Vec2[], factor = 0.988): { centroid: Vec2; vertices: Vec2[] } {
  let cx = 0;
  let cy = 0;
  for (const v of poly) {
    cx += v.x;
    cy += v.y;
  }
  cx /= poly.length;
  cy /= poly.length;

  const vertices = poly.map((v) => ({
    x: cx + (v.x - cx) * factor,
    y: cy + (v.y - cy) * factor,
  }));

  return { centroid: { x: cx, y: cy }, vertices };
}

export const BANGLADESH_OUTLINE_2D: Vec2[] = ensureCCW(
  BANGLADESH_OUTER_LONLAT.map(([lon, lat]) => projectLonLat(lon, lat)),
);

export const MAJOR_RIVERS_2D: { name: string; points: Vec2[] }[] = MAJOR_RIVER_PATHS_LONLAT.map((r) => ({
  name: r.name,
  points: r.points.map(([lon, lat]) => projectLonLat(lon, lat)),
}));

let cachedPolygons: DistrictPolygon[] | null = null;

export function getBangladeshDistrictPolygons(): DistrictPolygon[] {
  if (cachedPolygons) return cachedPolygons;

  const sites = DISTRICTS_DATA.map((d) => ({
    district: d,
    pos: projectLonLat(d.lon, d.lat),
  }));

  const results: DistrictPolygon[] = [];

  for (let i = 0; i < sites.length; i++) {
    const siteA = sites[i];
    let cell: Vec2[] = [...BANGLADESH_OUTLINE_2D];

    for (let j = 0; j < sites.length; j++) {
      if (i === j || cell.length < 3) continue;
      const siteB = sites[j];
      const mid: Vec2 = {
        x: (siteA.pos.x + siteB.pos.x) * 0.5,
        y: (siteA.pos.y + siteB.pos.y) * 0.5,
      };
      const normal: Vec2 = {
        x: siteB.pos.x - siteA.pos.x,
        y: siteB.pos.y - siteA.pos.y,
      };
      cell = clipPolygonHalfPlane(cell, mid, normal);
    }

    if (cell.length >= 3) {
      const ccw = ensureCCW(cell);
      const { centroid, vertices } = insetPolygon(ccw, 0.985);
      results.push({
        district: siteA.district,
        centroid,
        vertices,
      });
    }
  }

  cachedPolygons = results;
  return results;
}
