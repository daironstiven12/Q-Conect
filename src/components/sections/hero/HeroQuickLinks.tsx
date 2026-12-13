import { ArrowRight, Map, MapPin, Route, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { homeQuickLinks, type HomeQuickLink } from '../../../config/navigation';

const ICONS: Record<HomeQuickLink['id'], LucideIcon> = {
  destinos: MapPin,
  rutas: Route,
  explorar: Map,
};

/** Three glass quick-access cards under the hero search; each card is one link. */
export function HeroQuickLinks() {
  return (
    <nav className="hero-quick" aria-label="Accesos rápidos">
      <ul className="hero-quick__list">
        {homeQuickLinks.map((item) => {
          const Icon = ICONS[item.id];
          return (
            <li key={item.id}>
              <Link className="hero-quick__card" to={item.href}>
                <span className="hero-quick__icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={2} />
                </span>
                <span className="hero-quick__text">
                  <span className="hero-quick__title">{item.title}</span>
                  <span className="hero-quick__subtitle">{item.subtitle}</span>
                </span>
                <ArrowRight className="hero-quick__arrow" size={20} strokeWidth={2} aria-hidden="true" />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
