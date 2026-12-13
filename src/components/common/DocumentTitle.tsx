import { useEffect } from 'react';

/** Sets document.title. Inicio: "Q-Conecta | Turismo en el Chocó"; others: "X | Q-Conecta". */
export function DocumentTitle({ title, home = false }: { title?: string; home?: boolean }) {
  useEffect(() => {
    document.title = home
      ? 'Q-Conecta | Turismo en el Chocó'
      : `${title ?? 'Q-Conecta'} | Q-Conecta`;
  }, [title, home]);
  return null;
}
