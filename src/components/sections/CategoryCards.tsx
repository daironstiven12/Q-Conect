import { useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';
import { BookOpen, ChevronRight, Landmark, Trees, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { homeCategories } from '../../mocks/categories';
import type { CategoryIcon } from '../../types/category';

/** Category -> real route. All destination categories filter /destinos; no separate Rutas category. */
const CATEGORY_ROUTES: Record<CategoryIcon, string> = {
  nature: '/destinos',
  culture: '/destinos',
  history: '/destinos',
  recreation: '/destinos',
};

const MotionLink = motion.create(Link);

const ICONS: Record<CategoryIcon, LucideIcon> = {
  nature: Trees,
  culture: BookOpen,
  history: Landmark,
  recreation: BookOpen,
};

const TILT = 7; // degrees

/**
 * Four horizontal visual access cards.
 * 3D tilt + glare + shadow on pointer; arrow advances; links to real routes.
 */
export function CategoryCards() {
  return (
    <section className="categories" id="categorias" aria-label="Categorías">
      <div className="container">
        <ul className="categories__grid">
          {homeCategories.map((category) => {
            const Icon = ICONS[category.icon];
            return (
              <li key={category.id} className="categories__item">
                <CategoryCard
                  Icon={Icon}
                  title={category.title}
                  description={category.description}
                  to={CATEGORY_ROUTES[category.icon]}
                />
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function CategoryCard({
  Icon,
  title,
  description,
  to,
}: {
  Icon: LucideIcon;
  title: string;
  description: string;
  to: string;
}) {
  const reduced = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(false);

  const rx = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const ry = useSpring(useMotionValue(0), { stiffness: 200, damping: 18 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);

  function onPointerMove(e: React.PointerEvent<HTMLElement>) {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width; // 0..1
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * 2 * TILT);
    rx.set(-(py - 0.5) * 2 * TILT);
    gx.set(px * 100);
    gy.set(py * 100);
    setActive(true);
  }

  function reset() {
    rx.set(0);
    ry.set(0);
    gx.set(50);
    gy.set(50);
    setActive(false);
  }

  return (
    <MotionLink
      ref={ref as never}
      to={to}
      className={`category-card${active ? ' is-active' : ''}`}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      {...(reduced
        ? {}
        : {
            style: {
              rotateX: rx,
              rotateY: ry,
              transformStyle: 'preserve-3d',
              transformPerspective: 900,
            },
          })}
    >
      <span className="category-card__icon" aria-hidden="true">
        <Icon size={26} strokeWidth={1.6} />
      </span>
      <h2 className="category-card__title">{title}</h2>
      <p className="category-card__text">{description}</p>
      <span className="category-card__arrow" aria-hidden="true">
        <ChevronRight size={16} strokeWidth={2} />
      </span>
      {!reduced && (
        <motion.span
          className="category-card__glare"
          style={{ ['--gx' as string]: gx, ['--gy' as string]: gy } as React.CSSProperties}
          aria-hidden="true"
        />
      )}
    </MotionLink>
  );
}
