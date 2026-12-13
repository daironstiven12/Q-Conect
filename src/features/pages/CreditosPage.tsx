import { useMemo } from 'react';
import { PageLayout } from './PageLayout';
import { DocumentTitle } from '../../components/common/DocumentTitle';
import { photoCredits } from '../../mocks/destinos';

/** "Créditos de imágenes" generated from src/data/creditos-fotos.json. */
export function CreditosPage() {
  const credits = useMemo(() => photoCredits(), []);
  return (
    <PageLayout title="Créditos de imágenes" eyebrow="Créditos">
      <DocumentTitle title="Créditos de imágenes" />
      <div className="container qc-prose">
        <ul className="qc-creditos">
          {credits.map((c) => (
            <li key={c.id}>
              <strong>{c.id}</strong> — {c.autor} · {c.licencia}{' '}
              {c.tipo === 'propia' ? <span className="qc-credito-tipo">propia (Foto)</span> : <span className="qc-credito-tipo">referencial</span>}
              {c.url_fuente && <> · <a href={c.url_fuente} target="_blank" rel="noopener noreferrer">fuente</a></>}
            </li>
          ))}
        </ul>
        <p className="qc-map__notice">Las fotos propias llevan «Foto: Dairon Orejuela»; las referenciales mantienen autor + licencia de la fuente. No se usan fotos de la Guía Turística Chocó (MinCIT).</p>
      </div>
    </PageLayout>
  );
}
