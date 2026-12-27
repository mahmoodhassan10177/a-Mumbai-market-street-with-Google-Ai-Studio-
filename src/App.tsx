import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, CloudFog, CloudRain, Pause, Play, RotateCcw, Sun, Volume2, VolumeX } from 'lucide-react';
import { BazaarGameEngine } from './game/engine';
import type { CameraViewMode, HudSnapshot } from './game/types';

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  viewMode: 'behind',
  qualityMode: 'play',
  weatherMode: 'sun',
  fps: 60,
  speedKmh: 0,
  distanceM: 0,
  totalDistanceM: 600,
  elapsedSec: 0,
  bumps: 0,
  pigeonsStartled: 0,
  muted: false,
  hornActive: false,
  nearCow: false,
};

const VIEW_OPTIONS: { id: CameraViewMode; keyLabel: string; label: string }[] = [
  { id: 'behind', keyLabel: '1', label: 'Behind' },
  { id: 'driver', keyLabel: '2', label: 'Driver' },
  { id: 'side', keyLabel: '3', label: 'Side' },
];

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<BazaarGameEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [dockOpen, setDockOpen] = useState(true);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new BazaarGameEngine(el, (snap) => {
      setHud(snap);
    });
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  const progressPct = Math.min(100, (hud.distanceM / hud.totalDistanceM) * 100);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#1e140e]">
      {/* Isolated full-viewport WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* TITLE SCREEN */}
      {hud.phase === 'title' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-8 sm:p-12">
          {/* Measured golden-dark scrim strictly along upper-left for effortless legibility */}
          <div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              background:
                'linear-gradient(125deg, rgba(22,14,9,0.72) 0%, rgba(22,14,9,0.28) 42%, rgba(22,14,9,0.0) 70%)',
            }}
          />

          <div className="max-w-lg pt-4 sm:pt-8">
            <svg
              viewBox="0 0 380 128"
              className="w-[300px] sm:w-[370px] h-auto"
              role="img"
              aria-label="Bazaar Ride"
            >
              <text
                x="4"
                y="26"
                fill="#f5bf42"
                fontSize="20"
                fontWeight="700"
                letterSpacing="2"
                fontFamily="'Noto Sans Devanagari', sans-serif"
              >
                मुंबई बाज़ार मार्ग
              </text>
              <text
                x="2"
                y="84"
                fill="#fff6e3"
                fontSize="62"
                fontWeight="800"
                letterSpacing="-1.5"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                Bazaar Ride
              </text>
              <rect x="4" y="102" width="112" height="5" fill="#f2b705" />
              <rect x="122" y="102" width="44" height="5" fill="#d95b26" />
              <text
                x="178"
                y="109"
                fill="#f3dcc0"
                fontSize="14"
                fontWeight="600"
                letterSpacing="1.6"
                fontFamily="'Plus Jakarta Sans', system-ui, sans-serif"
              >
                600m GOLDEN HOUR
              </text>
            </svg>

            <div className="pointer-events-auto mt-8 flex items-center gap-4">
              <button
                type="button"
                onClick={() => engineRef.current?.startDrive()}
                className="inline-flex items-center gap-2.5 bg-[#f2b705] hover:bg-[#ffc61a] text-[#1a130d] font-bold text-base px-8 py-3 rounded-lg transition-colors cursor-pointer whitespace-nowrap shadow-lg"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Drive
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-[#1e140e]/80 hover:bg-[#2f2017]/90 border border-[#f2c87d]/30 text-[#fff3d6] transition-colors cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="text-sm font-medium tracking-wide text-[#f7e7cc]/90">
            WASD / Arrows Drive · 1 2 3 View · 7 8 9 Weather · Space Horn · Q Play / Cinema
          </div>
        </div>
      )}

      {/* ACTIVE PLAYING HUD — minimal perimeter readouts, >90% clear viewport */}
      {hud.phase === 'playing' && (
        <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            {/* Top-left: Fare-meter style distance & elapsed time */}
            <div className="bg-[#1b130d]/82 border border-[#f0c365]/25 rounded-lg px-4 py-2.5 min-w-[168px]">
              <div className="flex items-baseline gap-2 text-[#fff5df] tabular-nums">
                <span className="text-2xl font-bold leading-none">{hud.distanceM}</span>
                <span className="text-xs font-medium text-[#e6c999]">/ {hud.totalDistanceM} m</span>
              </div>
              <div className="mt-2 h-1.5 w-full bg-[#3a2a1d] rounded-sm overflow-hidden">
                <div
                  className="h-full bg-[#f2b705] transition-transform duration-150 origin-left"
                  style={{ transform: `scaleX(${progressPct / 100})` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-[#e8cf9f] tabular-nums">
                <span>{formatClock(hud.elapsedSec)}</span>
                <span aria-hidden="true">·</span>
                <span>{hud.pigeonsStartled} birds</span>
              </div>
            </div>

            {/* Top-right: Speed readout + Mute / Pause icons */}
            <div className="flex items-center gap-2.5">
              <div className="bg-[#1b130d]/82 border border-[#f0c365]/25 rounded-lg px-4 py-2 text-right tabular-nums">
                <span className="text-2xl font-bold text-[#f7c948] leading-none">{hud.speedKmh}</span>
                <span className="ml-1.5 text-xs font-semibold text-[#e6c999]">km/h</span>
              </div>
              <button
                type="button"
                onClick={() => engineRef.current?.toggleMute()}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1b130d]/82 hover:bg-[#2c1f16]/92 border border-[#f0c365]/25 text-[#fff2d6] transition-colors cursor-pointer"
              >
                {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                aria-label="Pause game"
                className="pointer-events-auto inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#1b130d]/82 hover:bg-[#2c1f16]/92 border border-[#f0c365]/25 text-[#fff2d6] transition-colors cursor-pointer"
              >
                <Pause className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Subtle cow warning when approaching */}
          {hud.nearCow && (
            <div className="self-center mb-auto mt-2 bg-[#7c2d19]/88 border border-[#f6c344]/50 text-[#fff5dc] text-xs font-semibold px-3.5 py-1.5 rounded-md">
              Cow ahead — steer gently or tap Horn
            </div>
          )}

          {/* Unified collapsible bottom camera & horn dock */}
          <div className="flex flex-col items-center -mb-2 sm:-mb-3">
            <button
              type="button"
              onClick={() => setDockOpen((v) => !v)}
              className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-0.5 rounded-t-md bg-[#1b130d]/78 border border-b-0 border-[#f0c365]/25 text-[10px] font-medium text-[#ebd3a7] hover:text-white transition-colors cursor-pointer"
            >
              {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
              <span>{dockOpen ? 'Hide' : 'Views'}</span>
            </button>
            {dockOpen && (
              <div className="pointer-events-auto flex items-center gap-1 bg-[#1b130d]/88 border border-[#f0c365]/28 rounded-lg px-1.5 py-1">
                {VIEW_OPTIONS.map((v) => {
                  const active = hud.viewMode === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => engineRef.current?.setViewMode(v.id)}
                      className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#f2b705] text-[#1a130d]'
                          : 'text-[#f2dfc0] hover:bg-[#322419]'
                      }`}
                    >
                      <span className="opacity-75 mr-1 tabular-nums">{v.keyLabel}</span>
                      {v.label}
                    </button>
                  );
                })}
                <div className="w-px h-4 bg-[#f0c365]/25 mx-0.5" />
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerHorn()}
                  className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    hud.hornActive
                      ? 'bg-[#d95b26] text-white'
                      : 'text-[#f7cf6c] hover:bg-[#322419]'
                  }`}
                >
                  Horn
                </button>
                <div className="w-px h-4 bg-[#f0c365]/25 mx-0.5" />
                <button
                  type="button"
                  onClick={() =>
                    engineRef.current?.setQualityMode(
                      hud.qualityMode === 'play' ? 'cinema' : 'play'
                    )
                  }
                  className={`px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    hud.qualityMode === 'cinema'
                      ? 'bg-[#d95b26] text-[#fff6e3]'
                      : 'text-[#e5cba0] hover:bg-[#322419]'
                  }`}
                >
                  {hud.qualityMode === 'cinema' ? 'Cinema' : 'Play'}
                </button>
                <div className="w-px h-4 bg-[#f0c365]/25 mx-0.5" />
                <button
                  type="button"
                  onClick={() => engineRef.current?.cycleWeatherMode()}
                  title="Switch weather (7 Sun / 8 Fog / 9 Rain)"
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    hud.weatherMode === 'rain'
                      ? 'bg-[#2a548a] text-[#e8f2ff]'
                      : hud.weatherMode === 'fog'
                      ? 'bg-[#8f9da8] text-[#141a20]'
                      : 'text-[#f7cf6c] hover:bg-[#322419]'
                  }`}
                >
                  {hud.weatherMode === 'rain' ? (
                    <CloudRain className="w-3.5 h-3.5" />
                  ) : hud.weatherMode === 'fog' ? (
                    <CloudFog className="w-3.5 h-3.5" />
                  ) : (
                    <Sun className="w-3.5 h-3.5" />
                  )}
                  <span className="tabular-nums opacity-75">
                    {hud.weatherMode === 'sun' ? '7' : hud.weatherMode === 'fog' ? '8' : '9'}
                  </span>
                  <span>
                    {hud.weatherMode === 'sun' ? 'Sun' : hud.weatherMode === 'fog' ? 'Fog' : 'Rain'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* PAUSED MODAL */}
      {hud.phase === 'paused' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#140d09]/70 p-6">
          <div className="w-full max-w-sm rounded-xl bg-[#221710] border border-[#f0c365]/35 p-7 text-[#fff4de]">
            <h2 className="text-2xl font-bold tracking-tight">Paused</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm tabular-nums border-y border-[#f0c365]/20 py-4">
              <div>
                <div className="text-xs text-[#d9bc8c]">Distance</div>
                <div className="text-lg font-bold">{hud.distanceM} / 600 m</div>
              </div>
              <div>
                <div className="text-xs text-[#d9bc8c]">Time</div>
                <div className="text-lg font-bold">{formatClock(hud.elapsedSec)}</div>
              </div>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#f2b705] hover:bg-[#ffc61a] text-[#1a130d] font-bold py-2.5 px-4 rounded-lg cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4 fill-current" />
                Resume
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.resetRun()}
                className="inline-flex items-center justify-center gap-2 bg-[#36261b] hover:bg-[#463223] text-[#fff2d6] font-semibold py-2.5 px-4 rounded-lg cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Restart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FINISH MODAL (600m Suryast Chowk!) */}
      {hud.phase === 'finished' && (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#140d09]/70 p-6">
          <div className="w-full max-w-md rounded-xl bg-[#221710] border border-[#f2b705]/45 p-8 text-[#fff4de]">
            <div
              className="text-sm font-bold text-[#f5bf42]"
              style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
            >
              सूर्यास्त चौक पहुँचे
            </div>
            <h2 className="mt-1 text-3xl font-bold tracking-tight">Arrived at Suryast Chowk</h2>
            <p className="mt-1 text-sm text-[#e5cba0]">600-metre market street complete at golden hour.</p>

            <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#f0c365]/20 py-4 tabular-nums">
              <div>
                <div className="text-xs text-[#d9bc8c]">Time</div>
                <div className="text-xl font-bold text-[#fff6e3]">{formatClock(hud.elapsedSec)}</div>
              </div>
              <div>
                <div className="text-xs text-[#d9bc8c]">Bumps</div>
                <div className="text-xl font-bold text-[#fff6e3]">{hud.bumps}</div>
              </div>
              <div>
                <div className="text-xs text-[#d9bc8c]">Pigeons</div>
                <div className="text-xl font-bold text-[#f5bf42]">{hud.pigeonsStartled}</div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.resetRun()}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#f2b705] hover:bg-[#ffc61a] text-[#1a130d] font-bold py-3 px-5 rounded-lg cursor-pointer transition-colors"
              >
                <RotateCcw className="w-4 h-4" />
                Drive Again
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
