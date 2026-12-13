/** Assistant "writing" indicator: three soft dots. */
export function ChatTyping() {
  return (
    <div className="qcb-row qcb-row--asistente" role="status">
      <div className="qcb-typing">
        <span />
        <span />
        <span />
        <span className="visually-hidden">Q-Conecta está escribiendo</span>
      </div>
    </div>
  );
}
