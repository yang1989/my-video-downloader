import React, { useState, useCallback } from 'react';
import URLInput from './components/URLInput';
import FormatSelector from './components/FormatSelector';
import ProgressPanel from './components/ProgressPanel';

export default function App() {
  const [step, setStep] = useState('input'); // input | formats | downloading | done
  const [sourceUrl, setSourceUrl] = useState('');
  const [site, setSite] = useState(null);
  const [videoInfo, setVideoInfo] = useState(null);
  const [selectedFormat, setSelectedFormat] = useState('best');
  const [targetExt, setTargetExt] = useState('mp4');
  const [targetHeight, setTargetHeight] = useState(720);
  const [jobId, setJobId] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [directMode, setDirectMode] = useState(false);

  const handleUrlSubmit = useCallback(async (url) => {
    setError(null);
    setLoading(true);
    setSourceUrl(url);
    try {
      const res = await fetch('/api/info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setVideoInfo(data);
      setSite(data.site || null);
      setStep('formats');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDirectSubmit = useCallback(async (url) => {
    // Direct m3u8/mp4 — skip info fetch, go straight to download
    setError(null);
    setLoading(true);
    setSourceUrl(url);
    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url,
          format: null,
          targetExt: 'mp4',
          targetHeight: 720,
          directMode: true,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setJobId(data.jobId);
      setStep('downloading');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleDownload = useCallback(async () => {
    setError(null);
    setStep('downloading');
    try {
      const res = await fetch('/api/download', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: sourceUrl,
          format: selectedFormat === 'best' ? null : selectedFormat,
          targetExt,
          targetHeight: targetHeight,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setJobId(data.jobId);
    } catch (err) {
      setError(err.message);
      setStep('formats');
    }
  }, [videoInfo, selectedFormat, targetExt, targetHeight]);

  const handleReset = useCallback(() => {
    setStep('input');
    setVideoInfo(null);
    setSite(null);
    setSelectedFormat('best');
    setTargetExt('mp4');
    setTargetHeight(720);
    setJobId(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center relative">
      {/* Background particles */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="particle"
            style={{
              left: `${Math.random() * 100}%`,
              bottom: '-2px',
              animationDelay: `${Math.random() * 8}s`,
              animationDuration: `${6 + Math.random() * 10}s`,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <header className="w-full max-w-3xl mt-12 mb-8 px-6 relative z-10">
        <div className="text-center">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="text-xs tracking-[0.3em] text-cyan-400/60 font-display">
              SYS.VER 2.0.1
            </span>
          </div>
          <h1 className="text-3xl font-light tracking-tight mb-2">
            <span className="text-cyan-400/40">{'>'}</span>{' '}
            <span className="glitch-text inline-block" data-text="YT-DL">
              YT-DL
            </span>
            <span className="text-cyan-400/40 ml-1">_</span>
            <span className="text-cyan-400/80 font-normal">TERMINAL</span>
          </h1>
          <p className="text-xs text-cyan-400/30 font-display tracking-wider">
            YOUTUBE VIDEO DOWNLOAD &amp; CONVERT
          </p>
        </div>
      </header>

      {/* Error */}
      {error && (
        <div className="w-full max-w-2xl mx-6 mb-6 px-4 py-3 border border-red-500/30 bg-red-500/5 rounded relative z-10">
          <div className="flex items-start gap-3">
            <span className="text-red-400 text-sm mt-0.5">[ERR]</span>
            <div>
              <p className="text-red-400/90 text-sm font-mono">{error}</p>
              <button
                onClick={() => setError(null)}
                className="text-red-400/50 text-xs mt-1 hover:text-red-400/80 transition-colors"
              >
                dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main content */}
      <main className="w-full max-w-2xl px-6 pb-16 relative z-10">
        {step === 'input' && (
          <URLInput
            onSubmit={handleUrlSubmit}
            onDirectSubmit={handleDirectSubmit}
            directMode={directMode}
            onToggleMode={() => setDirectMode(d => !d)}
            loading={loading}
            site={site}
          />
        )}

        {step === 'formats' && videoInfo && (
          <FormatSelector
            info={videoInfo}
            selectedFormat={selectedFormat}
            onSelectFormat={setSelectedFormat}
            targetExt={targetExt}
            onTargetExtChange={setTargetExt}
            targetHeight={targetHeight}
            onTargetHeightChange={setTargetHeight}
            onDownload={handleDownload}
            onBack={handleReset}
          />
        )}

        {(step === 'downloading' || step === 'done') && (
          <ProgressPanel
            jobId={jobId}
            onReset={handleReset}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto mb-6 text-center relative z-10">
        <p className="text-[10px] text-cyan-400/20 font-display tracking-[0.3em]">
          POWERED BY YT-DLP + FFMPEG
        </p>
      </footer>
    </div>
  );
}
