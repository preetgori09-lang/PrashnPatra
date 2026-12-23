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
import { SpringPillTabs } from './SpringPillTabs';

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
    <div className="no-print fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] left-3 lg:bottom-4 lg:left-4 z-40">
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
        <div
          data-spotlight=""
          className="spotlight-card flex items-center gap-2 pl-2.5 pr-1.5 py-1.5 rounded-full shadow-[0_14px_34px_rgba(0,0,0,0.65)] text-xs text-[#141821] max-w-[310px] transition-all duration-200 ease-out animate-modal-in"
        >
          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            className="relative z-10 flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer group"
            title="Open Focus Music Player & Search"
          >
            <span className="w-6 h-6 rounded-full bg-[#1DB954]/20 border border-[#1DB954]/45 flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5 text-[#1DB954]" />
            </span>
            <span className="truncate font-medium group-hover:text-[#8A6321] transition-colors">
              {currentDockTitle}
            </span>
          </button>

          {playerMode === 'itunes' && activeItunesTrack && (
            <button
              type="button"
              onClick={handleToggleAudioPlay}
              aria-label={isAudioPlaying ? 'Pause music' : 'Play music'}
              className="relative z-10 w-6 h-6 rounded-full accent-btn-primary text-white flex items-center justify-center shrink-0 cursor-pointer active:scale-[0.95]"
            >
              {isAudioPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsMinimized(false)}
            aria-label="Expand Focus Player"
            className="relative z-10 w-6 h-6 rounded-full text-[#525866] hover:text-[#141821] hover:bg-white/10 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Widget Panel — stays mounted off-screen when minimized so Spotify iframe never stops */}
      <div
        aria-hidden={isMinimized}
        data-spotlight={isMinimized ? undefined : ''}
        className={
          isMinimized
            ? 'fixed -left-[9999px] bottom-0 w-[350px] opacity-0 pointer-events-none'
            : 'spotlight-card w-[340px] sm:w-[375px] max-w-[calc(100vw-2rem)] rounded-2xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col animate-modal-in'
        }
      >
        {/* Widget Header */}
        <div className="relative z-10 px-3.5 py-2.5 border-b border-[#141821]/14 flex items-center justify-between gap-2 bg-[#EFEAE0]">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-lg bg-[#1DB954]/20 border border-[#1DB954]/40 flex items-center justify-center shrink-0">
              <Music className="w-3.5 h-3.5 text-[#1DB954]" />
            </span>
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#141821] truncate">
                Spotify Focus Player
              </div>
              <div className="text-[10px] text-[#525866] truncate">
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
              className="p-1.5 rounded-lg text-[#525866] hover:text-[#8A6321] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              title="Minimize (keeps music playing)"
              aria-label="Minimize Focus Player"
              className="p-1.5 rounded-lg text-[#525866] hover:text-[#141821] hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Active Player Section (Top of Widget) */}
        <div className="p-3 space-y-2.5 border-b border-[#141821]/14 bg-[#EFEAE0]/60">
          {/* Zero-Config Inline Audio Preview Bar (shown when an iTunes result is active) */}
          {playerMode === 'itunes' && activeItunesTrack && (
            <div className="rounded-xl bg-[#F7F4ED] border border-[#141821]/14 p-2.5 space-y-2">
              <div className="flex items-center gap-2.5">
                {activeItunesTrack.coverUrl ? (
                  <img
                    src={activeItunesTrack.coverUrl}
                    alt={activeItunesTrack.title}
                    className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#141821]/14"
                  />
                ) : (
                  <div className="w-11 h-11 rounded-lg bg-white flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4 text-[#8A6321]" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#141821] truncate">
                    {activeItunesTrack.title}
                  </div>
                  <div className="text-[11px] text-[#525866] truncate">
                    {activeItunesTrack.subtitle}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAudioPlay}
                  aria-label={isAudioPlaying ? 'Pause audio' : 'Play audio'}
                  className="w-8 h-8 rounded-full bg-[#B8893A] hover:bg-[#D2A65A] text-white flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-[0.95]"
                >
                  {isAudioPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>
              </div>

              <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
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
                  className="text-[#525866] hover:text-[#141821] cursor-pointer"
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
                ? 'rounded-xl overflow-hidden bg-[#141821]/10 border border-[#141821]/14'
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
                  className={`px-2 py-1 text-[10.5px] font-medium rounded-lg border transition-all duration-200 cursor-pointer whitespace-nowrap active:scale-[0.98] ${
                    isSelected
                      ? 'bg-[#1DB954]/15 border-[#15803D]/50 text-[#141821]'
                      : 'bg-[#EFEAE0] border-[#141821]/14 text-[#525866] hover:text-[#141821] hover:border-[#B8893A]/55'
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
            <Search className="w-3.5 h-3.5 text-[#525866] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search songs, artists, or playlists..."
              aria-label="Search songs, artists, or playlists"
              className="w-full pl-8 pr-7 py-1.5 text-xs bg-white text-[#141821] placeholder:text-[#8A919E] border border-[#141821]/14 rounded-xl focus:outline-none focus:border-[#B8893A]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 text-[#525866] hover:text-[#141821] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <SpringPillTabs<MusicSearchFilter>
            ariaLabel="Music search category"
            value={filterType}
            onChange={setFilterType}
            className="rounded-xl"
            tabClassName="px-2.5 py-1 text-[10.5px] rounded-lg"
            items={[
              { id: 'all', label: 'All' },
              { id: 'track', label: 'Tracks' },
              { id: 'playlist', label: 'Playlists' },
              { id: 'album', label: 'Albums' },
            ]}
          />

          {/* Search Feedback & Scrollable Results */}
          {searching && (
            <div className="flex items-center gap-2 py-2 text-[11px] text-[#525866]">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8A6321]" />
              <span>Searching {usingOfficialSpotify ? 'Spotify' : 'music catalog'}…</span>
            </div>
          )}

          {searchError && !searching && (
            <div className="rounded-xl bg-red-500/10 border border-red-400/30 p-2 text-[11px] text-rose-900 space-y-1.5">
              <div>{searchError}</div>
              {usingOfficialSpotify && (
                <button
                  type="button"
                  onClick={onOpenSpotifySettings}
                  className="text-[#8A6321] hover:underline font-medium cursor-pointer"
                >
                  Check Spotify Client ID &amp; Secret in Settings
                </button>
              )}
            </div>
          )}

          {!searching && !searchError && searchQuery.trim() && searchResults.length === 0 && (
            <p className="text-[11px] text-[#525866] py-2">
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
                    className={`flex items-center gap-2.5 p-1.5 rounded-xl border transition-colors ${
                      isActive
                        ? 'bg-[#B8893A]/20 border-[#4F46E5]/60'
                        : 'bg-[#EFEAE0] border-[#141821]/14 hover:border-[#B8893A]/55'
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
                          className="w-9 h-9 rounded-lg object-cover shrink-0 border border-[#141821]/14"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-white border border-[#141821]/14 flex items-center justify-center shrink-0">
                          <Music className="w-3.5 h-3.5 text-[#1DB954]" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[#141821] truncate">
                          {item.title}
                        </div>
                        <div className="text-[10.5px] text-[#525866] truncate">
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
                      className="p-1.5 rounded-lg text-[#525866] hover:text-[#1DB954] shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                );
              })}
            </div>
          )}

          {/* Custom Spotify URL Paste Box */}
          <form onSubmit={handleLoadCustomUrl} className="flex items-center gap-1.5 pt-1 border-t border-[#141821]/14">
            <div className="relative flex-1 min-w-0">
              <Link2 className="w-3 h-3 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={customUrl}
                onChange={(e) => setCustomUrl(e.target.value)}
                placeholder="Paste Spotify URL..."
                aria-label="Paste custom Spotify URL"
                className="w-full pl-7 pr-2 py-1 text-[11px] bg-white text-[#141821] placeholder:text-[#8A919E] border border-[#141821]/14 rounded-lg focus:outline-none focus:border-[#B8893A]"
              />
            </div>
            <button
              type="submit"
              className="px-2.5 py-1 text-[11px] font-semibold text-white bg-[#B8893A] hover:bg-[#D2A65A] rounded-lg cursor-pointer shrink-0 transition-all active:scale-[0.98]"
            >
              Load
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
