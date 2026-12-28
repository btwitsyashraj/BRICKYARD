import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Hammer,
  Heart,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameDocument, formatCompactCount } from '../types/game';
import { MobileInputState, PlayStats, WorldViewport3D } from './WorldViewport3D';
import { soundEngine } from '../lib/audio';

interface GamePlayerViewProps {
  game: GameDocument;
  liked: boolean;
  likesCount: number;
  onBack: () => void;
  onToggleLike: () => void;
  onRemix: (game: GameDocument) => void;
}

export function GamePlayerView({
  game,
  liked,
  likesCount,
  onBack,
  onToggleLike,
  onRemix,
}: GamePlayerViewProps) {
  const [muted, setMuted] = useState(soundEngine.muted);
  const [resetSignal, setResetSignal] = useState(0);
  const [stats, setStats] = useState<PlayStats>({
    coins: 0,
    totalCoins: game.blocks.filter((b) => b.type === 'coin').length,
    checkpoints: 0,
    totalCheckpoints: game.blocks.filter((b) => b.type === 'checkpoint').length,
    elapsedSec: 0,
    respawns: 0,
    won: false,
  });
  const [victoryStats, setVictoryStats] = useState<PlayStats | null>(null);
  const mobileInputRef = useRef<MobileInputState>({ moveX: 0, moveZ: 0, jump: false });

  const setMove = (x: number, z: number) => {
    mobileInputRef.current.moveX = x;
    mobileInputRef.current.moveZ = z;
  };

  const handleRestart = () => {
    setVictoryStats(null);
    setResetSignal((n) => n + 1);
  };

  const toggleMute = () => {
    soundEngine.muted = !soundEngine.muted;
    setMuted(soundEngine.muted);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#CBE6FF]">
      {/* Minimal Solid HUD Top Bar (no backdrop-blur over WebGL) */}
      <div className="h-14 shrink-0 bg-[#0F172A] text-white px-4 flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm font-medium text-slate-200 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Catalog</span>
          </button>
          <span className="h-5 w-px bg-white/15 shrink-0" />
          <div className="min-w-0">
            <h1 className="font-display font-semibold text-sm sm:text-base truncate leading-tight">
              {game.title}
            </h1>
            <p className="text-[11px] text-slate-300 truncate leading-tight">
              By {game.creatorName}
            </p>
          </div>
        </div>

        {/* Center/Right Live Metrics & Controls */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center gap-3 text-xs text-slate-200 tabular-nums mr-1">
            <span>Coins {stats.coins}/{stats.totalCoins}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="font-mono">{stats.elapsedSec.toFixed(1)}s</span>
          </div>

          <button
            type="button"
            onClick={onToggleLike}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              liked
                ? 'bg-[#E11D48] text-white'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
            <span className="tabular-nums">{formatCompactCount(likesCount)}</span>
          </button>

          <button
            type="button"
            onClick={() => onRemix(game)}
            className="hidden sm:flex px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Hammer className="w-3.5 h-3.5" />
            <span>Remix</span>
          </button>

          <button
            type="button"
            onClick={handleRestart}
            title="Respawn (R)"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Full-Bleed 3D Game Canvas */}
      <div className="relative flex-1 min-h-0">
        <WorldViewport3D
          mode="play"
          blocks={game.blocks}
          skyTheme={game.skyTheme}
          resetSignal={resetSignal}
          mobileInputRef={mobileInputRef}
          onStatsChange={setStats}
          onVictory={setVictoryStats}
        />

        {/* Desktop controls strip */}
        <div className="hidden sm:flex absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-[#0F172A]/82 text-white/95 text-xs px-4 py-2 rounded-lg items-center gap-3 whitespace-nowrap">
          <span>WASD / Arrows move</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Space jump</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>Drag to look</span>
          <span aria-hidden="true" className="opacity-40">·</span>
          <span>R respawn</span>
        </div>

        {/* Mobile Touch Controls */}
        <div className="sm:hidden absolute bottom-4 left-4 right-4 z-10 flex items-end justify-between pointer-events-none">
          <div className="grid grid-cols-3 gap-1.5 pointer-events-auto">
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(0, -1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-11 h-11 rounded-xl bg-[#0F172A]/75 text-white font-bold text-base"
            >
              ↑
            </button>
            <div />
            <button
              type="button"
              onPointerDown={() => setMove(-1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-11 h-11 rounded-xl bg-[#0F172A]/75 text-white font-bold text-base"
            >
              ←
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(0, 1)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-11 h-11 rounded-xl bg-[#0F172A]/75 text-white font-bold text-base"
            >
              ↓
            </button>
            <button
              type="button"
              onPointerDown={() => setMove(1, 0)}
              onPointerUp={() => setMove(0, 0)}
              onPointerLeave={() => setMove(0, 0)}
              className="w-11 h-11 rounded-xl bg-[#0F172A]/75 text-white font-bold text-base"
            >
              →
            </button>
          </div>
          <button
            type="button"
            onPointerDown={() => {
              mobileInputRef.current.jump = true;
            }}
            className="pointer-events-auto px-5 h-14 rounded-2xl bg-[#059669]/90 text-white font-semibold text-sm shadow-lg"
          >
            Jump
          </button>
        </div>

        {/* Victory Overlay */}
        {victoryStats && (
          <div className="absolute inset-0 z-30 bg-[#0F172A]/65 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-[#E2E6EC] max-w-sm w-full p-7 text-center shadow-2xl">
              <div className="w-12 h-12 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center mx-auto mb-3">
                <Trophy className="w-6 h-6" />
              </div>
              <h2 className="font-display text-2xl font-bold text-[#111827]">
                Course complete
              </h2>
              <p className="text-sm text-[#64748B] mt-1">{game.title}</p>

              <div className="grid grid-cols-3 gap-3 mt-5 py-4 border-y border-[#E2E6EC] tabular-nums">
                <div>
                  <p className="font-mono text-lg font-semibold text-[#111827]">
                    {victoryStats.elapsedSec.toFixed(1)}s
                  </p>
                  <p className="text-[11px] text-[#64748B]">Time</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-[#111827]">
                    {victoryStats.coins}/{victoryStats.totalCoins}
                  </p>
                  <p className="text-[11px] text-[#64748B]">Coins</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-[#111827]">
                    {victoryStats.respawns}
                  </p>
                  <p className="text-[11px] text-[#64748B]">Respawns</p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 mt-5">
                <button
                  type="button"
                  onClick={handleRestart}
                  className="w-full py-2.5 rounded-lg bg-[#059669] text-white font-semibold text-sm hover:bg-[#047857] transition-colors"
                >
                  Play Again
                </button>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRemix(game)}
                    className="py-2 rounded-lg border border-[#E2E6EC] text-[#111827] font-semibold text-sm hover:bg-[#F8FAFC] transition-colors"
                  >
                    Remix World
                  </button>
                  <button
                    type="button"
                    onClick={onBack}
                    className="py-2 rounded-lg border border-[#E2E6EC] text-[#111827] font-semibold text-sm hover:bg-[#F8FAFC] transition-colors"
                  >
                    More Games
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
