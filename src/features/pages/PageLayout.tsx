import type { ReactNode } from 'react';

/** Shared page shell for maqueta pages. */
export function PageLayout({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children: ReactNode;
}) {
  return (
    <div className="qc-page">
      <header className="container qc-page__header">
        {eyebrow && <p className="qc-eyebrow">{eyebrow}</p>}
        <h1 className="qc-page__title">{title}</h1>
      </header>
      {children}
    </div>
  );
}
