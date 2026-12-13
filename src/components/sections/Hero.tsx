import { useRef, useState, type PointerEvent } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { exploreTarget } from '../../config/navigation';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { HeroSearch } from './hero/HeroSearch';
import { HeroQuickLinks } from './hero/HeroQuickLinks';
import { HeroScrollCue, HeroSwoosh, HeroWaves } from './hero/HeroDecorations';

const FALLBACK_IMAGE = '/images/portada-poster.webp';

/** All optimized hero videos in public/video. One distinct per entry; only chosen downloads. */
interface HeroVideo {
  id: string;
  poster: string;
  webm: string;
  mp4: string;
}
const HERO_VIDEOS: readonly HeroVideo[] = [
  { id: 'portada1', poster: '/video/portada1-poster.webp', webm: '/video/portada1.webm', mp4: '/video/portada1.mp4' },
  { id: 'portada2', poster: '/video/portada2-poster.webp', webm: '/video/portada2.webm', mp4: '/video/portada2.mp4' },
  { id: 'portada3', poster: '/video/portada3-poster.webp', webm: '/video/portada3.webm', mp4: '/video/portada3.mp4' },
];
const VIDEO_LAST_KEY = 'qc-hero-video-last';

function pickVideo(): HeroVideo {
  try {
    const last = window.localStorage.getItem(VIDEO_LAST_KEY);
    const pool = HERO_VIDEOS.filter((v) => v.id !== last);
    const chosen = (pool.length ? pool : HERO_VIDEOS)[
      Math.floor(Math.random() * (pool.length ? pool.length : HERO_VIDEOS.length))
    ]!;
    window.localStorage.setItem(VIDEO_LAST_KEY, chosen.id);
    return chosen;
  } catch {
    return HERO_VIDEOS[0]!;
  }
}

const lineContainer = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.12, delayChildren: 0.15 } },
} as const;
const lineItem = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: 'easeOut' as const } },
};

function saveDataOn(): boolean {
  if (typeof navigator === 'undefined') return false;
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  return Boolean(conn?.saveData);
}

/**
 * Hero. Fullscreen (100svh) sunny video background; transparent bar on top.
 * Left-aligned; per-line entrance; "conecta" gold; search pill; "Desliza para
 * descubrir"; pause/play; fallback to poster (fail / save-data / reduced-motion).
 * Video NOT precached; autoplay+loop+muted+playsInline. No giant Q-Conecta.
 */
export function Hero() {
  const reduced = usePrefersReducedMotion();

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const [chosen] = useState<HeroVideo>(pickVideo);
  const [failed, setFailed] = useState(false);
  const [dataSaver] = useState(saveDataOn);

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 80, damping: 20, mass: 0.4 });
  const sy = useSpring(py, { stiffness: 80, damping: 20, mass: 0.4 });

  const showVideo = !dataSaver && !failed;

  // pause when not visible + when tab hidden


  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const el = mediaRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    px.set(((event.clientX - rect.left) / rect.width - 0.5) * 12);
    py.set(((event.clientY - rect.top) / rect.height - 0.5) * 8);
  }
  function handlePointerLeave() {
    px.set(0);
    py.set(0);
  }

  return (
    <section className="hero" id="inicio" aria-labelledby="hero-title">
      <motion.div
        ref={mediaRef}
        className="hero__media"
        aria-hidden="true"
        style={reduced ? undefined : { x: sx, y: sy, scale: 1.04 }}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        {showVideo ? (
            <video
            ref={videoRef}
            className="hero__video"
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={chosen.poster}
            onError={() => setFailed(true)}
            onCanPlay={(e) => { e.currentTarget.play().catch(() => {}); }}
          >
            {/* WebM first; MP4 H.264 fallback */}
            <source src={chosen.webm} type="video/webm" />
            <source src={chosen.mp4} type="video/mp4" />
          </video>
        ) : (
          <img
            className="hero__image"
            src={chosen.poster}
            alt=""
            width={1280}
            height={720}
            decoding="async"
            fetchPriority="high"
          />
        )}
        {/* final fallback: poster */}
        {!showVideo && !chosen.poster && (
          <img className="hero__image" src={FALLBACK_IMAGE} alt="" />
        )}
      </motion.div>

      <div className="hero__overlay" aria-hidden="true" />

      <div className="container hero__content">
        <motion.div
          className="hero__intro"
          variants={lineContainer}
          initial={reduced ? false : 'hidden'}
          animate="visible"
        >
          <motion.h1 id="hero-title" className="hero__title" variants={lineItem}>
            <span className="hero__title-line">Descubre el Chocó,</span>{' '}
            <span className="hero__title-line">
              <span className="hero__gold">
                conecta
                <HeroSwoosh />
              </span>{' '}
              con su esencia.
            </span>
          </motion.h1>
          <motion.p className="hero__subtitle" variants={lineItem}>
            Explora destinos, descubre lugares increíbles y planifica tu próxima aventura por el
            territorio chocoano.
          </motion.p>
          <motion.div variants={lineItem}>
            <HeroSearch />
          </motion.div>
          <motion.div variants={lineItem}>
            <HeroQuickLinks />
          </motion.div>
        </motion.div>
      </div>

      <HeroWaves />
      <HeroScrollCue targetId={exploreTarget.replace('#', '')} />
    </section>
  );
}
