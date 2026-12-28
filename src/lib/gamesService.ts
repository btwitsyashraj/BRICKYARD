import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BLOCK_LIMIT,
  CoverPreset,
  DESC_MAX,
  GameDocument,
  GameGenre,
  GameStatus,
  HEX_COLOR_PATTERN,
  ID_PATTERN,
  SkyTheme,
  TITLE_MAX,
  TITLE_MIN,
  UserProfile,
  WorldBlock,
} from '../types/game';
import { auth, db, handleFirestoreError, OperationType } from './firebase';

const VALID_TYPES = new Set([
  'platform',
  'ramp',
  'bounce',
  'lava',
  'checkpoint',
  'coin',
  'tree',
  'arch',
  'spawn',
  'goal',
]);

function clamp(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Number(n.toFixed(2))));
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  return cleaned || `id_${Date.now()}`;
}

export function sanitizeBlocks(blocks: WorldBlock[]): WorldBlock[] {
  return blocks.slice(0, BLOCK_LIMIT).map((b, idx) => {
    const safeType = VALID_TYPES.has(b.type) ? b.type : 'platform';
    const safeColor = HEX_COLOR_PATTERN.test(b.color) ? b.color : '#3B82F6';
    return {
      id: sanitizeId(b.id || `b_${idx}`),
      type: safeType,
      x: clamp(b.x, -120, 120),
      y: clamp(b.y, -20, 120),
      z: clamp(b.z, -120, 120),
      sx: clamp(b.sx, 0.4, 40),
      sy: clamp(b.sy, 0.2, 30),
      sz: clamp(b.sz, 0.4, 40),
      rotY: clamp(b.rotY, -360, 360),
      color: safeColor,
    };
  });
}

function normalizeGameDoc(id: string, data: Record<string, unknown>): GameDocument {
  return {
    id,
    title: String(data.title ?? 'Untitled World'),
    description: String(data.description ?? ''),
    genre: (['obby', 'arena', 'adventure', 'sandbox'].includes(String(data.genre))
      ? data.genre
      : 'obby') as GameGenre,
    skyTheme: (['daylight', 'sunset', 'alpine', 'mint'].includes(String(data.skyTheme))
      ? data.skyTheme
      : 'daylight') as SkyTheme,
    coverPreset: (['skyline', 'lava', 'sprint', 'castle', 'sunset', 'blueprint'].includes(
      String(data.coverPreset),
    )
      ? data.coverPreset
      : 'blueprint') as CoverPreset,
    status: data.status === 'published' ? 'published' : 'draft',
    creatorId: String(data.creatorId ?? ''),
    creatorName: String(data.creatorName ?? 'Creator'),
    blocks: Array.isArray(data.blocks) ? (data.blocks as WorldBlock[]) : [],
    playsCount: typeof data.playsCount === 'number' ? data.playsCount : 0,
    likesCount: typeof data.likesCount === 'number' ? data.likesCount : 0,
    createdAt: data.createdAt ? String(data.createdAt) : null,
    updatedAt: data.updatedAt ? String(data.updatedAt) : null,
  };
}

const AVATAR_COLORS = ['#1D4ED8', '#059669', '#D97706', '#DC2626', '#7C3AED', '#0891B2'];

export async function ensureUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
}): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const safeName = (user.displayName || user.email?.split('@')[0] || 'Builder').trim().slice(0, 60);
  const colorIdx = user.uid.charCodeAt(0) % AVATAR_COLORS.length;
  const fallbackColor = AVATAR_COLORS[colorIdx];

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const existing = snap.data();
      return {
        uid: user.uid,
        displayName: String(existing.displayName || safeName),
        email: existing.email ? String(existing.email) : user.email ?? undefined,
        avatarColor: HEX_COLOR_PATTERN.test(String(existing.avatarColor))
          ? String(existing.avatarColor)
          : fallbackColor,
      };
    }

    const payload: Record<string, unknown> = {
      uid: user.uid,
      displayName: safeName,
      avatarColor: fallbackColor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.email) {
      payload.email = user.email.slice(0, 160);
    }

    await setDoc(ref, payload);
    return {
      uid: user.uid,
      displayName: safeName,
      email: user.email ?? undefined,
      avatarColor: fallbackColor,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublishedGames(): Promise<GameDocument[]> {
  const path = 'games';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeGameDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchMyGames(uid: string): Promise<GameDocument[]> {
  const path = 'games';
  try {
    const q = query(collection(db, path), where('creatorId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => normalizeGameDoc(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface SaveGameInput {
  id?: string;
  title: string;
  description: string;
  genre: GameGenre;
  skyTheme: SkyTheme;
  coverPreset: CoverPreset;
  status: GameStatus;
  blocks: WorldBlock[];
  creatorName: string;
}

export async function saveGameToCloud(input: SaveGameInput): Promise<GameDocument> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to save or launch your game.');
  }

  const trimmedTitle = input.title.trim().slice(0, TITLE_MAX);
  if (trimmedTitle.length < TITLE_MIN) {
    throw new Error(`Game title must be at least ${TITLE_MIN} characters.`);
  }
  const trimmedDesc = input.description.trim().slice(0, DESC_MAX);
  const safeBlocks = sanitizeBlocks(input.blocks);
  const safeCreatorName = input.creatorName.trim().slice(0, 60) || 'Builder';

  const isExisting = Boolean(
    input.id && ID_PATTERN.test(input.id) && !input.id.startsWith('official-'),
  );
  const gameId = isExisting
    ? input.id!
    : `game_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

  const path = `games/${gameId}`;
  const ref = doc(db, 'games', gameId);

  try {
    let existsMine = false;
    if (isExisting) {
      const snap = await getDoc(ref);
      existsMine = snap.exists() && snap.data().creatorId === user.uid;
    }

    if (existsMine) {
      await updateDoc(ref, {
        title: trimmedTitle,
        description: trimmedDesc,
        genre: input.genre,
        skyTheme: input.skyTheme,
        coverPreset: input.coverPreset,
        status: input.status,
        creatorName: safeCreatorName,
        blocks: safeBlocks,
        updatedAt: serverTimestamp(),
      });
      const updated = await getDoc(ref);
      return normalizeGameDoc(updated.id, updated.data() || {});
    }

    const newId =
      isExisting && !existsMine
        ? `game_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`
        : gameId;
    const newRef = doc(db, 'games', newId);
    const payload = {
      id: newId,
      title: trimmedTitle,
      description: trimmedDesc,
      genre: input.genre,
      skyTheme: input.skyTheme,
      coverPreset: input.coverPreset,
      status: input.status,
      creatorId: user.uid,
      creatorName: safeCreatorName,
      blocks: safeBlocks,
      playsCount: 0,
      likesCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(newRef, payload);
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteGameFromCloud(gameId: string): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await deleteDoc(doc(db, 'games', gameId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleGameStatus(
  gameId: string,
  nextStatus: GameStatus,
): Promise<void> {
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function recordGamePlay(gameId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || gameId.startsWith('official-')) return;
  const path = `games/${gameId}`;
  try {
    await updateDoc(doc(db, 'games', gameId), {
      playsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Could not increment play count:', error);
  }
}

export async function hasUserLikedGame(gameId: string, uid: string): Promise<boolean> {
  if (gameId.startsWith('official-')) return false;
  const path = `games/${gameId}/likes/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'games', gameId, 'likes', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function toggleGameLike(
  gameId: string,
  currentlyLiked: boolean,
): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google to like games.');
  }
  if (gameId.startsWith('official-')) {
    return !currentlyLiked;
  }

  const gameRef = doc(db, 'games', gameId);
  const likeRef = doc(db, 'games', gameId, 'likes', user.uid);
  const batch = writeBatch(db);

  try {
    if (currentlyLiked) {
      batch.delete(likeRef);
      batch.update(gameRef, {
        likesCount: increment(-1),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(likeRef, {
        userId: user.uid,
        gameId,
        createdAt: serverTimestamp(),
      });
      batch.update(gameRef, {
        likesCount: increment(1),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return !currentlyLiked;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `games/${gameId}/likes/${user.uid}`);
  }
}
