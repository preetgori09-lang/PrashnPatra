export interface SpotifySettings {
  clientId: string;
  clientSecret: string;
}

export type MusicSearchFilter = 'all' | 'track' | 'playlist' | 'album';
export type SpotifyItemType = 'track' | 'playlist' | 'album';

export interface SpotifyEmbedTarget {
  type: SpotifyItemType;
  id: string;
  title: string;
  subtitle?: string;
}

export interface MusicSearchResult {
  id: string;
  engine: 'spotify' | 'itunes';
  type: SpotifyItemType;
  title: string;
  subtitle: string;
  coverUrl: string;
  spotifyEmbed?: {
    type: SpotifyItemType;
    id: string;
  };
  previewUrl?: string;
  spotifySearchUrl: string;
}

export const SPOTIFY_SETTINGS_STORAGE_KEY = 'prashnapatra_spotify_settings_v1';

export const DEFAULT_SPOTIFY_SETTINGS: SpotifySettings = {
  clientId: '',
  clientSecret: '',
};

export const FOCUS_MOOD_PLAYLISTS: SpotifyEmbedTarget[] = [
  {
    type: 'playlist',
    id: '37i9dQZF1DWWQRwui0ExPn',
    title: 'Lo-Fi Focus',
    subtitle: 'Study & Paper Prep',
  },
  {
    type: 'playlist',
    id: '37i9dQZF1DX4sWSpwq3LiO',
    title: 'Peaceful Piano',
    subtitle: 'Soft Classical',
  },
  {
    type: 'playlist',
    id: '37i9dQZF1DX5q67ZpWyRrZ',
    title: 'Bollywood Chill',
    subtitle: 'Warm Evening Mix',
  },
  {
    type: 'playlist',
    id: '37i9dQZF1DX0XUfTFmNBRM',
    title: 'Indian Instrumental',
    subtitle: 'Calm Flute & Sitar',
  },
  {
    type: 'playlist',
    id: '37i9dQZF1DX6z20IXmBjWI',
    title: 'Cafe Acoustic',
    subtitle: 'Gentle Guitars',
  },
  {
    type: 'playlist',
    id: '37i9dQZF1DWZeKCadgRdKQ',
    title: 'Deep Work',
    subtitle: 'Ambient Instrumental',
  },
];

export function hasSpotifyCredentials(settings: SpotifySettings): boolean {
  return Boolean(settings.clientId.trim() && settings.clientSecret.trim());
}

export function getSpotifyEmbedUrl(type: SpotifyItemType, id: string): string {
  return `https://open.spotify.com/embed/${encodeURIComponent(type)}/${encodeURIComponent(
    id
  )}?utm_source=generator&theme=0`;
}

export function parseSpotifyUrl(rawInput: string): { type: SpotifyItemType; id: string } | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Match spotify:track:ID / spotify:playlist:ID / spotify:album:ID
  const uriMatch = trimmed.match(/^spotify:(track|playlist|album):([A-Za-z0-9]+)/i);
  if (uriMatch) {
    return {
      type: uriMatch[1].toLowerCase() as SpotifyItemType,
      id: uriMatch[2],
    };
  }

  // Match https://open.spotify.com/.../track|playlist|album/ID
  const urlMatch = trimmed.match(
    /open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(track|playlist|album)\/([A-Za-z0-9]+)/i
  );
  if (urlMatch) {
    return {
      type: urlMatch[1].toLowerCase() as SpotifyItemType,
      id: urlMatch[2],
    };
  }

  return null;
}

// In-memory cache for Spotify client_credentials token
let cachedToken: {
  cacheKey: string;
  accessToken: string;
  expiresAt: number;
} | null = null;

async function fetchSpotifyClientToken(
  clientId: string,
  clientSecret: string,
  signal?: AbortSignal
): Promise<string> {
  const cacheKey = `${clientId}:${clientSecret}`;
  if (cachedToken && cachedToken.cacheKey === cacheKey && Date.now() < cachedToken.expiresAt - 30_000) {
    return cachedToken.accessToken;
  }

  const credentials = btoa(`${clientId}:${clientSecret}`);
  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${credentials}`,
    },
    body: 'grant_type=client_credentials',
    signal,
  });

  const rawText = await res.text();
  if (!res.ok) {
    let detail = rawText.slice(0, 160);
    try {
      const parsed = JSON.parse(rawText) as { error_description?: string; error?: string };
      detail = parsed.error_description || parsed.error || detail;
    } catch {
      // ignore non-json
    }
    throw new Error(`Spotify auth failed (${res.status}): ${detail || 'Check Client ID & Secret.'}`);
  }

  const tokenData = JSON.parse(rawText) as { access_token?: string; expires_in?: number };
  if (!tokenData.access_token) {
    throw new Error('Spotify did not return an access token.');
  }

  cachedToken = {
    cacheKey,
    accessToken: tokenData.access_token,
    expiresAt: Date.now() + (tokenData.expires_in || 3600) * 1000,
  };
  return tokenData.access_token;
}

async function searchOfficialSpotify(
  query: string,
  filter: MusicSearchFilter,
  settings: SpotifySettings,
  signal?: AbortSignal
): Promise<MusicSearchResult[]> {
  const token = await fetchSpotifyClientToken(
    settings.clientId.trim(),
    settings.clientSecret.trim(),
    signal
  );

  const typeParam = filter === 'all' ? 'track,playlist,album' : filter;
  const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(
    query
  )}&type=${typeParam}&limit=8`;

  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` },
    signal,
  });

  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(`Spotify search error (${res.status}): ${rawText.slice(0, 160)}`);
  }

  const data = JSON.parse(rawText) as {
    tracks?: {
      items?: Array<{
        id?: string;
        name?: string;
        artists?: Array<{ name?: string }>;
        album?: { images?: Array<{ url?: string }> };
        external_urls?: { spotify?: string };
      } | null>;
    };
    playlists?: {
      items?: Array<{
        id?: string;
        name?: string;
        owner?: { display_name?: string };
        images?: Array<{ url?: string }>;
        external_urls?: { spotify?: string };
      } | null>;
    };
    albums?: {
      items?: Array<{
        id?: string;
        name?: string;
        artists?: Array<{ name?: string }>;
        images?: Array<{ url?: string }>;
        external_urls?: { spotify?: string };
      } | null>;
    };
  };

  const results: MusicSearchResult[] = [];

  for (const item of data.tracks?.items || []) {
    if (!item?.id || !item?.name) continue;
    const artists = (item.artists || []).map((a) => a.name).filter(Boolean).join(', ');
    results.push({
      id: `spotify-track-${item.id}`,
      engine: 'spotify',
      type: 'track',
      title: item.name,
      subtitle: artists || 'Spotify Track',
      coverUrl: item.album?.images?.[item.album.images.length - 1]?.url || item.album?.images?.[0]?.url || '',
      spotifyEmbed: { type: 'track', id: item.id },
      spotifySearchUrl:
        item.external_urls?.spotify || `https://open.spotify.com/track/${item.id}`,
    });
  }

  for (const item of data.playlists?.items || []) {
    if (!item?.id || !item?.name) continue;
    results.push({
      id: `spotify-playlist-${item.id}`,
      engine: 'spotify',
      type: 'playlist',
      title: item.name,
      subtitle: item.owner?.display_name ? `Playlist · ${item.owner.display_name}` : 'Spotify Playlist',
      coverUrl: item.images?.[0]?.url || '',
      spotifyEmbed: { type: 'playlist', id: item.id },
      spotifySearchUrl:
        item.external_urls?.spotify || `https://open.spotify.com/playlist/${item.id}`,
    });
  }

  for (const item of data.albums?.items || []) {
    if (!item?.id || !item?.name) continue;
    const artists = (item.artists || []).map((a) => a.name).filter(Boolean).join(', ');
    results.push({
      id: `spotify-album-${item.id}`,
      engine: 'spotify',
      type: 'album',
      title: item.name,
      subtitle: artists ? `Album · ${artists}` : 'Spotify Album',
      coverUrl: item.images?.[item.images.length - 1]?.url || item.images?.[0]?.url || '',
      spotifyEmbed: { type: 'album', id: item.id },
      spotifySearchUrl:
        item.external_urls?.spotify || `https://open.spotify.com/album/${item.id}`,
    });
  }

  return results.slice(0, 12);
}

async function searchZeroConfigItunes(
  query: string,
  filter: MusicSearchFilter,
  signal?: AbortSignal
): Promise<MusicSearchResult[]> {
  const results: MusicSearchResult[] = [];

  // When filtering playlists in Zero-Config mode, also match built-in Focus Mood Playlists
  if (filter === 'playlist' || filter === 'all') {
    const qLower = query.toLowerCase();
    for (const pl of FOCUS_MOOD_PLAYLISTS) {
      if (
        pl.title.toLowerCase().includes(qLower) ||
        (pl.subtitle || '').toLowerCase().includes(qLower)
      ) {
        results.push({
          id: `mood-playlist-${pl.id}`,
          engine: 'spotify',
          type: 'playlist',
          title: pl.title,
          subtitle: pl.subtitle || 'Built-in Focus Playlist',
          coverUrl: '',
          spotifyEmbed: { type: 'playlist', id: pl.id },
          spotifySearchUrl: `https://open.spotify.com/playlist/${pl.id}`,
        });
      }
    }
  }

  const entity = filter === 'album' ? 'album' : 'song';
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
    query
  )}&media=music&entity=${entity}&limit=8`;

  const res = await fetch(url, { signal });
  const rawText = await res.text();
  if (!res.ok) {
    throw new Error(`Music search failed (${res.status}).`);
  }

  const data = JSON.parse(rawText) as {
    results?: Array<{
      trackId?: number;
      collectionId?: number;
      trackName?: string;
      collectionName?: string;
      artistName?: string;
      artworkUrl100?: string;
      artworkUrl60?: string;
      previewUrl?: string;
    }>;
  };

  for (const item of data.results || []) {
    const isAlbum = entity === 'album';
    const title = isAlbum ? item.collectionName : item.trackName || item.collectionName;
    if (!title) continue;
    const artist = item.artistName || 'Unknown Artist';
    const rawId = isAlbum ? item.collectionId : item.trackId || item.collectionId;

    results.push({
      id: `itunes-${entity}-${rawId || title}`,
      engine: 'itunes',
      type: isAlbum ? 'album' : 'track',
      title,
      subtitle: artist,
      coverUrl: item.artworkUrl100 || item.artworkUrl60 || '',
      previewUrl: item.previewUrl || undefined,
      spotifySearchUrl: `https://open.spotify.com/search/${encodeURIComponent(
        `${title} ${artist}`
      )}`,
    });
  }

  return results.slice(0, 8);
}

export async function searchFocusMusic(params: {
  query: string;
  filter: MusicSearchFilter;
  spotifySettings: SpotifySettings;
  signal?: AbortSignal;
}): Promise<{ results: MusicSearchResult[]; engine: 'spotify' | 'itunes' }> {
  const trimmed = params.query.trim();
  if (!trimmed) {
    return {
      results: [],
      engine: hasSpotifyCredentials(params.spotifySettings) ? 'spotify' : 'itunes',
    };
  }

  if (hasSpotifyCredentials(params.spotifySettings)) {
    const results = await searchOfficialSpotify(
      trimmed,
      params.filter,
      params.spotifySettings,
      params.signal
    );
    return { results, engine: 'spotify' };
  }

  const results = await searchZeroConfigItunes(trimmed, params.filter, params.signal);
  return { results, engine: 'itunes' };
}
