import { Badge, Button, Modal, Muted } from '../../ui/index.js';

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 py-3 border-0 border-t border-solid border-line-soft text-14">
      <Muted as="span">{label}</Muted>
      <b className="text-right font-semibold text-ink">{value}</b>
    </div>
  );
}

/** Modal displaying valid or rejected ticket scan result. */
export function ScanResultModal({ result, gate, onClose, onUndo }) {
  if (!result) return null;
  const isValid = result.kind === 'valid';
  return (
    <Modal
      open={Boolean(result)}
      onClose={onClose}
      label={isValid ? 'Scan result: valid' : 'Scan result: rejected'}
    >
      <div
        className={
          isValid
            ? 'p-6 bg-success-tint border-0 border-b border-solid border-success-line'
            : 'p-6 bg-warning-tint border-0 border-b border-solid border-warning-line'
        }
      >
        <div className="flex items-center justify-between gap-3">
          <Badge tone={isValid ? 'ok' : 'wa'}>{isValid ? 'Valid ticket' : 'Already used'}</Badge>
          <Muted size={13}>Gate {gate}</Muted>
        </div>
        <div
          className={
            isValid
              ? 'text-48 font-semibold tracking-tight mt-3 text-success-deep'
              : 'text-40 font-semibold tracking-tight mt-3 text-warning-deep'
          }
        >
          {isValid ? `Admit ${result.qty}` : 'Do not admit'}
        </div>
      </div>
      <div className="px-6 py-2">
        <Row label="Guest" value={result.guest} />
        <Row label="Reference" value={result.ref} />
        <Row label="Event" value={result.event || 'Rock Night'} />
        {result.firstScan && <Row label="First scanned" value={result.firstScan} />}
      </div>
      <div className="flex gap-3 px-6 pb-6 pt-3">
        {isValid ? (
          <Button variant="ghost" className="flex-1" onClick={onUndo}>
            Undo check-in
          </Button>
        ) : (
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            View booking
          </Button>
        )}
        <Button className="flex-1" onClick={onClose}>
          Scan next
        </Button>
      </div>
    </Modal>
  );
}
