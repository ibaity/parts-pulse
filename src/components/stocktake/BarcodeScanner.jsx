import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Camera, CameraOff, Loader2, ScanLine } from 'lucide-react';

export default function BarcodeScanner({ onDetect }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const lastCodeRef = useRef('');
  const [active, setActive] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');
  const [manual, setManual] = useState('');

  const stop = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setActive(false);
  };

  useEffect(() => () => stop(), []);

  useEffect(() => {
    if (!active) return undefined;
    const detector = new window.BarcodeDetector();
    const timer = setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      try {
        const codes = await detector.detect(video);
        if (!codes.length) {
          lastCodeRef.current = '';
          return;
        }
        const value = codes[0].rawValue;
        if (value && value !== lastCodeRef.current) {
          lastCodeRef.current = value;
          onDetect(value);
        }
      } catch {
        // a frame that cannot be decoded is simply skipped
      }
    }, 250);
    return () => clearInterval(timer);
  }, [active, onDetect]);

  const start = async () => {
    setError('');
    if (!('BarcodeDetector' in window)) {
      setError('هذا المتصفح لا يدعم قراءة الباركود بالكاميرا. استخدم الإدخال اليدوي أو افتح التطبيق في Chrome على الجوال.');
      return;
    }
    setStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setActive(true);
    } catch (err) {
      setError('تعذر تشغيل الكاميرا. اسمح بالوصول للكاميرا أو استخدم الإدخال اليدوي.');
    }
    setStarting(false);
  };

  const turnOff = () => {
    setActive(false);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const submitManual = (e) => {
    e.preventDefault();
    const value = manual.trim();
    if (!value) return;
    setManual('');
    onDetect(value);
  };

  return (
    <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
      <div className="relative aspect-[4/3] bg-[#0b1412] flex items-center justify-center">
        <video ref={videoRef} muted playsInline className={active ? 'w-full h-full object-cover' : 'hidden'} />
        {active && (
          <div className="absolute inset-x-8 top-1/2 -translate-y-1/2 h-24 border-2 border-primary/80 rounded-xl pointer-events-none" />
        )}
        {!active && (
          <div className="text-center px-6">
            <ScanLine className="w-10 h-10 text-white/70 mx-auto mb-2" />
            <p className="text-sm text-white/80">وجّه الكاميرا إلى باركود القطعة</p>
          </div>
        )}
      </div>
      <div className="p-3 space-y-2">
        {active ? (
          <Button variant="outline" onClick={turnOff} className="w-full h-9 rounded-lg gap-2">
            <CameraOff className="w-4 h-4" /> إيقاف الكاميرا
          </Button>
        ) : (
          <Button onClick={start} disabled={starting} className="w-full h-9 rounded-lg gap-2">
            {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
            تشغيل الكاميرا
          </Button>
        )}
        {error && <p className="text-[11px] text-warning leading-relaxed">{error}</p>}
        <form onSubmit={submitManual} className="flex gap-2">
          <Input
            value={manual}
            onChange={(e) => setManual(e.target.value)}
            placeholder="أو أدخل الباركود يدويًا"
            className="h-9 font-mono text-sm"
          />
          <Button type="submit" variant="secondary" className="h-9 rounded-lg shrink-0">إضافة</Button>
        </form>
      </div>
    </div>
  );
}