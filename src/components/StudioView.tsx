import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Eraser,
  MousePointer2,
  Play,
  PlusSquare,
  Redo2,
  Rocket,
  RotateCw,
  Save,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BLOCK_LIMIT,
  BLOCK_TOOLS,
  BRICK_SWATCHES,
  BlockType,
  COVER_PRESET_OPTIONS,
  CoverPreset,
  DESC_MAX,
  GENRE_OPTIONS,
  GameDocument,
  GameGenre,
  GameStatus,
  SKY_THEMES,
  SkyTheme,
  TITLE_MAX,
  TITLE_MIN,
  WorldBlock,
} from '../types/game';
import { cloneBlocks } from '../data/presets';
import {
  MobileInputState,
  PlayStats,
  StudioToolMode,
  WorldViewport3D,
} from './WorldViewport3D';
import { GameCover } from './GameCover';
import { soundEngine } from '../lib/audio';

interface StudioViewProps {
  initialGame: GameDocument;
  onExit: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    description: string;
    genre: GameGenre;
    skyTheme: SkyTheme;
    coverPreset: CoverPreset;
    status: GameStatus;
    blocks: WorldBlock[];
  }) => Promise<GameDocument | null>;
  onPlayPublished: (game: GameDocument) => void;
}

export function StudioView({
  initialGame,
  onExit,
  onSave,
  onPlayPublished,
}: StudioViewProps) {
  const [gameId, setGameId] = useState<string | undefined>(
    initialGame.isOfficial ? undefined : initialGame.id,
  );
  const [title, setTitle] = useState(initialGame.title);
  const [description, setDescription] = useState(initialGame.description);
  const [genre, setGenre] = useState<GameGenre>(initialGame.genre);
  const [skyTheme, setSkyTheme] = useState<SkyTheme>(initialGame.skyTheme);
  const [coverPreset, setCoverPreset] = useState<CoverPreset>(initialGame.coverPreset);
  const [currentStatus, setCurrentStatus] = useState<GameStatus>(
    initialGame.isOfficial ? 'draft' : initialGame.status,
  );

  const [blocks, setBlocks] = useState<WorldBlock[]>(() => cloneBlocks(initialGame.blocks));
  const [history, setHistory] = useState<WorldBlock[][]>(() => [cloneBlocks(initialGame.blocks)]);
  const [historyIdx, setHistoryIdx] = useState(0);

  const [mode, setMode] = useState<'build' | 'play'>('build');
  const [toolMode, setToolMode] = useState<StudioToolMode>('place');
  const [activeBlockType, setActiveBlockType] = useState<BlockType>('platform');
  const [activeColor, setActiveColor] = useState<string>('#3B82F6');
  const [buildElevation, setBuildElevation] = useState<number>(0);
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [dockOpen, setDockOpen] = useState(true);
  const [muted, setMuted] = useState(soundEngine.muted);

  const [publishOpen, setPublishOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [launchedGame, setLaunchedGame] = useState<GameDocument | null>(null);

  const [playStats, setPlayStats] = useState<PlayStats>({
    coins: 0,
    totalCoins: 0,
    checkpoints: 0,
    totalCheckpoints: 0,
    elapsedSec: 0,
    respawns: 0,
    won: false,
  });
  const [resetSignal, setResetSignal] = useState(0);
  const mobileInputRef = useRef<MobileInputState>({ moveX: 0, moveZ: 0, jump: false });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  const commitBlocks = useCallback(
    (next: WorldBlock[]) => {
      const capped = next.slice(0, BLOCK_LIMIT);
      setBlocks(capped);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        const updated = [...sliced, capped].slice(-30);
        setHistoryIdx(updated.length - 1);
        return updated;
      });
    },
    [historyIdx],
  );

  const handleUndo = useCallback(() => {
    if (historyIdx > 0) {
      const idx = historyIdx - 1;
      setHistoryIdx(idx);
      setBlocks(history[idx]);
      setSelectedBlockId(null);
    }
  }, [history, historyIdx]);

  const handleRedo = useCallback(() => {
    if (historyIdx < history.length - 1) {
      const idx = historyIdx + 1;
      setHistoryIdx(idx);
      setBlocks(history[idx]);
      setSelectedBlockId(null);
    }
  }, [history, historyIdx]);

  const handlePlaceBlock = useCallback(
    (newBlock: Omit<WorldBlock, 'id'>) => {
      if (blocks.length >= BLOCK_LIMIT) {
        showToast(`Maximum ${BLOCK_LIMIT} blocks per world reached.`);
        return;
      }
      const created: WorldBlock = {
        ...newBlock,
        id: `b_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      };
      commitBlocks([...blocks, created]);
      setSelectedBlockId(created.id);
    },
    [blocks, commitBlocks, showToast],
  );

  const handleEraseBlock = useCallback(
    (id: string) => {
      commitBlocks(blocks.filter((b) => b.id !== id));
      if (selectedBlockId === id) setSelectedBlockId(null);
    },
    [blocks, commitBlocks, selectedBlockId],
  );

  const updateSelectedBlock = useCallback(
    (patch: Partial<WorldBlock>) => {
      if (!selectedBlockId) return;
      commitBlocks(
        blocks.map((b) => (b.id === selectedBlockId ? { ...b, ...patch } : b)),
      );
    },
    [blocks, commitBlocks, selectedBlockId],
  );

  const selectedBlock = blocks.find((b) => b.id === selectedBlockId) || null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.key === 'h' || e.key === 'H') {
        if (mode === 'build') setDockOpen((o) => !o);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (mode === 'build') {
          e.preventDefault();
          if (e.shiftKey) handleRedo();
          else handleUndo();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleRedo, handleUndo, mode]);

  const handleSaveOrLaunch = async (targetStatus: GameStatus) => {
    setSaveError(null);
    if (title.trim().length < TITLE_MIN) {
      setSaveError(`Title must be at least ${TITLE_MIN} characters.`);
      return;
    }
    setSaving(true);
    try {
      const saved = await onSave({
        id: gameId,
        title: title.trim(),
        description: description.trim(),
        genre,
        skyTheme,
        coverPreset,
        status: targetStatus,
        blocks,
      });
      if (saved) {
        setGameId(saved.id);
        setCurrentStatus(saved.status);
        if (targetStatus === 'published') {
          setLaunchedGame(saved);
          showToast('Game launched to the public catalog!');
        } else {
          showToast('Draft saved to My Games.');
          setPublishOpen(false);
        }
      }
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save game.');
    } finally {
      setSaving(false);
    }
  };

  const toggleMute = () => {
    soundEngine.muted = !soundEngine.muted;
    setMuted(soundEngine.muted);
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#CBE6FF]">
      {/* Studio Top Bar */}
      <div className="h-14 shrink-0 bg-white border-b border-[#E2E6EC] px-4 flex items-center justify-between gap-4 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#111827] whitespace-nowrap shrink-0 px-2 py-1.5 rounded-lg hover:bg-[#F1F5F9] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back</span>
          </button>
          <span className="h-5 w-px bg-[#E2E6EC] shrink-0" />
          <input
            type="text"
            value={title}
            maxLength={TITLE_MAX}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Game title"
            placeholder="Untitled World"
            className="font-display font-semibold text-base text-[#111827] bg-transparent border border-transparent hover:border-[#E2E6EC] focus:border-[#1D4ED8] focus:bg-[#F8FAFC] rounded-md px-2 py-1 outline-none w-44 sm:w-64 truncate"
          />
          <span className="hidden lg:inline text-xs text-[#64748B] whitespace-nowrap shrink-0 tabular-nums">
            {currentStatus === 'published' ? 'Live' : 'Draft'} · {blocks.length}/{BLOCK_LIMIT} blocks
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode === 'build' && (
            <div className="hidden md:flex items-center gap-1 mr-1">
              <button
                type="button"
                onClick={handleUndo}
                disabled={historyIdx === 0}
                title="Undo (Ctrl+Z)"
                className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-35 transition-colors"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={historyIdx >= history.length - 1}
                title="Redo (Ctrl+Shift+Z)"
                className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] disabled:opacity-35 transition-colors"
              >
                <Redo2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={toggleMute}
            title={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] transition-colors"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedBlockId(null);
              setMode((m) => (m === 'build' ? 'play' : 'build'));
            }}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              mode === 'play'
                ? 'bg-[#0F172A] text-white hover:bg-[#1E293B]'
                : 'bg-[#059669] text-white hover:bg-[#047857]'
            }`}
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{mode === 'play' ? 'Stop Test' : 'Playtest'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLaunchedGame(null);
              setSaveError(null);
              setPublishOpen(true);
            }}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>Launch</span>
          </button>
        </div>
      </div>

      {/* Main 3D Viewport */}
      <div className="relative flex-1 min-h-0">
        <WorldViewport3D
          mode={mode}
          blocks={blocks}
          skyTheme={skyTheme}
          toolMode={toolMode}
          activeBlockType={activeBlockType}
          activeColor={activeColor}
          buildElevation={buildElevation}
          snapGrid
          selectedBlockId={selectedBlockId}
          onSelectBlock={setSelectedBlockId}
          onPlaceBlock={handlePlaceBlock}
          onEraseBlock={handleEraseBlock}
          resetSignal={resetSignal}
          mobileInputRef={mobileInputRef}
          onStatsChange={setPlayStats}
          onVictory={() => showToast('Course complete! Ready to launch?')}
        />

        {/* Subtle toast notification */}
        {toast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-[#0F172A] text-white text-xs font-medium px-4 py-2 rounded-lg shadow-md whitespace-nowrap">
            {toast}
          </div>
        )}

        {/* Playtest Minimal Corner HUD */}
        {mode === 'play' && (
          <div className="absolute top-4 left-4 z-20 flex items-center gap-4 bg-[#0F172A]/85 text-white px-4 py-2 rounded-xl text-xs font-medium tabular-nums">
            <span>Coins {playStats.coins}/{playStats.totalCoins}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span>Checkpoints {playStats.checkpoints}/{playStats.totalCheckpoints}</span>
            <span aria-hidden="true" className="opacity-40">·</span>
            <span className="font-mono">{playStats.elapsedSec.toFixed(1)}s</span>
            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              className="ml-1 underline underline-offset-2 text-sky-300 hover:text-white whitespace-nowrap"
            >
              Respawn
            </button>
          </div>
        )}

        {mode === 'play' && (
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 bg-[#0F172A]/80 text-white/95 text-xs px-4 py-2 rounded-lg whitespace-nowrap hidden sm:block">
            WASD / Arrows to move · Space to jump · Drag mouse to look · R to respawn
          </div>
        )}

        {/* Collapsible Bottom Studio Dock (no backdrop-blur over WebGL) */}
        {mode === 'build' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(980px,95vw)] pointer-events-none">
            <button
              type="button"
              onClick={() => setDockOpen((o) => !o)}
              className="pointer-events-auto mb-1.5 px-3 py-1 rounded-lg bg-white/95 border border-[#E2E6EC] text-xs font-medium text-[#334155] hover:text-[#111827] flex items-center gap-1 shadow-sm whitespace-nowrap"
            >
              {dockOpen ? (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  Hide Controls
                </>
              ) : (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  Show Controls
                </>
              )}
            </button>

            {dockOpen && (
              <div className="pointer-events-auto w-full bg-white/95 border border-[#E2E6EC] rounded-2xl shadow-lg p-3 flex flex-col gap-2.5">
                {/* Row 1: Tool Mode + Part Palette */}
                <div className="flex items-center gap-2 overflow-x-auto dock-scroll pb-0.5">
                  <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => setToolMode('select')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        toolMode === 'select'
                          ? 'bg-white text-[#111827] shadow-sm'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      <MousePointer2 className="w-3.5 h-3.5" />
                      Select
                    </button>
                    <button
                      type="button"
                      onClick={() => setToolMode('place')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        toolMode === 'place'
                          ? 'bg-[#1D4ED8] text-white shadow-sm'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      <PlusSquare className="w-3.5 h-3.5" />
                      Place
                    </button>
                    <button
                      type="button"
                      onClick={() => setToolMode('erase')}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1 whitespace-nowrap transition-colors ${
                        toolMode === 'erase'
                          ? 'bg-[#DC2626] text-white shadow-sm'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Erase
                    </button>
                  </div>

                  <span className="h-6 w-px bg-[#E2E6EC] shrink-0" />

                  <div className="flex items-center gap-1 shrink-0">
                    {BLOCK_TOOLS.map((tool) => {
                      const active = toolMode === 'place' && activeBlockType === tool.type;
                      return (
                        <button
                          key={tool.type}
                          type="button"
                          title={tool.description}
                          onClick={() => {
                            setToolMode('place');
                            setActiveBlockType(tool.type);
                            setActiveColor(tool.defaultColor);
                          }}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border ${
                            active
                              ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                              : 'bg-white border-[#E2E6EC] text-[#334155] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          {tool.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 2: Color Swatches + Elevation + Sky + Selected Block Inspector */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9]">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-medium text-[#64748B] mr-0.5">Color</span>
                    {BRICK_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Color ${hex}`}
                        onClick={() => {
                          setActiveColor(hex);
                          if (selectedBlock) {
                            updateSelectedBlock({ color: hex });
                          }
                        }}
                        className={`w-5 h-5 rounded-md border transition-transform ${
                          (selectedBlock ? selectedBlock.color : activeColor) === hex
                            ? 'border-[#111827] scale-110 ring-2 ring-[#1D4ED8]/30'
                            : 'border-[#CBD5E1] hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>

                  {selectedBlock ? (
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-[#64748B] font-medium capitalize">
                        {selectedBlock.type}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlock({ rotY: (selectedBlock.rotY + 90) % 360 })
                        }
                        className="px-2 py-1 rounded-md border border-[#E2E6EC] hover:bg-[#F1F5F9] flex items-center gap-1 whitespace-nowrap"
                      >
                        <RotateCw className="w-3 h-3" />
                        90°
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlock({ y: Number((selectedBlock.y + 1).toFixed(1)) })
                        }
                        className="px-2 py-1 rounded-md border border-[#E2E6EC] hover:bg-[#F1F5F9] whitespace-nowrap"
                      >
                        Up
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlock({ y: Number((selectedBlock.y - 1).toFixed(1)) })
                        }
                        className="px-2 py-1 rounded-md border border-[#E2E6EC] hover:bg-[#F1F5F9] whitespace-nowrap"
                      >
                        Down
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedBlock({
                            sx: Math.min(24, Number((selectedBlock.sx + 2).toFixed(1))),
                            sz: Math.min(24, Number((selectedBlock.sz + 2).toFixed(1))),
                          })
                        }
                        className="px-2 py-1 rounded-md border border-[#E2E6EC] hover:bg-[#F1F5F9] whitespace-nowrap"
                      >
                        Wider
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEraseBlock(selectedBlock.id)}
                        className="px-2 py-1 rounded-md border border-[#FECACA] text-[#DC2626] hover:bg-[#FEF2F2] flex items-center gap-1 whitespace-nowrap"
                      >
                        <Trash2 className="w-3 h-3" />
                        Delete
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[#64748B]">Level</span>
                        <button
                          type="button"
                          onClick={() => setBuildElevation((y) => Math.max(-6, y - 2))}
                          className="w-6 h-6 rounded border border-[#E2E6EC] hover:bg-[#F1F5F9] font-mono"
                        >
                          −
                        </button>
                        <span className="font-mono w-6 text-center tabular-nums">
                          {buildElevation}
                        </span>
                        <button
                          type="button"
                          onClick={() => setBuildElevation((y) => Math.min(30, y + 2))}
                          className="w-6 h-6 rounded border border-[#E2E6EC] hover:bg-[#F1F5F9] font-mono"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[#64748B]">Sky</span>
                        <select
                          aria-label="Sky theme"
                          value={skyTheme}
                          onChange={(e) => setSkyTheme(e.target.value as SkyTheme)}
                          className="border border-[#E2E6EC] rounded-md px-2 py-1 text-xs bg-white text-[#111827] outline-none focus:border-[#1D4ED8]"
                        >
                          {Object.values(SKY_THEMES).map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Launch / Publish Modal */}
      {publishOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E6EC] w-full max-w-xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#E2E6EC]">
              <h2 className="font-display text-xl font-bold text-[#111827]">
                {launchedGame ? 'Your game is live' : 'Launch your game'}
              </h2>
              <button
                type="button"
                onClick={() => setPublishOpen(false)}
                className="p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {launchedGame ? (
              <div className="p-6">
                <div className="aspect-[16/9] rounded-xl overflow-hidden border border-[#E2E6EC] mb-4">
                  <GameCover preset={launchedGame.coverPreset} alt={launchedGame.title} />
                </div>
                <h3 className="font-display text-2xl font-bold text-[#111827]">
                  {launchedGame.title}
                </h3>
                <p className="text-sm text-[#64748B] mt-1">
                  Published to the public Brickyard catalog with {launchedGame.blocks.length} blocks. Anyone can discover and play it right now.
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => onPlayPublished(launchedGame)}
                    className="flex-1 py-2.5 px-5 rounded-lg bg-[#059669] text-white font-semibold text-sm hover:bg-[#047857] flex items-center justify-center gap-2 transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Play Live Game
                  </button>
                  <button
                    type="button"
                    onClick={onExit}
                    className="py-2.5 px-5 rounded-lg border border-[#E2E6EC] text-[#111827] font-semibold text-sm hover:bg-[#F8FAFC] transition-colors"
                  >
                    Back to Catalog
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Game Title
                  </label>
                  <input
                    type="text"
                    value={title}
                    maxLength={TITLE_MAX}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Sky Bridge Escape"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    maxLength={DESC_MAX}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Tell players how to beat your course."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-sm focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 outline-none resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Genre
                    </label>
                    <select
                      value={genre}
                      onChange={(e) => setGenre(e.target.value as GameGenre)}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:border-[#1D4ED8] outline-none"
                    >
                      {GENRE_OPTIONS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#334155] mb-1">
                      Sky Atmosphere
                    </label>
                    <select
                      value={skyTheme}
                      onChange={(e) => setSkyTheme(e.target.value as SkyTheme)}
                      className="w-full px-3 py-2.5 rounded-lg border border-[#CBD5E1] text-sm bg-white focus:border-[#1D4ED8] outline-none"
                    >
                      {Object.values(SKY_THEMES).map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#334155] mb-1.5">
                    Cover Thumbnail
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {COVER_PRESET_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setCoverPreset(opt.id)}
                        className={`rounded-lg overflow-hidden border-2 aspect-[4/3] transition-all ${
                          coverPreset === opt.id
                            ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25'
                            : 'border-transparent hover:border-[#CBD5E1]'
                        }`}
                        title={opt.label}
                      >
                        <GameCover preset={opt.id} alt={opt.label} />
                      </button>
                    ))}
                  </div>
                </div>

                {saveError && (
                  <p className="text-xs font-medium text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                    {saveError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#F1F5F9]">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveOrLaunch('draft')}
                    className="px-4 py-2.5 rounded-lg border border-[#CBD5E1] text-sm font-semibold text-[#334155] hover:bg-[#F8FAFC] flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => handleSaveOrLaunch('published')}
                    className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Rocket className="w-4 h-4" />
                    {saving ? 'Launching…' : 'Launch Publicly'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
