import { ONE_EURO_DEFAULTS } from './landmarkConstants';

export interface Point2D {
  x: number;
  y: number;
}

export interface Point3D extends Point2D {
  z: number;
}

class LowPassFilter {
  private y: number | null = null;
  private s: number | null = null;

  filter(value: number, alpha: number): number {
    if (this.y === null) {
      this.y = value;
      this.s = value;
    } else {
      this.s = alpha * value + (1 - alpha) * this.s!;
      this.y = this.s;
    }
    return this.y;
  }

  lastValue(): number | null {
    return this.y;
  }

  reset(): void {
    this.y = null;
    this.s = null;
  }
}

export class OneEuroFilter {
  private minCutoff: number;
  private beta: number;
  private dCutoff: number;
  private xFilter = new LowPassFilter();
  private dxFilter = new LowPassFilter();
  private lastTime: number | null = null;

  constructor(
    minCutoff = ONE_EURO_DEFAULTS.minCutoff,
    beta = ONE_EURO_DEFAULTS.beta,
    dCutoff = ONE_EURO_DEFAULTS.dCutoff,
  ) {
    this.minCutoff = minCutoff;
    this.beta = beta;
    this.dCutoff = dCutoff;
  }

  private alpha(cutoff: number, dt: number): number {
    const tau = 1.0 / (2 * Math.PI * cutoff);
    return 1.0 / (1.0 + tau / dt);
  }

  filter(value: number, timestamp: number): number {
    if (this.lastTime === null) {
      this.lastTime = timestamp;
      return this.xFilter.filter(value, 1.0);
    }

    const dt = Math.max(timestamp - this.lastTime, 0.001);
    this.lastTime = timestamp;

    const dx = (this.xFilter.lastValue() !== null)
      ? (value - this.xFilter.lastValue()!) / dt
      : 0;

    const edx = this.dxFilter.filter(dx, this.alpha(this.dCutoff, dt));
    const cutoff = this.minCutoff + this.beta * Math.abs(edx);

    return this.xFilter.filter(value, this.alpha(cutoff, dt));
  }

  reset(): void {
    this.xFilter.reset();
    this.dxFilter.reset();
    this.lastTime = null;
  }
}

export function createLandmarkFilters(count: number): { x: OneEuroFilter; y: OneEuroFilter }[] {
  return Array.from({ length: count }, () => ({
    x: new OneEuroFilter(),
    y: new OneEuroFilter(),
  }));
}

export function filterLandmarks(
  landmarks: Point2D[],
  filters: { x: OneEuroFilter; y: OneEuroFilter }[],
  timestamp: number,
): Point2D[] {
  return landmarks.map((lm, i) => {
    if (i >= filters.length) return lm;
    return {
      x: filters[i].x.filter(lm.x, timestamp),
      y: filters[i].y.filter(lm.y, timestamp),
    };
  });
}
