import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { MAX_CHARS, useChat } from './useChat';
import { ChatLauncher } from './components/ChatLauncher';
import { ChatHeader } from './components/ChatHeader';
import { ChatWelcome } from './components/ChatWelcome';
import { ChatMessage } from './components/ChatMessage';
import { ChatTyping } from './components/ChatTyping';
import { ChatComposer } from './components/ChatComposer';

const MOBILE = '(max-width: 575.98px)';
const isMobile = () => typeof window !== 'undefined' && window.matchMedia?.(MOBILE).matches;

/**
 * Q-Conecta assistant. Floating panel on desktop/tablet, full screen on
 * phones (follows the visual viewport so the keyboard never hides the
 * input). Minimize keeps the draft; close also clears it. The history
 * stays for the session in both cases, as before.
 */
export function Chatbot() {
  const chat = useChat();
  const { mensajes, horas, escribiendo, tipoError } = chat;
  const [abierto, setAbierto] = useState(false);
  const reduced = usePrefersReducedMotion();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const minimizar = useCallback(() => {
    setAbierto(false);
    launcherRef.current?.focus();
  }, []);
  const { setInput } = chat;
  const cerrar = useCallback(() => {
    setAbierto(false);
    setInput('');
    launcherRef.current?.focus();
  }, [setInput]);

  // Escape minimizes (keeps everything), as before
  useEffect(() => {
    if (!abierto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') minimizar();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [abierto, minimizar]);

  // focus the field on open (not on phones: it would pop the keyboard)
  useEffect(() => {
    if (abierto && !isMobile()) inputRef.current?.focus({ preventScroll: true });
  }, [abierto]);

  // auto-scroll to the newest message / typing indicator / error (welcome stays at the top)
  const hayMensajes = mensajes.length > 0;
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !abierto) return;
    if (!hayMensajes && !tipoError) {
      el.scrollTop = 0;
      return;
    }
    el.scrollTo({ top: el.scrollHeight, behavior: reduced ? 'auto' : 'smooth' });
  }, [mensajes, hayMensajes, escribiendo, tipoError, abierto, reduced]);

  // phones: full screen that follows the visual viewport (virtual keyboard) + no page scroll behind
  useEffect(() => {
    if (!abierto || !isMobile()) return;
    const vv = window.visualViewport;
    const panel = panelRef.current;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const sync = () => {
      if (!panel || !vv) return;
      panel.style.setProperty('--qcb-vh', `${vv.height}px`);
      panel.style.setProperty('--qcb-top', `${vv.offsetTop}px`);
    };
    sync();
    vv?.addEventListener('resize', sync);
    vv?.addEventListener('scroll', sync);
    return () => {
      document.body.style.overflow = prev;
      vv?.removeEventListener('resize', sync);
      vv?.removeEventListener('scroll', sync);
    };
  }, [abierto]);

  /** Following an internal link: on phones get the panel out of the way. */
  const onNavigate = useCallback(() => {
    if (isMobile()) setAbierto(false);
  }, []);

  const conversando = mensajes.length > 0;
  const motionProps = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.12 } }
    : {
        initial: { opacity: 0, y: 16, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 12, scale: 0.98 },
        transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
      };

  return (
    <>
      <ChatLauncher open={abierto} ongoing={conversando} onToggle={() => (abierto ? minimizar() : setAbierto(true))} buttonRef={launcherRef} />
      <AnimatePresence>
        {abierto && (
          <motion.div
            key="qcb"
            id="qcb-panel"
            ref={panelRef}
            className="qcb-panel"
            role="dialog"
            aria-labelledby="qcb-title"
            {...motionProps}
          >
            <ChatHeader online={chat.online} canReset={conversando} onReset={chat.reiniciar} onMinimize={minimizar} onClose={cerrar} />

            <div className="qcb-scroll" ref={scrollRef}>
              <AnimatePresence mode="wait" initial={false}>
                {conversando ? (
                  <motion.div
                    key="conv"
                    className="qcb-thread"
                    aria-live="polite"
                    aria-relevant="additions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduced ? 0 : 0.18 }}
                  >
                    {mensajes.map((m, i) => (
                      <ChatMessage key={i} mensaje={m} time={horas[i] || undefined} onNavigate={onNavigate} />
                    ))}
                    {escribiendo && <ChatTyping />}
                  </motion.div>
                ) : (
                  <motion.div
                    key="welcome"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0, y: reduced ? 0 : -8 }}
                    transition={{ duration: reduced ? 0 : 0.18 }}
                  >
                    <ChatWelcome onAsk={(q) => void chat.enviar(q)} disabled={escribiendo} />
                  </motion.div>
                )}
              </AnimatePresence>

              {tipoError === 'sin_conexion' && (
                <p className="qcb-alert" role="alert">
                  Sin conexión. Revisa tu red e inténtalo de nuevo.
                </p>
              )}
              {tipoError === 'limite' && (
                <p className="qcb-alert" role="alert">
                  Límite de uso. Espera un momento.
                </p>
              )}
              {tipoError === 'lenta' && (
                <p className="qcb-alert" role="alert">
                  Respuesta lenta. Reintentar.
                </p>
              )}
              {tipoError === 'error' && (
                <div className="qcb-alert qcb-alert--error" role="alert">
                  <p>{chat.error}</p>
                  <button type="button" onClick={chat.reintentar} disabled={escribiendo}>
                    Reintentar
                  </button>
                </div>
              )}
            </div>

            <ChatComposer
              value={chat.input}
              onChange={chat.setInput}
              onSend={() => void chat.enviar()}
              max={MAX_CHARS}
              busy={escribiendo}
              inputRef={inputRef}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
