'use client';

import { useEffect } from 'react';

const CHUNK_RELOAD_KEY = 'hrms_chunk_reload_at';

function isChunkError(err: Error & { digest?: string }) {
  const msg = String(err?.message || '');
  return (
    err?.name === 'ChunkLoadError' ||
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg)
  );
}

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const chunkMismatch = isChunkError(error);

  useEffect(() => {
    if (!chunkMismatch || typeof window === 'undefined') return;
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (Date.now() - last > 10000) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
      window.location.reload();
    }
  }, [chunkMismatch]);

  const handleAction = () => {
    if (typeof window !== 'undefined' && chunkMismatch) {
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center text-center px-4"
      style={{ minHeight: '100vh', backgroundColor: '#F6F8FA', gap: '12px' }}
    >
      <div
        className="hrms-card d-flex flex-column align-items-center"
        style={{ maxWidth: '420px', width: '100%', padding: '32px 28px', gap: '12px' }}
      >
        <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#0F172A', margin: 0 }}>
          {chunkMismatch ? 'New update available' : 'Something went wrong'}
        </h2>
        <p style={{ fontSize: '13.5px', color: '#475569', margin: 0 }}>
          {chunkMismatch
            ? 'A newer version of Tracewave HRMS is live. Reloading to get the latest screen.'
            : error.message || 'An unexpected error occurred. Please try again.'}
        </p>
        <button
          type="button"
          onClick={handleAction}
          className="btn btn-primary mt-2"
          style={{ minHeight: '40px', padding: '0 22px', borderRadius: '10px' }}
        >
          {chunkMismatch ? 'Reload now' : 'Try again'}
        </button>
      </div>
    </div>
  );
}
