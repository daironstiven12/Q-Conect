import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './controls';

export interface ConfirmRequest {
  title: string;
  message: React.ReactNode;
  confirmLabel: string;
  danger?: boolean;
  /** Runs the action; a thrown Error's message is shown inside the dialog. */
  action: () => Promise<void>;
  onDone?: () => void;
}

/** Confirmation window for destructive or state-changing actions. */
export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  return request ? <ConfirmWindow key={request.title} request={request} onClose={onClose} /> : null;
}

function ConfirmWindow({ request, onClose }: { request: ConfirmRequest; onClose: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run() {
    setBusy(true);
    setError('');
    try {
      await request.action();
      onClose();
      request.onDone?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo completar la acción.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      open
      onClose={onClose}
      busy={busy}
      role="alertdialog"
      size="sm"
      title={request.title}
      icon={request.danger ? <TriangleAlert size={20} aria-hidden="true" /> : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy} data-autofocus>
            Cancelar
          </Button>
          <Button variant={request.danger ? 'danger' : 'primary'} onClick={run} loading={busy}>
            {request.confirmLabel}
          </Button>
        </>
      }
    >
      <div className={request.danger ? 'gx-confirm gx-confirm--danger' : 'gx-confirm'}>{request.message}</div>
      {error && (
        <p className="gx-alert gx-alert--error" role="alert">
          {error}
        </p>
      )}
    </Modal>
  );
}
