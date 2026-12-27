export type CameraViewMode = 'behind' | 'driver' | 'side';

export type GamePhase = 'title' | 'playing' | 'paused' | 'finished';

export type QualityMode = 'play' | 'cinema';

export type WeatherMode = 'sun' | 'fog' | 'rain';

export interface HudSnapshot {
  phase: GamePhase;
  viewMode: CameraViewMode;
  qualityMode: QualityMode;
  weatherMode: WeatherMode;
  fps: number;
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
