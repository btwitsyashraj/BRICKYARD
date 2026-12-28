import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  Globe,
  Hammer,
  LogOut,
  Pencil,
  Play,
  Plus,
  Rocket,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  auth,
  googleProvider,
  testConnection,
} from './lib/firebase';
import {
  deleteGameFromCloud,
  ensureUserProfile,
  fetchMyGames,
  fetchPublishedGames,
  hasUserLikedGame,
  recordGamePlay,
  saveGameToCloud,
  toggleGameLike,
  toggleGameStatus,
} from './lib/gamesService';
import {
  OFFICIAL_GAMES,
  STUDIO_TEMPLATES,
  StudioTemplate,
  cloneBlocks,
} from './data/presets';
import {
  CoverPreset,
  GENRE_OPTIONS,
  GameDocument,
  GameGenre,
  GameStatus,
  HERO_BANNER_IMAGE,
  SkyTheme,
  UserProfile,
  WorldBlock,
  formatCompactCount,
  formatGenreLabel,
} from './types/game';
import { GameCard } from './components/GameCard';
import { GameCover } from './components/GameCover';
import { StudioView } from './components/StudioView';
import { GamePlayerView } from './components/GamePlayerView';
import { ErrorBoundary } from './components/ErrorBoundary';

type TabView = 'discover' | 'templates' | 'my-games';

function makeDraftFromTemplate(tpl: StudioTemplate, creatorName: string): GameDocument {
  return {
    id: `draft-${tpl.id}`,
    title: tpl.id === 'tpl-blank' ? 'Untitled World' : `${tpl.name} Remix`,
    description: tpl.summary,
    genre: tpl.genre,
    skyTheme: tpl.skyTheme,
    coverPreset: tpl.coverPreset,
    status: 'draft',
    creatorId: auth.currentUser?.uid || 'local-creator',
    creatorName,
    blocks: cloneBlocks(tpl.blocks),
    playsCount: 0,
    likesCount: 0,
    isOfficial: true,
  };
}

function BrickyardApp() {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [tab, setTab] = useState<TabView>('discover');
  const [genreFilter, setGenreFilter] = useState<'all' | GameGenre>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [communityGames, setCommunityGames] = useState<GameDocument[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  const [myGames, setMyGames] = useState<GameDocument[]>([]);
  const [myGamesLoading, setMyGamesLoading] = useState(false);

  const [studioGame, setStudioGame] = useState<GameDocument | null>(null);
  const [playingGame, setPlayingGame] = useState<GameDocument | null>(null);
  const [likedMap, setLikedMap] = useState<Record<string, boolean>>({});
  const [likeDeltaMap, setLikeDeltaMap] = useState<Record<string, number>>({});

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingActionToast, setPendingActionToast] = useState<string | null>(null);

  const flashNotice = useCallback((msg: string) => {
    setPendingActionToast(msg);
    window.setTimeout(() => setPendingActionToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  // Boot Firestore connection check & auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        try {
          const prof = await ensureUserProfile({
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
          });
          setProfile(prof);
        } catch (err) {
          console.error('Profile sync error:', err);
        }
      } else {
        setProfile(null);
        setMyGames([]);
      }
    });
    return unsub;
  }, []);

  // Load published community games
  const loadPublished = useCallback(async () => {
    setCatalogLoading(true);
    setCatalogError(null);
    try {
      const list = await fetchPublishedGames();
      setCommunityGames(list);
    } catch (err) {
      console.error('Failed to load community games:', err);
      setCatalogError('Could not load community games right now. Showing featured worlds.');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPublished();
  }, [loadPublished]);

  // Load creator's own games when signed in
  const loadMine = useCallback(async (uid: string) => {
    setMyGamesLoading(true);
    try {
      const list = await fetchMyGames(uid);
      setMyGames(list);
    } catch (err) {
      console.error('Failed to load user games:', err);
    } finally {
      setMyGamesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authReady && firebaseUser) {
      loadMine(firebaseUser.uid);
    }
  }, [authReady, firebaseUser, loadMine]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      flashNotice('Signed in! You can now save and launch games publicly.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in failed.';
      if (msg.includes('popup-closed')) {
        setAuthError('Sign-in popup was closed before completing.');
      } else if (msg.includes('popup-blocked')) {
        setAuthError('Popup was blocked by your browser. Please allow popups and try again.');
      } else {
        setAuthError('Could not sign in with Google right now. Please try again.');
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    flashNotice('Signed out.');
  };

  // Combine community games + official starter games
  const allCatalogGames = useMemo(() => {
    const merged = [...communityGames, ...OFFICIAL_GAMES];
    const seen = new Set<string>();
    return merged.filter((g) => {
      if (seen.has(g.id)) return false;
      seen.add(g.id);
      return true;
    });
  }, [communityGames]);

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCatalogGames.filter((g) => {
      if (genreFilter !== 'all' && g.genre !== genreFilter) return false;
      if (q) {
        return (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          g.creatorName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [allCatalogGames, genreFilter, searchQuery]);

  const openStudioBlank = () => {
    const blank = STUDIO_TEMPLATES[0];
    setStudioGame(makeDraftFromTemplate(blank, profile?.displayName || 'Builder'));
  };

  const openStudioFromTemplate = (tpl: StudioTemplate) => {
    setStudioGame(makeDraftFromTemplate(tpl, profile?.displayName || 'Builder'));
  };

  const openStudioRemix = (game: GameDocument) => {
    setPlayingGame(null);
    if (firebaseUser && !game.isOfficial && game.creatorId === firebaseUser.uid) {
      setStudioGame({ ...game, blocks: cloneBlocks(game.blocks) });
    } else {
      setStudioGame({
        ...game,
        id: `remix-${game.id}`,
        title: `${game.title} Remix`.slice(0, 60),
        status: 'draft',
        isOfficial: true,
        blocks: cloneBlocks(game.blocks),
      });
    }
  };

  const handleLaunchPlay = async (game: GameDocument) => {
    setStudioGame(null);
    setPlayingGame(game);
    if (firebaseUser && !game.isOfficial) {
      recordGamePlay(game.id);
      const isLiked = await hasUserLikedGame(game.id, firebaseUser.uid);
      setLikedMap((prev) => ({ ...prev, [game.id]: isLiked }));
    }
  };

  const handleSaveFromStudio = async (payload: {
    id?: string;
    title: string;
    description: string;
    genre: GameGenre;
    skyTheme: SkyTheme;
    coverPreset: CoverPreset;
    status: GameStatus;
    blocks: WorldBlock[];
  }): Promise<GameDocument | null> => {
    if (!firebaseUser) {
      setAuthModalOpen(true);
      throw new Error('Sign in with Google to save or launch your game.');
    }
    const saved = await saveGameToCloud({
      ...payload,
      creatorName: profile?.displayName || firebaseUser.displayName || 'Builder',
    });
    await Promise.all([loadPublished(), loadMine(firebaseUser.uid)]);
    return saved;
  };

  const handleToggleLike = async () => {
    if (!playingGame) return;
    if (!firebaseUser && !playingGame.isOfficial) {
      setAuthModalOpen(true);
      return;
    }
    const current = Boolean(likedMap[playingGame.id]);
    try {
      const next = await toggleGameLike(playingGame.id, current);
      setLikedMap((prev) => ({ ...prev, [playingGame.id]: next }));
      setLikeDeltaMap((prev) => ({
        ...prev,
        [playingGame.id]: (prev[playingGame.id] || 0) + (next ? 1 : -1),
      }));
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Could not update like.');
    }
  };

  const handleDeleteMyGame = async (game: GameDocument) => {
    try {
      await deleteGameFromCloud(game.id);
      setMyGames((prev) => prev.filter((g) => g.id !== game.id));
      setCommunityGames((prev) => prev.filter((g) => g.id !== game.id));
      flashNotice(`Deleted "${game.title}".`);
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Could not delete game.');
    }
  };

  const handleFlipPublish = async (game: GameDocument) => {
    const nextStatus: GameStatus = game.status === 'published' ? 'draft' : 'published';
    try {
      await toggleGameStatus(game.id, nextStatus);
      if (firebaseUser) await Promise.all([loadMine(firebaseUser.uid), loadPublished()]);
      flashNotice(nextStatus === 'published' ? `"${game.title}" is now live.` : `"${game.title}" moved to drafts.`);
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Could not update status.');
    }
  };

  const userFirstName = profile?.displayName?.split(' ')[0] || 'Account';

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F9] text-[#111827]">
      {/* Strictly 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 border-b border-[#E2E6EC]">
        <div className="max-w-[1200px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setTab('discover')}
            className="font-display font-bold text-xl tracking-tight text-[#111827] whitespace-nowrap shrink-0"
          >
            Brickyard
          </button>

          {/* Zone 2: Clean single-line text nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#475569]">
            <button
              type="button"
              onClick={() => setTab('discover')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                tab === 'discover'
                  ? 'border-[#1D4ED8] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => setTab('templates')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                tab === 'templates'
                  ? 'border-[#1D4ED8] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              Templates
            </button>
            <button
              type="button"
              onClick={openStudioBlank}
              className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-[#111827] transition-colors"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => setTab('my-games')}
              className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                tab === 'my-games'
                  ? 'border-[#1D4ED8] text-[#111827]'
                  : 'border-transparent hover:text-[#111827]'
              }`}
            >
              My Games
            </button>
            {firebaseUser ? (
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-[#111827] flex items-center gap-1.5 transition-colors"
              >
                <span>{userFirstName}</span>
                <LogOut className="w-3.5 h-3.5 text-[#64748B]" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthError(null);
                  setAuthModalOpen(true);
                }}
                className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-[#111827] transition-colors"
              >
                Sign in
              </button>
            )}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={openStudioBlank}
            className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Game</span>
          </button>
        </div>

        {/* Mobile Secondary Tab Bar (compact single row) */}
        <div className="md:hidden border-t border-[#F1F5F9] px-4 flex items-center gap-4 overflow-x-auto text-xs font-medium text-[#475569] h-10">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`whitespace-nowrap shrink-0 py-2 border-b-2 ${
              tab === 'discover' ? 'border-[#1D4ED8] text-[#111827]' : 'border-transparent'
            }`}
          >
            Discover
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`whitespace-nowrap shrink-0 py-2 border-b-2 ${
              tab === 'templates' ? 'border-[#1D4ED8] text-[#111827]' : 'border-transparent'
            }`}
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => setTab('my-games')}
            className={`whitespace-nowrap shrink-0 py-2 border-b-2 ${
              tab === 'my-games' ? 'border-[#1D4ED8] text-[#111827]' : 'border-transparent'
            }`}
          >
            My Games
          </button>
          <button
            type="button"
            onClick={() => (firebaseUser ? handleSignOut() : setAuthModalOpen(true))}
            className="ml-auto whitespace-nowrap shrink-0 py-2 text-[#1D4ED8]"
          >
            {firebaseUser ? 'Sign out' : 'Sign in'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {pendingActionToast && (
          <div className="mb-6 px-4 py-2.5 rounded-lg bg-[#0F172A] text-white text-sm font-medium inline-flex items-center gap-2">
            {pendingActionToast}
          </div>
        )}

        {tab === 'discover' && (
          <div className="space-y-12">
            {/* Hero Split (balanced items-stretch) */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-5 bg-white border border-[#E2E6EC] rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-[#1D4ED8] mb-3">
                    3D Game Builder &amp; Arcade
                  </p>
                  <h1
                    className="font-display font-bold text-[#111827] leading-[1.08] tracking-tight"
                    style={{
                      fontSize: 'clamp(2rem, 3.6vw, 3.1rem)',
                      textWrap: 'balance',
                    }}
                  >
                    Build a 3D world. Launch it in minutes.
                  </h1>
                  <p className="text-[15px] text-[#475569] leading-relaxed mt-4 max-w-[44ch]">
                    Place platforms, bounce pads, lava traps, coins, and finish portals in a live 3D studio. Playtest instantly, then publish straight to the catalog.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-8">
                  <button
                    type="button"
                    onClick={openStudioBlank}
                    className="px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Hammer className="w-4 h-4" />
                    Open Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLaunchPlay(OFFICIAL_GAMES[0])}
                    className="px-5 py-2.5 rounded-lg bg-[#059669] text-white text-sm font-semibold hover:bg-[#047857] flex items-center gap-2 whitespace-nowrap transition-colors"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    Play Skyline Obby
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchPlay(OFFICIAL_GAMES[0])}
                className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#E2E6EC] min-h-[280px] lg:min-h-[380px] group text-left block focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <img
                  src={HERO_BANNER_IMAGE}
                  alt="Skyline Obby floating toy-brick islands"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover lg:h-full transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent flex flex-col justify-end p-6 sm:p-7">
                  <p className="text-xs text-white/85 mb-1">
                    Featured world · {OFFICIAL_GAMES[0].blocks.length} blocks ·{' '}
                    <span className="tabular-nums">
                      {formatCompactCount(OFFICIAL_GAMES[0].playsCount)} plays
                    </span>
                  </p>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                        {OFFICIAL_GAMES[0].title}
                      </h2>
                      <p className="text-sm text-white/85 mt-1 max-w-md hidden sm:block">
                        {OFFICIAL_GAMES[0].description}
                      </p>
                    </div>
                    <span className="px-4 py-2 rounded-lg bg-[#059669] text-white text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                      Play
                    </span>
                  </div>
                </div>
              </button>
            </section>

            {/* Filter Toolbar + Playable Catalog */}
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-1 p-1 bg-[#E9EDF2] rounded-xl overflow-x-auto">
                  <button
                    type="button"
                    onClick={() => setGenreFilter('all')}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                      genreFilter === 'all'
                        ? 'bg-white text-[#111827] shadow-sm'
                        : 'text-[#475569] hover:text-[#111827]'
                    }`}
                  >
                    All Worlds
                  </button>
                  {GENRE_OPTIONS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setGenreFilter(g.id)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                        genreFilter === g.id
                          ? 'bg-white text-[#111827] shadow-sm'
                          : 'text-[#475569] hover:text-[#111827]'
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search games or creators"
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#E2E6EC] text-sm text-[#111827] placeholder:text-[#94A3B8] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              </div>

              {catalogError && (
                <p className="text-xs text-[#92400E] bg-[#FEF3C7] border border-[#FDE68A] px-3.5 py-2 rounded-lg">
                  {catalogError}
                </p>
              )}

              {catalogLoading && communityGames.length === 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden animate-pulse"
                    >
                      <div className="aspect-[4/3] bg-[#E2E8F0]" />
                      <div className="p-4 space-y-2">
                        <div className="h-4 bg-[#E2E8F0] rounded w-2/3" />
                        <div className="h-3 bg-[#F1F5F9] rounded w-1/2" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredGames.length === 0 ? (
                <div className="bg-white border border-[#E2E6EC] rounded-2xl p-12 text-center">
                  <p className="font-display text-lg font-semibold text-[#111827]">
                    No games match your filter
                  </p>
                  <p className="text-sm text-[#64748B] mt-1">
                    Try another category, or build your own world in Studio.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setGenreFilter('all');
                      setSearchQuery('');
                    }}
                    className="mt-4 px-4 py-2 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-[#111827] hover:bg-[#F8FAFC]"
                  >
                    Clear filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredGames.map((game) => (
                    <GameCard
                      key={game.id}
                      game={game}
                      onPlay={handleLaunchPlay}
                      onRemix={openStudioRemix}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'templates' && (
          <section className="space-y-6">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
                Starter Templates
              </h1>
              <p className="text-sm text-[#64748B] mt-1">
                Pick a base world to open straight inside Brickyard Studio. Customize blocks, test physics, and launch publicly.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {STUDIO_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#E2E8F0]">
                    <GameCover preset={tpl.coverPreset} alt={tpl.name} />
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <h2 className="font-display text-lg font-semibold text-[#111827]">
                      {tpl.name}
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                      {formatGenreLabel(tpl.genre)} · {tpl.blocks.length} starter blocks
                    </p>
                    <p className="text-sm text-[#475569] mt-2 leading-relaxed flex-1">
                      {tpl.summary}
                    </p>
                    <button
                      type="button"
                      onClick={() => openStudioFromTemplate(tpl)}
                      className="mt-4 w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Hammer className="w-4 h-4" />
                      Start Building
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'my-games' && (
          <section className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold text-[#111827] tracking-tight">
                  My Games
                </h1>
                <p className="text-sm text-[#64748B] mt-1">
                  Manage your saved drafts and launched public worlds.
                </p>
              </div>
              <button
                type="button"
                onClick={openStudioBlank}
                className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                New Game
              </button>
            </div>

            {!authReady ? (
              <div className="bg-white border border-[#E2E6EC] rounded-2xl p-12 text-center text-sm text-[#64748B]">
                Checking account status…
              </div>
            ) : !firebaseUser ? (
              <div className="bg-white border border-[#E2E6EC] rounded-2xl p-12 text-center max-w-lg mx-auto">
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  Sign in to save and launch games
                </h2>
                <p className="text-sm text-[#64748B] mt-2">
                  Your creations sync directly to your Brickyard account so you can update levels, keep drafts private, and publish live for everyone to play.
                </p>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  className="mt-6 px-5 py-2.5 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors"
                >
                  Continue with Google
                </button>
              </div>
            ) : myGamesLoading ? (
              <div className="bg-white border border-[#E2E6EC] rounded-2xl p-12 text-center text-sm text-[#64748B]">
                Loading your worlds…
              </div>
            ) : myGames.length === 0 ? (
              <div className="bg-white border border-[#E2E6EC] rounded-2xl p-12 text-center">
                <h2 className="font-display text-xl font-bold text-[#111827]">
                  No worlds created yet
                </h2>
                <p className="text-sm text-[#64748B] mt-1">
                  Open Studio or pick a template to build your first playable 3D game.
                </p>
                <div className="flex items-center justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={openStudioBlank}
                    className="px-4 py-2 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF]"
                  >
                    Open Studio
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('templates')}
                    className="px-4 py-2 rounded-lg border border-[#E2E6EC] text-sm font-semibold text-[#111827] hover:bg-[#F8FAFC]"
                  >
                    Browse Templates
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {myGames.map((game) => (
                  <div
                    key={game.id}
                    className="bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden flex flex-col sm:flex-row"
                  >
                    <div className="sm:w-44 aspect-[4/3] sm:aspect-auto shrink-0 overflow-hidden bg-[#E2E8F0]">
                      <GameCover preset={game.coverPreset} alt={game.title} />
                    </div>
                    <div className="p-4 flex-1 flex flex-col min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-display font-semibold text-base text-[#111827] truncate">
                          {game.title}
                        </h3>
                        <span className="text-xs font-medium text-[#475569] shrink-0">
                          {game.status === 'published' ? 'Live' : 'Draft'}
                        </span>
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5 tabular-nums">
                        {formatGenreLabel(game.genre)} · {game.blocks.length} blocks ·{' '}
                        {formatCompactCount(game.playsCount)} plays ·{' '}
                        {formatCompactCount(game.likesCount)} likes
                      </p>

                      <div className="mt-auto pt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleLaunchPlay(game)}
                          className="px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() => setStudioGame({ ...game, blocks: cloneBlocks(game.blocks) })}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-[#334155] hover:bg-[#F8FAFC] flex items-center gap-1"
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleFlipPublish(game)}
                          className="px-3 py-1.5 rounded-lg border border-[#E2E6EC] text-xs font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] flex items-center gap-1"
                        >
                          {game.status === 'published' ? (
                            <>
                              <Globe className="w-3 h-3" />
                              Unpublish
                            </>
                          ) : (
                            <>
                              <Rocket className="w-3 h-3" />
                              Launch
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMyGame(game)}
                          title="Delete game"
                          className="ml-auto p-1.5 rounded-lg text-[#94A3B8] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E2E6EC] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[#64748B]">
          <span>Brickyard · Create, playtest, and launch 3D worlds</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setTab('discover')}
              className="hover:text-[#111827] transition-colors"
            >
              Discover
            </button>
            <button
              type="button"
              onClick={() => setTab('templates')}
              className="hover:text-[#111827] transition-colors"
            >
              Templates
            </button>
            <button
              type="button"
              onClick={openStudioBlank}
              className="hover:text-[#111827] transition-colors"
            >
              Studio
            </button>
          </div>
        </div>
      </footer>

      {/* Google Sign-In Dialog */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#E2E6EC] w-full max-w-sm p-6 shadow-2xl relative">
            <button
              type="button"
              onClick={() => setAuthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-[#64748B] hover:bg-[#F1F5F9]"
            >
              <X className="w-4 h-4" />
            </button>
            <h2 className="font-display text-xl font-bold text-[#111827]">
              Sign in to Brickyard
            </h2>
            <p className="text-sm text-[#64748B] mt-2">
              Use your Google account to save studio drafts, like community worlds, and launch your own games publicly.
            </p>
            {authError && (
              <p className="mt-3 text-xs text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2">
                {authError}
              </p>
            )}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="mt-5 w-full py-2.5 px-4 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-[#1E40AF] transition-colors"
            >
              Continue with Google
            </button>
          </div>
        </div>
      )}

      {/* Full-Viewport 3D Studio Overlay */}
      {studioGame && (
        <StudioView
          initialGame={studioGame}
          onExit={() => setStudioGame(null)}
          onSave={handleSaveFromStudio}
          onPlayPublished={(published) => handleLaunchPlay(published)}
        />
      )}

      {/* Full-Viewport Playable 3D Game Player */}
      {playingGame && (
        <GamePlayerView
          game={playingGame}
          liked={Boolean(likedMap[playingGame.id])}
          likesCount={playingGame.likesCount + (likeDeltaMap[playingGame.id] || 0)}
          onBack={() => setPlayingGame(null)}
          onToggleLike={handleToggleLike}
          onRemix={openStudioRemix}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrickyardApp />
    </ErrorBoundary>
  );
}
