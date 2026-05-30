import React from 'react';

export default function FormatSelector({
  info,
  selectedFormat,
  onSelectFormat,
  targetExt,
  onTargetExtChange,
  targetHeight,
  onTargetHeightChange,
  onDownload,
  onBack,
}) {
  // Deduplicate formats by resolution
  const uniqueFormats = [];
  const seenRes = new Set();
  for (const f of info.formats || []) {
    const key = `${f.height || '?'}-${f.ext}`;
    if (!seenRes.has(key) && f.height) {
      seenRes.add(key);
      uniqueFormats.push(f);
    }
  }
  uniqueFormats.sort((a, b) => (b.height || 0) - (a.height || 0));

  const formatDuration = (s) => {
    if (!s) return '??:??';
    const m = Math.floor(s / 60);
    const ss = Math.floor(s % 60);
    return `${m}:${String(ss).padStart(2, '0')}`;
  };

  const formatSize = (b) => {
    if (!b) return '? MB';
    if (b > 1e9) return `${(b / 1e9).toFixed(1)} GB`;
    return `${(b / 1e6).toFixed(0)} MB`;
  };

  return (
    <div className="animate-[fadeIn_0.4s_ease-out]">
      {/* Video info header */}
      <div className="border-glow p-5 rounded mb-6">
        <div className="flex items-start gap-4">
          {info.thumbnail && (
            <img
              src={info.thumbnail}
              alt=""
              className="w-28 h-16 object-cover rounded border border-cyan-400/10 opacity-80"
            />
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-medium text-cyan-400/90 truncate leading-snug">
              {info.title}
            </h2>
            <div className="flex gap-4 mt-2">
              <span className="text-[10px] text-cyan-400/30 font-display">
                DUR: {formatDuration(info.duration)}
              </span>
              <span className="text-[10px] text-cyan-400/30 font-display">
                ID: {info.id}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Target format settings */}
      <div className="mb-6 p-4 border border-cyan-400/10 rounded bg-cyan-400/[0.01]">
        <div className="text-[10px] text-cyan-400/40 font-display tracking-wider mb-3">
          TARGET OUTPUT
        </div>
        <div className="flex flex-wrap gap-4 items-end">
          {/* Format */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] text-cyan-400/25 font-display uppercase">Container</label>
            <div className="flex rounded overflow-hidden border border-cyan-400/15">
              {['mp4', 'mkv', 'webm'].map(ext => (
                <button
                  key={ext}
                  onClick={() => onTargetExtChange(ext)}
                  className={`px-3 py-1.5 text-xs font-mono transition-all ${
                    targetExt === ext
                      ? 'bg-cyan-400/15 text-cyan-400 border-r border-cyan-400/15'
                      : 'bg-transparent text-cyan-400/30 hover:text-cyan-400/50 hover:bg-cyan-400/5 border-r border-cyan-400/10 last:border-r-0'
                  }`}
                >
                  .{ext}
                </button>
              ))}
            </div>
          </div>

          {/* Resolution */}
          <div className="flex flex-col gap-1.5">
            <label className="text-[9px] text-cyan-400/25 font-display uppercase">Max Height</label>
            <div className="flex rounded overflow-hidden border border-cyan-400/15">
              {[2160, 1440, 1080, 720, 480, 360].map(h => (
                <button
                  key={h}
                  onClick={() => onTargetHeightChange(h)}
                  className={`px-2.5 py-1.5 text-xs font-mono transition-all ${
                    targetHeight === h
                      ? 'bg-cyan-400/15 text-cyan-400 border-r border-cyan-400/15'
                      : 'bg-transparent text-cyan-400/30 hover:text-cyan-400/50 hover:bg-cyan-400/5 border-r border-cyan-400/10 last:border-r-0'
                  }`}
                >
                  {h}p
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Available formats */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-[10px] text-cyan-400/40 font-display tracking-wider">
            AVAILABLE SOURCE FORMATS
          </span>
          <button
            onClick={() => onSelectFormat('best')}
            className={`text-[9px] px-2 py-1 rounded font-display transition-all ${
              selectedFormat === 'best'
                ? 'bg-cyan-400/15 text-cyan-400 border border-cyan-400/30'
                : 'text-cyan-400/25 border border-cyan-400/10 hover:border-cyan-400/20 hover:text-cyan-400/40'
            }`}
          >
            AUTO BEST
          </button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {uniqueFormats.map((f) => {
            const isSelected = selectedFormat === f.format_id;
            const effective = f.height <= targetHeight;
            return (
              <button
                key={f.format_id}
                onClick={() => onSelectFormat(f.format_id)}
                className={`format-card p-2.5 rounded text-left ${isSelected ? 'selected' : ''} ${
                  !effective ? 'opacity-30' : ''
                }`}
              >
                <div className="text-xs font-mono font-medium text-cyan-400/80">
                  {f.height}p
                </div>
                <div className="text-[9px] text-cyan-400/25 font-display mt-0.5">
                  .{f.ext} {f.vcodec ? f.vcodec.split('.')[0] : ''}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        <button
          onClick={onBack}
          className="terminal-btn px-5 py-2.5 rounded font-mono text-xs flex items-center gap-2"
        >
          <span className="text-cyan-400/30">&lt;</span>
          BACK
        </button>
        <button
          onClick={onDownload}
          className="terminal-btn-magenta px-6 py-2.5 rounded font-mono text-xs font-medium flex-1 flex items-center justify-center gap-2"
        >
          <span className="text-fuchsia-400/60">[</span>
          START DOWNLOAD
          <span className="text-fuchsia-400/60">]</span>
        </button>
      </div>
    </div>
  );
}
