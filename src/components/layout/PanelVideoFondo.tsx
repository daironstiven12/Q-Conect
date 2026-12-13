import { useEffect, useState } from 'react';

const WEBM_SRC = '/video/panel-menu.webm';
const MP4_SRC = '/video/panel-menu.mp4';
const POSTER_SRC = '/video/panel-menu-poster.webp';

/** Fondo opcional del menú; no se descarga si reduced-motion, saveData o ancho <1024. */
export function PanelVideoFondo() {
  const [enabled, setEnabled] = useState(false);
  const [hasPoster, setHasPoster] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    const desktop = window.innerWidth >= 1024;
    const allowVideo = !reduced && !saveData && desktop;
    if (!allowVideo) return;

    // Comprueba archivos sin romper PWA; fallback silencioso a degradado.
    const check = async (url: string): Promise<boolean> => {
      try {
        const response = await fetch(url, { method: 'HEAD', cache: 'no-store' });
        return response.ok;
      } catch { return false; }
    };
    void Promise.all([check(WEBM_SRC), check(MP4_SRC), check(POSTER_SRC)]).then(async ([webm, mp4, poster]) => {
      if (cancelled) return;
      const videoExists = webm || mp4;
      setHasPoster(poster); setEnabled(videoExists);
    }).catch(() => { /* noop */ });
    return () => { cancelled = true; };
  }, []);

  return <>
    {hasPoster && <img className="qc-panel-video-fondo__poster" src={POSTER_SRC} alt="" aria-hidden="true" />}
    {enabled && <video className="qc-panel-video-fondo__video" autoPlay muted loop playsInline preload="metadata" poster={hasPoster ? POSTER_SRC : undefined} aria-hidden="true">
      {hasPoster ? null : null}
      <source src={WEBM_SRC} type="video/webm" />
      <source src={MP4_SRC} type="video/mp4" />
    </video>}
    <span className="qc-panel-video-fondo__shade" aria-hidden="true" />
  </>;
}