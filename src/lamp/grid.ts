import type { LampClient } from './client';
import { LampHttpError } from './errors';
import type { FormSegment } from '../preview/shade';

export interface Grid { w: number; h: number }

export const MAX_GRID_SIDE = 4096;
export const MAX_GRID_PIXELS = 65535;

/**
 * A lamp-reported (or fleet-cached) logical grid, sanity-checked before anything is sized from it:
 * a broken or hostile lamp must not make this server allocate gigabytes.
 */
export function checkGrid(g: Grid): Grid {
  const { w, h } = g;
  if (!Number.isInteger(w) || !Number.isInteger(h) || w < 1 || h < 1
    || w > MAX_GRID_SIDE || h > MAX_GRID_SIDE || w * h > MAX_GRID_PIXELS) {
    throw new Error(`the lamp reports grid ${w}×${h}, which can't be right (at most ${MAX_GRID_SIDE} px a side and ${MAX_GRID_PIXELS} pixels)`);
  }
  return { w, h };
}

/** `GET /api` logical size, checked; undefined when the lamp reports none. */
export function apiGrid(a: { logicalW?: number; logicalH?: number } | undefined): Grid | undefined {
  return a?.logicalW && a.logicalH ? checkGrid({ w: a.logicalW, h: a.logicalH }) : undefined;
}

/**
 * The segments of the lamp's applied custom form (`GET /api/form`), for previews; undefined when the
 * form is not applied, the firmware is older (404) or the lamp does not answer usefully — a preview
 * then runs as on a lamp without segments.
 */
export async function lampSegments(c: LampClient): Promise<FormSegment[] | undefined> {
  try {
    const f = await c.get<{ applied?: boolean; segments?: unknown }>('/api/form');
    if (f?.applied !== true || !Array.isArray(f.segments) || !f.segments.length) return undefined;
    const kinds = ['strip', 'ring', 'matrix'];
    const out: FormSegment[] = [];
    for (const g of f.segments as Array<Record<string, unknown>>) {
      if (!g || !kinds.includes(String(g.kind)) || !Number.isInteger(g.w) || !Number.isInteger(g.h) || !Number.isInteger(g.first)) return undefined;
      out.push({ kind: g.kind as FormSegment['kind'], w: g.w as number, h: g.h as number, first: g.first as number });
    }
    return out;
  } catch (e) {
    if (e instanceof LampHttpError && e.status === 404) return undefined;
    return undefined; // timeout, 500, no permission: no segments, the preview still runs
  }
}
