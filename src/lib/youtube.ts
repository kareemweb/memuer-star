// YouTube watch party helpers and presets

export function extractYouTubeId(urlOrId: string): string | null {
  if (!urlOrId) return null;
  const trimmed = urlOrId.trim();

  // If already an 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Handle various YouTube URL formats (youtube.com, youtu.be, shorts, embed)
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = trimmed.match(regExp);
  return match && match[1] ? match[1] : null;
}

export function getYouTubeThumbnail(videoId: string): string {
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}

export interface YouTubePreset {
  id: string;
  title: string;
  category: string;
  duration: string;
}

export const POPULAR_YOUTUBE_PRESETS: YouTubePreset[] = [
  {
    id: 'YoHD9XEInc0',
    title: 'Inception - Official Trailer 4K',
    category: 'Sci-Fi / Thriller',
    duration: '2:28'
  },
  {
    id: 'zSWdZVtXT7E',
    title: 'Interstellar - Official Movie Trailer',
    category: 'Space / Drama',
    duration: '2:33'
  },
  {
    id: 'Way9Dexny3w',
    title: 'Dune: Part Two - Official Trailer',
    category: 'Action / Epic',
    duration: '3:02'
  },
  {
    id: 'aqz-KE-bpKQ',
    title: 'Big Buck Bunny (Blender 4K Open Movie)',
    category: 'Animation / Family',
    duration: '9:56'
  },
  {
    id: 'BO8lX3hDU30',
    title: 'Cyberpunk 2077: Phantom Liberty Cinematic 4K',
    category: 'Cinematic / CGI',
    duration: '3:45'
  },
  {
    id: 'jfKfPfyJRdk',
    title: 'Lofi Girl - Relaxing Beats to Study/Chill',
    category: 'Music / Hangout',
    duration: 'Live / Ambient'
  }
];
