import React, { useEffect, useState, useRef } from 'react';

export default function ProgressPanel({ jobId, onReset }) {
  const [job, setJob] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const intervalRef = useRef(null);
  const elapsedRef = useRef(null);

  // Poll job status
  useEffect(() => {
    if (!jobId) return;

    const poll = async () => {
      try {
        const res = await fetch(`/api/job/${jobId}`);
        const data = await res.json();
        setJob(data);
        if (data.status === 'completed' || data.status === 'error') {
          clearInterval(intervalRef.current);
        }
      } catch (_) {
        // ignore
      }
    };

    poll();
    intervalRef.current = setInterval(poll, 800);

    // Elapsed timer
    elapsedRef.current = setInterval(() => {
      setElapsed(e => e + 1);
    }, 1000);

    return () => {
      clearInterval(intervalRef.current);
      clearInterval(elapsedRef.current);
    };
  }, [jobId]);

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const ss = s % 60;
    return `${m}:${String(ss).padStart(2, '0')}`;
  };

  const status = job?.status || 'starting';
  const progress = job?.progress || 0;

  const statusLabel = {
    starting: 'INITIALIZING',
    downloading: 'DOWNLOADING',
    converting: 'CONVERTING',
    completed: 'COMPLETE',
    error: 'FAILED',
  }[status] || 'PROCESSING';

  const statusColor = {
    starting: 'text-cyan-400/60',
    downloading: 'text-cyan-400',
    converting: 'text-fuchsia-400',
    completed: 'text-green-400',
    error: 'text-red-400',
  }[status] || 'text-cyan-400/60';

  const handleDownload = () => {
    if (job?.status === 'completed') {
      window.open(`/api/file/${jobId}`, '_blank');
    }
  };

  return (
    <div className="animate-[fadeIn_0.4s_ease-out]">
      {/* Status header */}
      <div className="border-glow p-5 rounded mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${
              status === 'downloading' || status === 'converting'
                ? 'bg-cyan-400 animate-pulse'
                : status === 'completed'
                ? 'bg-green-400'
                : status === 'error'
                ? 'bg-red-400'
                : 'bg-cyan-400/30'
            }`} />
            <span className={`text-xs font-display tracking-wider ${statusColor}`}>
              {statusLabel}
            </span>
          </div>
          <span className="text-[10px] text-cyan-400/30 font-mono">
            {formatTime(elapsed)}
          </span>
        </div>

        {/* Job title */}
        {job?.title && (
          <h3 className="text-xs text-cyan-400/60 font-mono truncate mb-4">
            {job.title}
          </h3>
        )}

        {/* Progress bar */}
        <div className="relative">
          <div className="h-1.5 bg-cyan-400/5 rounded-full overflow-hidden border border-cyan-400/10">
            <div
              className="h-full progress-bar-fill rounded-full transition-all duration-500 ease-out"
              style={{ width: `${Math.max(progress, 2)}%` }}
            />
          </div>
          <div className="flex justify-between mt-2">
            <span className="text-[9px] text-cyan-400/25 font-mono">
              {progress}%
            </span>
            <span className="text-[9px] text-cyan-400/25 font-mono">
              {job?.title ? job.title.slice(0, 30) + '...' : 'preparing'}
            </span>
          </div>
        </div>

        {/* Error */}
        {status === 'error' && job?.error && (
          <div className="mt-4 p-3 border border-red-500/20 bg-red-500/5 rounded">
            <p className="text-red-400/80 text-xs font-mono">[ERR] {job.error}</p>
          </div>
        )}

        {/* Success */}
        {status === 'completed' && (
          <div className="mt-4 p-4 border border-green-400/20 bg-green-400/[0.02] rounded success-flash">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-green-400 text-sm">✓</span>
              <span className="text-green-400/80 text-xs font-display tracking-wider">
                DOWNLOAD COMPLETE
              </span>
            </div>
            <p className="text-[10px] text-green-400/40 font-mono truncate mb-3">
              {job?.fileName}
            </p>
            <button
              onClick={handleDownload}
              className="w-full py-2.5 rounded font-mono text-xs font-medium 
                bg-green-400/10 text-green-400 border border-green-400/30
                hover:bg-green-400/20 hover:shadow-[0_0_20px_rgba(74,222,128,0.15)]
                transition-all active:scale-[0.98]"
            >
              [ SAVE FILE ]
            </button>
          </div>
        )}
      </div>

      {/* Log output */}
      <div className="border border-cyan-400/10 rounded p-4 bg-black/30">
        <div className="text-[10px] text-cyan-400/30 font-display tracking-wider mb-3">
          SYSTEM LOG
        </div>
        <div className="space-y-1 font-mono text-[10px]">
          <div className="text-cyan-400/20">
            [{(new Date()).toLocaleTimeString()}] yt-dlp init --pid {jobId?.slice(0, 8) || '--------'}
          </div>
          <div className="text-cyan-400/20">
            [{(new Date()).toLocaleTimeString()}] format: {status === 'converting' ? 'source -> target' : 'best'}
          </div>
          {status === 'starting' && (
            <div className="text-cyan-400/25 animate-pulse">
              [{(new Date()).toLocaleTimeString()}] connecting to source...
            </div>
          )}
          {status === 'downloading' && (
            <div className="text-cyan-400/30">
              [{(new Date()).toLocaleTimeString()}] downloading chunks... {progress}%
            </div>
          )}
          {status === 'converting' && (
            <div className="text-fuchsia-400/30">
              [{(new Date()).toLocaleTimeString()}] ffmpeg transcoding... {progress}%
            </div>
          )}
          {status === 'completed' && (
            <div className="text-green-400/30">
              [{(new Date()).toLocaleTimeString()}] done ✓ output written
            </div>
          )}
          {status === 'error' && (
            <div className="text-red-400/30">
              [{(new Date()).toLocaleTimeString()}] process terminated with errors
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 flex gap-3">
        {(status === 'completed' || status === 'error') && (
          <button
            onClick={onReset}
            className="terminal-btn px-5 py-2.5 rounded font-mono text-xs flex items-center gap-2"
          >
            <span className="text-cyan-400/30">↺</span>
            NEW DOWNLOAD
          </button>
        )}
      </div>
    </div>
  );
}
