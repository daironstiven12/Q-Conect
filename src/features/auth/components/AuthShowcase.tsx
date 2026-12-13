import { MapPin, Route, Users, type LucideIcon } from 'lucide-react';

export type AuthShowcaseVariant = 'acceso' | 'registro';

/** Existing photo (stilt houses, canoe and river at dusk) reused from the home hero posters. */
const SHOWCASE_PHOTO = '/video/portada3-poster.webp';

const COPY: Record<AuthShowcaseVariant, { title: string; text: string }> = {
  acceso: {
    title: 'Conectividad turística del Chocó',
    text: 'Explora destinos, rutas y experiencias del departamento en un solo lugar.',
  },
  registro: {
    title: 'Conectamos el Chocó contigo',
    text: 'Crea tu cuenta y comienza a descubrir destinos, rutas y experiencias del territorio.',
  },
};

const FEATURES: readonly { icon: LucideIcon; label: string }[] = [
  { icon: MapPin, label: 'Destinos turísticos' },
  { icon: Route, label: 'Rutas y conexiones' },
  { icon: Users, label: 'Desarrollo local' },
];

/** Left photo panel shared by the auth screens (hidden on small screens). */
export function AuthShowcase({ variant }: { variant: AuthShowcaseVariant }) {
  const copy = COPY[variant];
  return (
    <aside className={`auth-showcase auth-showcase--${variant}`} aria-label="Q-Conecta">
      <img className="auth-showcase__photo" src={SHOWCASE_PHOTO} alt="" fetchPriority="high" />
      <div className="auth-showcase__overlay" aria-hidden="true" />

      <div className="auth-showcase__card">
        <p className="auth-showcase__brand">Q-Conecta</p>
        <h2 className="auth-showcase__title">{copy.title}</h2>
        <p className="auth-showcase__text">{copy.text}</p>
        <ul className="auth-showcase__features">
          {FEATURES.map(({ icon: Icon, label }) => (
            <li key={label} className="auth-showcase__feature">
              <span className="auth-showcase__feature-icon" aria-hidden="true">
                <Icon size={22} strokeWidth={1.9} />
              </span>
              <span className="auth-showcase__feature-label">{label}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* green + yellow curve dividing photo and form */}
      <svg className="auth-showcase__curve" viewBox="0 0 200 1000" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="auth-curve--green" d="M84 0 C 4 260, 160 560, 40 1000 L76 1000 C 196 560, 40 260, 120 0 Z" />
        <path className="auth-curve--yellow" d="M120 0 C 40 260, 196 560, 76 1000 L88 1000 C 208 560, 54 260, 136 0 Z" />
        <path className="auth-curve--paper" d="M136 0 C 54 260, 208 560, 88 1000 L200 1000 L200 0 Z" />
      </svg>
    </aside>
  );
}
