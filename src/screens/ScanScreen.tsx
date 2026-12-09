import { useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, Keyboard, ScanLine } from 'lucide-react';
import { GlassButton } from '@/components/liquid-glass';
import { ListRow, PrimaryButton, ScreenHeader, Section } from '@/components/ui/primitives';
import { DEMO_STATIONS } from '@/data/stations';
import { useStartCharging } from '@/app/useStartCharging';
import { distanceTo } from '@/state/selectors';
import { isCompatible, useUi, useVehicle } from '@/state/store';

type CamState = 'idle' | 'starting' | 'live' | 'denied' | 'unsupported';

interface BarcodeDetectorLike {
  detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}

/**
 * Scan QR: камера вмикається лише після натискання й дозволу браузера.
 * Розпізнаються коди формату PLUGO:<id станції> (BarcodeDetector, де він є); є демо-сканування й ручний вибір.
 */
export function ScanScreen() {
  const { pop } = useUi();
  const vehicle = useVehicle();
  const start = useStartCharging();
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [cam, setCam] = useState<CamState>('idle');
  const [manual, setManual] = useState(false);

  const stop = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };
  useEffect(() => stop, []);

  const begin = (stationId: string) => {
    stop();
    if (start({ stationId })) useUi.getState().resetStack();
  };

  const enable = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setCam('unsupported');
      return;
    }
    setCam('starting');
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => undefined);
      }
      setCam('live');
    } catch {
      setCam('denied');
    }
  };

  useEffect(() => {
    if (cam !== 'live') return;
    const Ctor = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => BarcodeDetectorLike }).BarcodeDetector;
    if (!Ctor || !video.current) return;
    const det = new Ctor({ formats: ['qr_code'] });
    let alive = true;
    const loop = async () => {
      if (!alive || !video.current) return;
      try {
        const codes = await det.detect(video.current);
        const hit = codes.map((c) => c.rawValue.match(/^PLUGO:([a-z0-9-]+)/i)?.[1]).find(Boolean);
        if (hit && DEMO_STATIONS.some((s) => s.id === hit)) {
          begin(hit);
          return;
        }
      } catch {
        /* кадр ще не готовий */
      }
      window.setTimeout(loop, 400);
    };
    loop();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cam]);

  const demoScan = () => {
    const s = DEMO_STATIONS.filter((x) => x.portsAvailable > 0 && isCompatible(x, vehicle)).sort((a, b) => distanceTo(a) - distanceTo(b))[0];
    if (s) begin(s.id);
  };

  return (
    <div className="flex h-full flex-col bg-bg">
      <ScreenHeader title="Сканувати QR" subtitle="Код на корпусі зарядної станції" onBack={() => { stop(); pop(); }} />
      <div className="relative mx-5 aspect-[3/4] max-h-[52dvh] overflow-hidden rounded-[30px] border border-white/[0.08] bg-[#080a0a]">
        <video ref={video} className={cam === 'live' ? 'absolute inset-0 h-full w-full object-cover' : 'hidden'} playsInline muted />
        {cam !== 'live' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center">
            {cam === 'denied' || cam === 'unsupported' ? <CameraOff size={40} className="text-warning" /> : <Camera size={40} className="text-mint" />}
            <p className="text-[14px] text-muted">
              {cam === 'denied'
                ? 'Доступ до камери не надано. Дозвольте його в налаштуваннях браузера або оберіть станцію вручну.'
                : cam === 'unsupported'
                  ? 'Цей браузер не дає доступу до камери. Скористайтеся ручним вибором.'
                  : cam === 'starting'
                    ? 'Запитуємо дозвіл…'
                    : 'Камера вимкнена. Ми попросимо дозвіл лише після натискання кнопки нижче.'}
            </p>
            {(cam === 'idle' || cam === 'denied') && (
              <PrimaryButton size="md" icon={<Camera />} onClick={enable}>
                Увімкнути камеру
              </PrimaryButton>
            )}
          </div>
        )}
        {/* рамка видошукача */}
        <div className="pointer-events-none absolute inset-[14%] rounded-[26px] border-2 border-mint/70 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]">
          {cam === 'live' && <ScanLine className="absolute inset-x-0 top-1/2 mx-auto size-10 -translate-y-1/2 text-mint" />}
        </div>
      </div>
      <div className="mx-5 mt-4 flex gap-2">
        <GlassButton size="lg" icon={<Keyboard />} iconPosition="start" onClick={() => setManual((m) => !m)}>
          Вручну
        </GlassButton>
        <PrimaryButton className="flex-1" icon={<ScanLine />} onClick={demoScan}>
          Демо-сканування
        </PrimaryButton>
      </div>
      {manual && (
        <div className="scroll-y mt-4 min-h-0 flex-1 pb-8">
          <Section title="Оберіть станцію (код на корпусі)">
            {DEMO_STATIONS.map((s) => (
              <ListRow key={s.id} title={s.name} detail={`PLUGO:${s.id} · ${s.portsAvailable}/${s.portsTotal} вільно`} onClick={s.status === 'offline' ? undefined : () => begin(s.id)} />
            ))}
          </Section>
        </div>
      )}
    </div>
  );
}
