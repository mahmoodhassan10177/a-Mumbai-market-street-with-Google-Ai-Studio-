export type CameraViewMode = 'behind' | 'driver' | 'side';

export type GamePhase = 'title' | 'playing' | 'paused' | 'finished';

export interface HudSnapshot {
  phase: GamePhase;
  viewMode: CameraViewMode;
  speedKmh: number;
  distanceM: number;
  totalDistanceM: number;
  elapsedSec: number;
  bumps: number;
  pigeonsStartled: number;
  muted: boolean;
  hornActive: boolean;
  nearCow: boolean;
}
