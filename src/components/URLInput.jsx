import React, { useState } from 'react';

export default function URLInput({ onSubmit, loading, site, onDirectSubmit, directMode, onToggleMode }) {
  const [url, setUrl] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!url.trim() || loading) return;
    if (directMode) {
      onDirectSubmit(url.trim());
    } else {
      onSubmit(url.trim());
    }
  };

  return (
    <div className="animate-[fadeIn_0.4s_ease-out]">
      {/* Terminal prompt */}
      <div className="mb-8 py-4">
        <div className="flex items-center gap-3 text-cyan-400/50 text-xs font-display mb-2">
          <span>$</span>
          <span>yt-dl-terminal --init</span>
        </div>
        <div className="flex items-center gap-3 text-cyan-400/30 text-xs font-display">
          <span>$</span>
          <span>initializing subsystems...</span>
        </div>
        <div className="flex items-center gap-3 text-cyan-400/60 text-xs font-display">
          <span>$</span>
          <span className="cursor-blink">awaiting input</span>
        </div>
      </div>

      {/* Mode toggle */}
      <div className="flex items-center gap-2 mb-4">
        <button
          onClick={onToggleMode}
          className="text-[10px] px-3 py-1.5 rounded border font-display tracking-wider transition-all"
        >
          {directMode ? (
            <span className="text-fuchsia-400/60 border border-fuchsia-400/20 bg-fuchsia-400/5">⬡ DIRECT M3U8/MP4</span>
          ) : (
            <span className="text-cyan-400/30 border border-cyan-400/10 hover:border-cyan-400/20">○ SITE URL</span>
          )}
        </button>
        <span className="text-[9px] text-cyan-400/20 font-mono">
          {directMode ? 'paste m3u8 or mp4 direct link' : 'supported site URL'}
        </span>
      </div>

      {/* Input form */}
      <form onSubmit={handleSubmit} className="border-glow p-6 rounded">
        <div className="flex items-center gap-3 mb-3">
          <span className="text-cyan-400/60 font-display text-sm">&gt;</span>
          <label className="text-xs text-cyan-400/50 font-display tracking-wider uppercase">
            {directMode ? 'Paste Direct URL (m3u8/mp4)' : `Paste ${site?.name || 'Video'} URL`}
          </label>
        </div>

        <div className="flex gap-3">
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={directMode ? 'https://example.com/video.m3u8?token=...' : (site?.placeholder || 'https://www.youtube.com/watch?v=...')}
            className="terminal-input flex-1 px-4 py-3 rounded font-mono text-sm"
            autoFocus
            disabled={loading}
          />
          <button
            type="submit"
            disabled={!url.trim() || loading}
            className="terminal-btn px-6 py-3 rounded font-mono text-sm font-medium flex items-center gap-2"
          >
            {loading ? (
              <>
                <span className="inline-block w-3 h-3 border border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                <span className="text-cyan-400/50">FETCHING</span>
              </>
            ) : (
              <>
                <span className="text-cyan-400/60">[</span>
                {directMode ? 'DOWNLOAD' : 'ANALYZE'}
                <span className="text-cyan-400/60">]</span>
              </>
            )}
          </button>
        </div>

        <p className="mt-3 text-[10px] text-cyan-400/20 font-display">
          {directMode ? 'Paste m3u8 or mp4 direct link — bypasses site extraction' : (site?.helperText || 'Enter a video URL')}
        </p>
      </form>

      {/* Quick tips */}
      <div className="mt-8 grid grid-cols-3 gap-4">
        {[
          { icon: '↓', label: 'PASTE URL', desc: 'Paste any supported video link' },
          { icon: '⚙', label: 'SELECT FORMAT', desc: 'Choose resolution & format' },
          { icon: '✓', label: 'DOWNLOAD', desc: 'Get converted video file' },
        ].map((tip) => (
          <div
            key={tip.label}
            className="text-center p-3 border border-cyan-400/5 rounded hover:border-cyan-400/10 transition-colors"
          >
            <div className="text-cyan-400/30 text-lg mb-1 font-display">{tip.icon}</div>
            <div className="text-[10px] text-cyan-400/40 font-display tracking-wider">{tip.label}</div>
            <div className="text-[9px] text-cyan-400/15 font-mono mt-0.5">{tip.desc}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
