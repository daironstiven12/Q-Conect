import { BarChart3, FolderOpen, Home, Map, MapPin, Route, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router';
import { motion } from 'motion/react';
import { navigationItems } from '../../config/navigation';
import { useAuth } from '../../features/auth/AuthProvider';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { staggerItemVariants } from '../motion/staggerVariants';

interface NavLinksProps {
  onNavigate?: () => void;
  className?: string;
  layoutScope?: string;
}

const ICONS: Record<string, LucideIcon> = {
  inicio: Home,
  destinos: MapPin,
  'mapa-turistico': Map,
  rutas: Route,
  analisis: BarChart3,
};
const FALLBACK_ICON = FolderOpen;

/** Navigation with icons + sliding underline + hover reaction + active route. */
export function NavLinks({ onNavigate, className = '', layoutScope = 'main' }: NavLinksProps) {
  const reduced = usePrefersReducedMotion(); const { user } = useAuth();
  const items = user ? [...navigationItems, { id: 'analisis', label: 'Análisis', href: '/analisis' }] : navigationItems;
  const underlineKey = `nav-underline-${layoutScope}`;
  const itemVariants = reduced ? undefined : staggerItemVariants;

  const ListTag = reduced ? 'ul' : motion.ul;
  const ItemTag = reduced ? 'li' : motion.li;

  return (
    <ListTag
      className={['qc-nav-links', className].filter(Boolean).join(' ')}
      {...(reduced
        ? {}
        : {
            variants: { visible: { transition: { staggerChildren: 0.05, delayChildren: 0.03 } } },
            initial: 'hidden',
            animate: 'visible',
          })}
    >
      {items.map((item) => {
        const Icon = ICONS[item.id] ?? FALLBACK_ICON;
        return (
          <ItemTag key={item.id} {...(itemVariants ? { variants: itemVariants } : {})}>
            <NavLink
              to={item.href}
              end={item.href === '/'}
              className={({ isActive }) => `qc-nav-link${isActive ? ' is-active' : ''}`}
              onClick={onNavigate}
            >
              {({ isActive }) => (
                <>
                  <Icon className="qc-nav-icon" size={18} strokeWidth={1.7} aria-hidden="true" />
                  <span className="qc-nav-label">{item.label}</span>
                  {isActive &&
                    (reduced ? (
                      <span className="qc-nav-underline qc-nav-underline--static" />
                    ) : (
                      <motion.span
                        className="qc-nav-underline"
                        layoutId={underlineKey}
                        transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                      />
                    ))}
                </>
              )}
            </NavLink>
          </ItemTag>
        );
      })}
    </ListTag>
  );
}
