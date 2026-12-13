import type { ReactNode } from 'react';

/** Contenedor de formulario + validación + errores junto a cada campo (react-hook-form). */
export function Formulario({ onSubmit, children, errorGeneral }: { onSubmit: (e: React.FormEvent) => void; children: ReactNode; errorGeneral?: string }) {
  return (<form className="qc-form" noValidate onSubmit={onSubmit}>{errorGeneral && <div className="qc-alert qc-alert--error" role="alert">{errorGeneral}</div>}{children}</form>);
}
