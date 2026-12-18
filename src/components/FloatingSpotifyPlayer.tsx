import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  ExternalLink,
  Link2,
  Loader2,
  Minus,
  Music,
  Pause,
  Play,
  Search,
  Settings,
  Volume2,
  X,
} from 'lucide-react';
import {
  FOCUS_MOOD_PLAYLISTS,
  getSpotifyEmbedUrl,
  hasSpotifyCredentials,
  parseSpotifyUrl,
  searchFocusMusic,
  type MusicSearchFilter,
  type MusicSearchResult,
  type SpotifyEmbedTarget,
  type SpotifySettings,
} from '../utils/spotifySearch';

interface FloatingSpotifyPlayerProps {
  spotifySettings: SpotifySettings;
  onOpenSpotifySettings: () => void;
  onShowToast: (msg: string, tone?: 'neutral' | 'success' | 'error') => void;
}

export const FloatingSpotifyPlayer: React.FC<FloatingSpotifyPlayerProps> = ({
  spotifySettings,
  onOpenSpotifySettings,
  onShowToast,
}) => {
  const [isMinimized, setIsMinimized] = useState(true);
  const [playerMode, setPlayerMode] = useState<'spotify' | 'itunes'>('spotify');
  const [activeSpotify, setActiveSpotify] = useState<SpotifyEmbedTarget>(FOCUS_MOOD_PLAYLISTS[0]);

  // Engine B inline audio preview state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeItunesTrack, setActiveItunesTrack] = useState<MusicSearchResult | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);

  // Live search state
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<MusicSearchFilter>('all');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<MusicSearchResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Custom Spotify URL paste state
  const [customUrl, setCustomUrl] = useState('');

  const usingOfficialSpotify = hasSpotifyCredentials(spotifySettings);

  // Debounced 400ms live search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults([]);
      setSearchError(null);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(null);
      try {
        const res = await searchFocusMusic({
          query: trimmed,
          filter: filterType,
          spotifySettings,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSearchResults(res.results);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setSearchError(
            err instanceof Error ? err.message : 'Unable to search music right now.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setSearching(false);
        }
      }
    }, 400);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, filterType, spotifySettings]);

  const pauseAudioPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsAudioPlaying(false);
  };

  const handleSelectSpotifyTarget = (target: SpotifyEmbedTarget) => {
    pauseAudioPreview();
    setPlayerMode('spotify');
    setActiveSpotify(target);
  };

  const handleResultClick = async (item: MusicSearchResult) => {
    if (item.spotifyEmbed) {
      handleSelectSpotifyTarget({
        type: item.spotifyEmbed.type,
        id: item.spotifyEmbed.id,
        title: item.title,
        subtitle: item.subtitle,
      });
      return;
    }

    if (item.previewUrl) {
      setPlayerMode('itunes');
      setActiveItunesTrack(item);
      setAudioProgress(0);
      if (audioRef.current) {
        audioRef.current.src = item.previewUrl;
        audioRef.current.load();
        try {
          await audioRef.current.play();
          setIsAudioPlaying(true);
        } catch {
          setIsAudioPlaying(false);
          onShowToast('Tap Play to start audio preview.', 'neutral');
        }
      }
      return;
    }

    onShowToast('No inline preview for this album — opening in Spotify search.', 'neutral');
    window.open(item.spotifySearchUrl, '_blank', 'noopener,noreferrer');
  };

  const handleToggleAudioPlay = async () => {
    if (!audioRef.current || !activeItunesTrack?.previewUrl) return;
    if (isAudioPlaying) {
      audioRef.current.pause();
      setIsAudioPlaying(false);
    } else {
      try {
        await audioRef.current.play();
        setIsAudioPlaying(true);
      } catch {
        onShowToast('Unable to start audio playback.', 'error');
      }
    }
  };

  const handleLoadCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSpotifyUrl(customUrl);
    if (!parsed) {
      onShowToast(
        'Paste a valid Spotify track, playlist, or album URL (open.spotify.com/...).',
        'error'
      );
      return;
    }
    handleSelectSpotifyTarget({
      type: parsed.type,
      id: parsed.id,
      title: `Custom Spotify ${parsed.type}`,
    });
    setCustomUrl('');
    onShowToast(`Loaded Spotify ${parsed.type}`, 'success');
  };

  const currentDockTitle =
    playerMode === 'itunes' && activeItunesTrack
      ? `${activeItunesTrack.title} · ${activeItunesTrack.subtitle}`
      : activeSpotify.title;

  return (
    <div className="no-print fixed bottom-4 left-4 z-40">
      {/* Always-mounted audio element for Zero-Config song playback */}
      <audio
        ref={audioRef}
        onTimeUpdate={() => {
          const el = audioRef.current;
          if (!el || !el.duration) return;
          setAudioProgress(Math.min(100, (el.currentTime / el.duration) * 100));
        }}
        onEnded={() => {
          setIsAudioPlaying(false);
          setAudioProgress(0);
        }}
        onPause={() => setIsAudioPlaying(false)}
        onPlay={() => setIsAudioPlaying(true)}
      />

      {/* Minimized Floating Dock Pill */}
      {isMinimized && (
        <div className="flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-full bg-[#141416]/95 backdrop-blur-md border border-white/[0.14] shadow-2xl text-xs text-[#F4F4F5] max-w-[300px]">
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
            title="Open Focus Music Player & Search"
          >
            <span className="w-6 h-6 rounded-full bg-[#1DB954]/15 border border-[#1DB954]/40 flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5 text-[#1DB954]" />
            </span>
            <span className="truncate font-medium group-hover:text-[#EAB308] transition-colors">
              {currentDockTitle}
            </span>
          </button>

          {playerMode === 'itunes' && activeItunesTrack && (
            <button
              type="button"
              onClick={handleToggleAudioPlay}
              aria-label={isAudioPlaying ? 'Pause music' : 'Play music'}
              className="w-6 h-6 rounded-full bg-[#EAB308] text-[#0A0A0B] flex items-center justify-center shrink-0 cursor-pointer hover:bg-yellow-400"
            >
              {isAudioPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            aria-label="Expand Focus Player"
            className="w-6 h-6 rounded-full text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.08] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Widget Panel — stays mounted off-screen when minimized so Spotify iframe never stops */}
      <div
        aria-hidden={isMinimized}
        className={
          isMinimized
            ? 'fixed -left-[9999px] bottom-0 w-[350px] opacity-0 pointer-events-none'
            : 'w-[340px] sm:w-[375px] max-w-[calc(100vw-2rem)] bg-[#141416]/98 backdrop-blur-xl border border-white/[0.12] rounded-2xl shadow-2xl overflow-hidden flex flex-col'
        }
      >
        {/* Widget Header */}
        <div className="px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-[#0A0A0B]/70">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-[#1DB954]/15 border border-[#1DB954]/35 flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5 text-[#1DB954]" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#F4F4F5] truncate">
                Spotify Focus Player
              </div>
              <div className="text-[10px] text-[#A1A1AA] truncate">
                {usingOfficialSpotify ? 'Spotify Search API active' : 'Zero-Config Song Search'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onOpenSpotifySettings}
              title="Spotify API Settings (Optional)"
              aria-label="Spotify API Settings"
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#EAB308] hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              title="Minimize (keeps music playing)"
              aria-label="Minimize Focus Player"
              className="p-1.5 rounded-lg text-[#A1A1AA] hover:text-[#F4F4F5] hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Player Section (Top of Widget) */}
        <div className="p-3 space-y-2.5 border-b border-white/[0.08] bg-[#0A0A0B]/40">
          {/* Zero-Config Inline Audio Preview Bar (shown when an iTunes result is active) */}
          {playerMode === 'itunes' && activeItunesTrack && (
            <div className="rounded-xl bg-[#0A0A0B] border border-white/[0.1] p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                {activeItunesTrack.coverUrl ? (
                  <img
                    src={activeItunesTrack.coverUrl}
                    alt={activeItunesTrack.title}
                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/[0.08]"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-[#141416] flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4 text-[#EAB308]" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#F4F4F5] truncate">
                    {activeItunesTrack.title}
                  </div>
                  <div className="text-[11px] text-[#A1A1AA] truncate">
                    {activeItunesTrack.subtitle}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAudioPlay}
                  aria-label={isAudioPlaying ? 'Pause audio' : 'Play audio'}
                  className="w-8 h-8 rounded-full bg-[#EAB308] hover:bg-yellow-400 text-[#0A0A0B] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                >
                  {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="h-1 w-full rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full bg-[#1DB954] transition-all duration-150"
                  style={{ width: `${audioProgress}%` }}
                />
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    pauseAudioPreview();
                    setPlayerMode('spotify');
                  }}
                  className="text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
                >
                  ← Spotify Embed
                </button>
                <a
                  href={activeItunesTrack.spotifySearchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#1DB954] hover:underline"
                >
                  Open in Spotify
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          )}

          {/* Embedded Spotify Player (always mounted so Spotify playback persists) */}
          <div
            className={
              playerMode === 'spotify'
                ? 'rounded-xl overflow-hidden bg-black/50 border border-white/[0.08]'
                : 'fixed -left-[9999px] bottom-0 w-[340px] h-[152px] opacity-0 pointer-events-none'
            }
          >
            <iframe
              title={`Spotify Player — ${activeSpotify.title}`}
              src={getSpotifyEmbedUrl(activeSpotify.type, activeSpotify.id)}
              width="100%"
              height="152"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="block border-0"
            />
          </div>

          {/* Built-in Spotify Mood Playlists */}
          <div className="flex flex-wrap gap-1.5">
            {FOCUS_MOOD_PLAYLISTS.map((pl) => {
              const isSelected = playerMode === 'spotify' && activeSpotify.id === pl.id;
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => handleSelectSpotifyTarget(pl)}
                  className={`px-2 py-1 text-[10.5px] font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#1DB954]/20 border-[#1DB954]/60 text-[#F4F4F5]'
                      : 'bg-[#0A0A0B] border-white/[0.08] text-[#A1A1AA] hover:text-[#F4F4F5] hover:border-white/20'
                  }`}
                >
                  {pl.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Search Bar + Filter Pills + Results */}
        <div className="p-3 space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#A1A1AA] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, artists, or playlists..."
              aria-label="Search songs, artists, or playlists"
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.1] rounded-lg focus:outline-none focus:border-[#EAB308]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#A1A1AA] hover:text-[#F4F4F5] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'track', label: 'Tracks' },
                { id: 'playlist', label: 'Playlists' },
                { id: 'album', label: 'Albums' },
              ] as const
            ).map((pill) => {
              const active = filterType === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterType(pill.id)}
                  className={`px-2.5 py-1 text-[10.5px] font-medium rounded-md transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#EAB308] text-[#0A0A0B]'
                      : 'bg-[#0A0A0B] text-[#A1A1AA] border border-white/[0.08] hover:text-[#F4F4F5]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Search Feedback & Scrollable Results */}
          {searching && (
            <div className="flex items-center gap-2 py-2 text-[11px] text-[#A1A1AA]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EAB308]" />
              <span>Searching {usingOfficialSpotify ? 'Spotify' : 'music catalog'}…</span>
            </div>
          )}

          {searchError && !searching && (
            <div className="rounded-lg bg-red-500/10 border border-red-400/30 p-2 text-[11px] text-red-200 space-y-1.5">
              <div>{searchError}</div>
              {usingOfficialSpotify && (
                <button
                  type="button"
                  onClick={onOpenSpotifySettings}
                  className="text-[#EAB308] hover:underline font-medium cursor-pointer"
                >
                  Check Spotify Client ID &amp; Secret in Settings
                </button>
              )}
            </div>
          )}

          {!searching && !searchError && searchQuery.trim() && searchResults.length === 0 && (
            <p className="text-[11px] text-[#A1A1AA] py-2">
              No matching results found. Try another song, artist, or playlist name.
            </p>
          )}

          {searchResults.length > 0 && (
            <div className="max-h-[210px] overflow-y-auto studio-scroll space-y-1 pr-0.5">
              {searchResults.map((item) => {
                const isActive =
                  (item.spotifyEmbed &&
                    playerMode === 'spotify' &&
                    activeSpotify.id === item.spotifyEmbed.id) ||
                  (!item.spotifyEmbed &&
                    playerMode === 'itunes' &&
                    activeItunesTrack?.id === item.id);

                return (
                  <div
                    key={item.id}
                    className={`flex items-center gap-2.5 p-1.5 rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-[#EAB308]/10 border-[#EAB308]/45'
                        : 'bg-[#0A0A0B]/70 border-white/[0.06] hover:border-white/20'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleResultClick(item)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      {item.coverUrl ? (
                        <img
                          src={item.coverUrl}
                          alt={item.title}
                          className="w-9 h-9 rounded object-cover shrink-0 border border-white/[0.08]"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded bg-[#141416] border border-white/[0.08] flex items-center justify-center shrink-0">
                          <Music className="w-3.5 h-3.5 text-[#1DB954]" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#F4F4F5] truncate">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-[#A1A1AA] truncate">
                          {item.subtitle}
                        </div>
                      </div>
                    </button>

                    <a
                      href={item.spotifySearchUrl}
                      target="_blank"
                      rel="noreferrer"
                      title="Open in Spotify"
                      aria-label={`Open ${item.title} in Spotify`}
                      className="p-1.5 rounded text-[#A1A1AA] hover:text-[#1DB954] shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Spotify URL Paste Box */}
          <form onSubmit={handleLoadCustomUrl} className="flex items-center gap-1.5 pt-1 border-t border-white/[0.06]">
            <div className="relative flex-1 min-w-0">
              <Link2 className="w-3 h-3 text-[#71717A] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Paste Spotify URL..."
                aria-label="Paste custom Spotify URL"
                className="w-full pl-7 pr-2 py-1 text-[11px] bg-[#0A0A0B] text-[#F4F4F5] placeholder:text-[#71717A] border border-white/[0.08] rounded-md focus:outline-none focus:border-[#EAB308]"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-1 text-[11px] font-semibold text-[#0A0A0B] bg-[#EAB308] hover:bg-yellow-400 rounded-md cursor-pointer shrink-0"
            >
              Load
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
