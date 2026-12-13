import { Link } from 'react-router';
import { motion } from 'motion/react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

/**
 * "Quiénes somos" editorial block, three columns:
 * (a) three inclined parallelogram photos (tucán, cascada, catedral) + decorative leaves;
 * (b) label + title + description + "Conoce más →" -> /destinos;
 * (c) handwritten sustainable phrase (once) + gold stroke + faint abstract backdrop.
 */
export function EditorialSection() {
  const reduced = usePrefersReducedMotion();
  const Photo = reduced ? 'img' : motion.img;
  const reveal = reduced
    ? {}
    : {
        initial: { opacity: 0, y: 28, rotateX: 6, z: -40 },
        whileInView: { opacity: 1, y: 0, rotateX: 0, z: 0 },
        viewport: { once: true, amount: 0.2 },
        transition: { duration: 0.6, ease: 'easeOut' as const },
      };

  return (
    <section className="editorial" id="quienes-somos" aria-labelledby="editorial-title">
      <div className="container editorial__inner">
        {/* (a) inclined parallelogram trio */}
        <div className="editorial__media">
          <Leaves />
          <Photo
            className="editorial__photo editorial__photo--main"
            src="/images/tucan.webp"
            alt="Tucán"
            width={1140}
            height={760}
            loading="lazy"
            decoding="async"
            {...reveal}
          />
          <Photo
            className="editorial__photo editorial__photo--secondary"
            src="/images/cascada.webp"
            alt="Cascada en la selva"
            width={900}
            height={1200}
            loading="lazy"
            decoding="async"
            {...reveal}
          />
          <Photo
            className="editorial__photo editorial__photo--tertiary"
            src="/images/catedral.webp"
            alt="Catedral de San Francisco de Asís, Quibdó"
            width={960}
            height={1200}
            loading="lazy"
            decoding="async"
            {...reveal}
          />
        </div>

        {/* (b) copy */}
        <div className="editorial__content">
          <p className="qc-eyebrow">Quiénes somos</p>
          <h2 id="editorial-title" className="editorial__title">
            Conectando destinos, descubriendo el Chocó
          </h2>
          <p className="editorial__text">
            Somos un sistema de información turística que te permite conocer, explorar y planificar
            tus recorridos por Quibdó y sus alrededores, a través de la conectividad y la teoría de
            grafos.
          </p>
          <Link className="btn qc-btn-primary editorial__cta" to="/destinos">
            Conoce más <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* (c) sustainable handwritten phrase (once) */}
        <aside className="editorial__sustainable" aria-label="Turismo sostenible">
          <SustainableBackdrop />
          <span className="editorial__sustainable-leaf" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path
                d="M12 21C7 18 4 13 5 8c5 0 9 2 11 7 1-4-1-8-4-10 4 1 7 5 8 9 .5 4-2 8-8 7z"
                fill="currentColor"
              />
            </svg>
          </span>
          <p className="editorial__sustainable-text">Turismo sostenible para un Chocó mejor</p>
        </aside>
      </div>
    </section>
  );
}

function Leaves() {
  return (
    <svg className="editorial__leaves" viewBox="0 0 200 200" aria-hidden="true" focusable="false">
      <path d="M20 30 C40 8 70 14 78 34 C60 40 38 44 20 30Z" fill="#6B986C" opacity="0.5" />
      <path
        d="M150 150 C175 138 198 152 196 176 C172 182 152 174 150 150Z"
        fill="#D5A83F"
        opacity="0.5"
      />
      <path d="M160 20 C180 6 198 18 196 38 C176 44 160 34 160 20Z" fill="#D5A83F" opacity="0.4" />
    </svg>
  );
}

function SustainableBackdrop() {
  // Faint abstract organic silhouette — NOT an invented territorial map.
  return (
    <svg
      className="editorial__sustainable-bg"
      viewBox="0 0 200 200"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M100 18 C150 24 178 62 170 112 C162 158 130 184 100 184 C70 184 38 158 30 112 C22 62 50 24 100 18Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        opacity="0.12"
      />
      <path
        d="M100 184 C100 130 100 80 100 22"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
        opacity="0.12"
      />
    </svg>
  );
}
