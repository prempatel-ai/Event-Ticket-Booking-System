import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { CHECKIN_GATES } from '../../api/fixtures/checkInSample.js';
import { Badge, Button, Card, Input, Muted, Segmented, Select } from '../../ui/index.js';

const MODES = [
  { value: 'scan', label: 'Scan QR' },
  { value: 'code', label: 'Enter code' },
];

function decodeFrame(video, canvas) {
  if (!video || !canvas || video.readyState < 2) return '';
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return jsQR(img.data, img.width, img.height)?.data?.trim() || '';
}

function useCameraScanner({ onScanCode, paused }) {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const onScanRef = useRef(onScanCode);
  const lastScanRef = useRef({ code: '', at: 0 });
  const [cameraOn, setCameraOn] = useState(false);
  const [camError, setCamError] = useState('');

  useEffect(() => { onScanRef.current = onScanCode; }, [onScanCode]);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOn(false);
  };

  const startCamera = async () => {
    setCamError('');
    if (!navigator.mediaDevices?.getUserMedia) return setCamError('Camera API is not supported in this browser.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) { videoRef.current.srcObject = stream; await videoRef.current.play(); }
      setCameraOn(true);
    } catch { setCamError('Camera permission denied or no camera found.'); }
  };

  useEffect(() => stopCamera, []);

  useEffect(() => {
    if (!cameraOn || paused) return undefined;
    const id = setInterval(() => {
      const value = decodeFrame(videoRef.current, canvasRef.current);
      if (!value) return;
      const now = Date.now();
      if (lastScanRef.current.code === value && now - lastScanRef.current.at < 2500) return;
      lastScanRef.current = { code: value, at: now };
      onScanRef.current?.(value);
    }, 250);
    return () => clearInterval(id);
  }, [cameraOn, paused]);

  return { videoRef, canvasRef, cameraOn, camError, startCamera, stopCamera };
}

function ViewfinderFrame({ videoRef, canvasRef, cameraOn, paused, camError }) {
  return (
    <div className="relative h-56 sm:h-80 mt-3.5 sm:mt-4 rounded-12 bg-ink grid place-items-center overflow-hidden">
      <video ref={videoRef} muted playsInline className={cameraOn ? 'absolute inset-0 w-full h-full object-cover' : 'hidden'} />
      <canvas ref={canvasRef} className="hidden" />
      <span className="absolute z-10 top-2.5 left-2.5 sm:top-3 sm:left-3 bg-surface/20 backdrop-blur-xs text-surface text-11 sm:text-12 font-medium px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-6">
        {cameraOn ? (paused ? 'Scan paused' : 'Scanning live…') : 'Camera ready'}
      </span>
      <div className="relative z-10 w-32 h-32 sm:w-44 sm:h-44 grid place-items-center pointer-events-none">
        <span className="absolute top-0 left-0 w-6 h-6 sm:w-7 sm:h-7 border-0 border-t-2 border-l-2 border-solid border-surface rounded-tl-8" />
        <span className="absolute top-0 right-0 w-6 h-6 sm:w-7 sm:h-7 border-0 border-t-2 border-r-2 border-solid border-surface rounded-tr-8" />
        <span className="absolute bottom-0 left-0 w-6 h-6 sm:w-7 sm:h-7 border-0 border-b-2 border-l-2 border-solid border-surface rounded-bl-8" />
        <span className="absolute bottom-0 right-0 w-6 h-6 sm:w-7 sm:h-7 border-0 border-b-2 border-r-2 border-solid border-surface rounded-br-8" />
        <span className={`w-24 sm:w-36 h-0.5 bg-brand-light rounded-full ${cameraOn ? 'animate-pulse' : ''}`} />
      </div>
      <span className="absolute z-10 bottom-2.5 sm:bottom-3 inset-x-4 text-center text-field text-11 sm:text-13 leading-snug">
        {camError || (cameraOn ? 'Point camera at the guest QR code' : 'Tap Start camera or Enter code to check in')}
      </span>
    </div>
  );
}

function ScanViewfinder({ onSimulate, onScanCode, paused = false, showDemoControls = false }) {
  const { videoRef, canvasRef, cameraOn, camError, startCamera, stopCamera } = useCameraScanner({ onScanCode, paused });

  return (
    <>
      <ViewfinderFrame videoRef={videoRef} canvasRef={canvasRef} cameraOn={cameraOn} paused={paused} camError={camError} />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 mt-3.5">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Button variant={cameraOn ? 'ghost' : 'primary'} onClick={cameraOn ? stopCamera : startCamera} className="w-full sm:w-auto h-11 sm:h-10 text-15 sm:text-14">
            {cameraOn ? 'Stop camera' : 'Start camera'}
          </Button>
          {showDemoControls && (
            <>
              <Button variant="ghost" size="sm" onClick={() => onSimulate('valid')}>Test valid scan</Button>
              <Button variant="ghost" size="sm" onClick={() => onSimulate('used')}>Test duplicate</Button>
            </>
          )}
        </div>
        <Muted size={12} className="text-center sm:text-right">{cameraOn ? 'Camera active' : 'Scanner standby'}</Muted>
      </div>
    </>
  );
}

function CodeMatchRow({ t, onCheckIn }) {
  const label = t.status === 'confirmed' ? 'Confirmed' : t.status === 'used' ? 'Used' : 'Cancelled';
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 border border-solid border-line rounded-12 px-4 py-3.5">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <b className="text-14 text-ink">{t.ref}</b>
          <Badge tone={t.status === 'confirmed' ? 'ok' : 'ps'}>{label}</Badge>
        </div>
        <Muted size={13} className="mt-0.5 truncate">{t.guest} · {t.qty} {t.qty === 1 ? 'ticket' : 'tickets'} · {t.event}</Muted>
      </div>
      <Button variant={t.status === 'confirmed' ? 'primary' : 'ghost'} disabled={t.status !== 'confirmed'} onClick={() => onCheckIn(t)} className="w-full sm:w-auto shrink-0">
        Check in
      </Button>
    </div>
  );
}

function CodeLookup({ code, onCode, matches, onCheckIn }) {
  return (
    <div className="mt-5">
      <Input
        id="ticket-code" label="Ticket code" value={code} onChange={(e) => onCode(e.target.value)}
        placeholder="EVT-8F3" hint="Printed under the QR code on the ticket and in the confirmation email."
      />
      <div className="mt-5 text-13 font-bold text-ink">{matches.length} {matches.length === 1 ? 'match' : 'matches'}</div>
      <div className="flex flex-col gap-2.5 mt-2.5">
        {matches.map((t) => <CodeMatchRow key={t.ref} t={t} onCheckIn={onCheckIn} />)}
      </div>
    </div>
  );
}

/** Scanner / manual ticket-code entry card for Gate check-in. */
export function ScannerCard({ mode, onMode, gate, onGate, code, onCode, matches, onCheckIn, onSimulate, onScanCode, paused = false, showDemoControls = false }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <Segmented label="Check-in mode" options={MODES} value={mode} onChange={onMode} />
        <div className="flex items-center gap-2 shrink-0">
          <Muted as="span" size={14} className="hidden sm:inline">Gate</Muted>
          <Select aria-label="Gate" options={CHECKIN_GATES} value={gate} onChange={(e) => onGate(e.target.value)} className="w-28 sm:w-32" />
        </div>
      </div>
      {mode === 'scan'
        ? <ScanViewfinder onSimulate={onSimulate} onScanCode={onScanCode} paused={paused} showDemoControls={showDemoControls} />
        : <CodeLookup code={code} onCode={onCode} matches={matches} onCheckIn={onCheckIn} />}
    </Card>
  );
}
