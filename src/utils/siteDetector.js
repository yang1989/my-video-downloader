// Site registry for multi-site video download support
// yt-dlp supports 1700+ sites — we expose a curated subset with UI metadata

export const SITES = {
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    patterns: ['youtube.com', 'youtu.be'],
    placeholder: 'https://www.youtube.com/watch?v=...',
    helperText: 'Supports: youtube.com, youtu.be, shorts, playlists',
    color: '#FF0000',
  },
  twitter: {
    id: 'twitter',
    name: 'Twitter/X',
    patterns: ['twitter.com', 'x.com'],
    placeholder: 'https://twitter.com/user/status/...',
    helperText: 'Supports: twitter.com, x.com',
    color: '#1DA1F2',
  },
  bilibili: {
    id: 'bilibili',
    name: 'Bilibili',
    patterns: ['bilibili.com', 'b23.tv'],
    placeholder: 'https://www.bilibili.com/video/...',
    helperText: 'Supports: bilibili.com, b23.tv',
    color: '#00A1D6',
  },
  vimeo: {
    id: 'vimeo',
    name: 'Vimeo',
    patterns: ['vimeo.com'],
    placeholder: 'https://vimeo.com/...',
    helperText: 'Supports: vimeo.com',
    color: '#1AB7EA',
  },
  tiktok: {
    id: 'tiktok',
    name: 'TikTok',
    patterns: ['tiktok.com'],
    placeholder: 'https://www.tiktok.com/@user/video/...',
    helperText: 'Supports: tiktok.com',
    color: '#00F2EA',
  },
  pornhub: {
    id: 'pornhub',
    name: 'PornHub',
    patterns: ['pornhub.com', 'phncdn.com'],
    placeholder: 'https://www.pornhub.com/view_video.php?viewkey=...',
    helperText: 'Supports: pornhub.com',
    color: '#FF6400',
  },
  xvideo: {
    id: 'xvideo',
    name: 'XVideo',
    patterns: ['xvideos.com', 'xvideos.org'],
    placeholder: 'https://www.xvideos.com/video...',
    helperText: 'Supports: xvideos.com',
    color: '#FF6600',
  },
};

/**
 * Detect which site a URL belongs to.
 * Falls back to youtube if no match is found.
 */
export function detectSite(url) {
  try {
    const hostname = new URL(url).hostname.toLowerCase().replace(/^www\./, '');
    for (const site of Object.values(SITES)) {
      if (site.patterns.some(p => hostname.includes(p.replace('www.', '')))) {
        return site;
      }
    }
  } catch (_) {}
  return SITES.youtube;
}

export function getAllSites() {
  return Object.values(SITES);
}