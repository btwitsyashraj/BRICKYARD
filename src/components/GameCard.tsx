import { Heart, Play } from 'lucide-react';
import {
  GameDocument,
  formatCompactCount,
  formatGenreLabel,
} from '../types/game';
import { GameCover } from './GameCover';

interface GameCardProps {
  game: GameDocument;
  onPlay: (game: GameDocument) => void;
  onRemix: (game: GameDocument) => void;
}

export function GameCard({ game, onPlay, onRemix }: GameCardProps) {
  return (
    <article className="group bg-white border border-[#E2E6EC] rounded-2xl overflow-hidden flex flex-col transition-transform duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md">
      <button
        type="button"
        onClick={() => onPlay(game)}
        className="relative aspect-[4/3] w-full overflow-hidden bg-[#E2E8F0] text-left block focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
      >
        <GameCover
          preset={game.coverPreset}
          alt={game.title}
          className="transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-end justify-end p-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#059669] text-white text-xs font-semibold shadow-sm">
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </span>
        </div>
      </button>

      <div className="p-4 flex flex-col flex-1 gap-2">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="text-left font-display font-semibold text-base text-[#111827] hover:text-[#1D4ED8] transition-colors leading-snug line-clamp-1"
          >
            {game.title}
          </button>
          <span className="inline-flex items-center gap-1 text-xs text-[#64748B] shrink-0 tabular-nums pt-0.5">
            <Heart className="w-3.5 h-3.5 text-[#E11D48]" />
            {formatCompactCount(game.likesCount)}
          </span>
        </div>

        <p className="text-xs text-[#64748B] truncate">
          {formatGenreLabel(game.genre)}
          <span aria-hidden="true" className="mx-1.5">·</span>
          By {game.creatorName}
          <span aria-hidden="true" className="mx-1.5">·</span>
          <span className="tabular-nums">{formatCompactCount(game.playsCount)} plays</span>
        </p>

        <div className="mt-auto pt-3 flex items-center gap-2 border-t border-[#F1F5F9]">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="flex-1 py-2 px-3 rounded-lg bg-[#059669] text-white text-xs font-semibold hover:bg-[#047857] flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Play
          </button>
          <button
            type="button"
            onClick={() => onRemix(game)}
            className="py-2 px-3 rounded-lg border border-[#E2E6EC] text-[#334155] text-xs font-semibold hover:bg-[#F8FAFC] hover:text-[#111827] whitespace-nowrap transition-colors"
          >
            Remix
          </button>
        </div>
      </div>
    </article>
  );
}
