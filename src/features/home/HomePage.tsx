import { Hero } from '../../components/sections/Hero';
import { CategoryCards } from '../../components/sections/CategoryCards';
import { EditorialSection } from '../../components/sections/EditorialSection';
import { ForceGraph } from '../destinations/ForceGraph';
import { MapFeature } from '../map/MapFeature';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { Link } from 'react-router';

function MapSection() {
  return (
    <section className="map-section" id="mapa" aria-labelledby="map-title">
      <div className="container">
        <p className="qc-eyebrow">Explora el territorio</p>
        <h2 id="map-title" className="map-section__title">
          Mapa Turístico
        </h2>
        <MapFeature compact className="qc-map--home" />
        <div className="map-section__actions">
          <Link className="btn qc-btn-primary" to="/mapa-turistico">
            Ver mapa completo <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Q-Conecta home — maqueta; order: hero, what we do, who we are, scene, map. */
export function HomePage() {
  return (
    <>
      <DocumentTitle home />
      <Hero />
      <CategoryCards />
      <EditorialSection />
      <ForceGraph />
      <MapSection />
    </>
  );
}
