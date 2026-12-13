import { ArrowUpRight, Building2, Landmark, Leaf, MapPin, Route, UtensilsCrossed, type LucideIcon } from 'lucide-react';

interface Topic {
  label: string;
  icon: LucideIcon;
  pregunta: string;
}

/** Topics only phrase a question; the answer always comes from the chat service. */
const TOPICS: readonly Topic[] = [
  { label: 'Destinos turísticos', icon: MapPin, pregunta: '¿Qué destinos turísticos puedo visitar en Quibdó?' },
  { label: 'Rutas y conexiones', icon: Route, pregunta: '¿Qué rutas y conexiones hay desde Quibdó?' },
  { label: 'Gastronomía', icon: UtensilsCrossed, pregunta: '¿Qué comida típica puedo probar en el Chocó?' },
  { label: 'Cultura y patrimonio', icon: Landmark, pregunta: '¿Qué lugares de cultura y patrimonio hay en Quibdó?' },
  { label: 'Municipios', icon: Building2, pregunta: '¿Qué municipios del Chocó puedo conocer?' },
  { label: 'Naturaleza y experiencias', icon: Leaf, pregunta: '¿Qué experiencias de naturaleza hay cerca de Quibdó?' },
];

const SUGERENCIAS = [
  '¿Qué puedo visitar cerca de Quibdó?',
  '¿Cómo llego a Tutunendo?',
  'Háblame de la Catedral San Francisco de Asís',
];

/** First screen: title, short capabilities, topic cards and suggested questions. */
export function ChatWelcome({ onAsk, disabled }: { onAsk: (pregunta: string) => void; disabled: boolean }) {
  return (
    <div className="qcb-welcome">
      <p className="qcb-welcome__eyebrow">Hola, te damos la bienvenida</p>
      <h3 className="qcb-welcome__title">¿Qué te gustaría descubrir del Chocó?</h3>
      <p className="qcb-welcome__text">
        Pregunta por destinos, rutas, cultura o naturaleza. Te respondo con la información disponible en Q-Conecta y te
        llevo a la sección indicada.
      </p>

      <ul className="qcb-topics" aria-label="Temas">
        {TOPICS.map(({ label, icon: Icon, pregunta }) => (
          <li key={label}>
            <button type="button" className="qcb-topic" onClick={() => onAsk(pregunta)} disabled={disabled}>
              <span className="qcb-topic__icon" aria-hidden="true">
                <Icon size={18} />
              </span>
              <span className="qcb-topic__label">{label}</span>
            </button>
          </li>
        ))}
      </ul>

      <p className="qcb-welcome__label" id="qcb-sug-label">
        Preguntas sugeridas
      </p>
      <ul className="qcb-suggest" aria-labelledby="qcb-sug-label">
        {SUGERENCIAS.map((s) => (
          <li key={s}>
            <button type="button" className="qcb-suggest__btn" onClick={() => onAsk(s)} disabled={disabled}>
              <span>{s}</span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
