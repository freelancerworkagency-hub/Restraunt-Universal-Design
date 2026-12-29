import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Printer,
  QrCode,
  ScanLine,
  Smartphone,
  UtensilsCrossed,
  X,
} from 'lucide-react';

const TABLE_PRESETS = [
  'T1',
  'T2',
  'T3',
  'T4',
  'T5',
  'T6',
  'T7',
  'T8',
  'Booth 1',
  'Booth 2',
  'Patio 1',
  'Patio 2',
];

interface TableQrModalProps {
  isOpen: boolean;
  brandName: string;
  initialTable?: string;
  initialTab?: 'generate' | 'simulate';
  onClose: () => void;
  onStartTableOrder: (tableNumber: string) => void;
}

export function TableQrModal({
  isOpen,
  brandName,
  initialTable = 'T4',
  initialTab = 'generate',
  onClose,
  onStartTableOrder,
}: TableQrModalProps) {
  const [tab, setTab] = useState<'generate' | 'simulate'>(initialTab);
  const [tableNumber, setTableNumber] = useState(initialTable);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  // Simulator state
  const [scanStage, setScanStage] = useState<'idle' | 'scanning' | 'detected'>('idle');
  const timerRef = useRef<number[]>([]);

  const cleanTable = useMemo(() => {
    const cleaned = tableNumber.replace(/[^a-zA-Z0-9\s-]/g, '').trim().slice(0, 20);
    return cleaned || 'T1';
  }, [tableNumber]);

  const tableUrl = useMemo(() => {
    const base = typeof window !== 'undefined' ? window.location.origin : 'https://example.com';
    return `${base}/?table=${encodeURIComponent(cleanTable)}`;
  }, [cleanTable]);

  useEffect(() => {
    if (!isOpen) return;
    setTab(initialTab);
    if (initialTable) setTableNumber(initialTable);
    setScanStage('idle');
  }, [isOpen, initialTab, initialTable]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    QRCode.toDataURL(tableUrl, {
      width: 360,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
      errorCorrectionLevel: 'M',
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, tableUrl]);

  useEffect(() => {
    return () => {
      timerRef.current.forEach((id) => window.clearTimeout(id));
      timerRef.current = [];
    };
  }, []);

  if (!isOpen) return null;

  const clearTimers = () => {
    timerRef.current.forEach((id) => window.clearTimeout(id));
    timerRef.current = [];
  };

  const startSimulatedScan = () => {
    clearTimers();
    setScanStage('scanning');
    const t1 = window.setTimeout(() => {
      setScanStage('detected');
    }, 1550);
    timerRef.current.push(t1);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(tableUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#E6E6E2';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    ctx.fillStyle = '#6E6E6A';
    ctx.font = '600 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brandName.toUpperCase(), canvas.width / 2, 92);

    ctx.fillStyle = '#111111';
    ctx.font = '800 54px sans-serif';
    ctx.fillText(`TABLE ${cleanTable}`, canvas.width / 2, 160);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 110, 200, 380, 380);
      ctx.fillStyle = '#111111';
      ctx.font = '700 26px sans-serif';
      ctx.fillText('Scan to Order from Your Phone', canvas.width / 2, 636);
      ctx.fillStyle = '#6E6E6A';
      ctx.font = '500 18px sans-serif';
      ctx.fillText('Browse menu · Customize dishes · Pay instantly', canvas.width / 2, 676);

      const link = document.createElement('a');
      link.download = `table-${cleanTable.toLowerCase().replace(/\s+/g, '-')}-qr.png`;
      link.href = canvas.toDataURL('image/png');
      document.body.appendChild(link);
      link.click();
      link.remove();
    };
    img.src = qrDataUrl;
  };

  const handlePrintTent = () => {
    if (!qrDataUrl) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const escape = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      iframe.remove();
      return;
    }
    doc.open();
    doc.write(`<!doctype html><html><head><title>Table ${escape(cleanTable)} QR</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, sans-serif; display:flex; align-items:center; justify-content:center; min-height:100vh; margin:0; background:#fff; color:#111; }
        .card { width:340px; border:2px solid #111; border-radius:20px; padding:32px 28px; text-align:center; }
        .brand { font-size:12px; letter-spacing:0.14em; text-transform:uppercase; color:#666; margin:0 0 8px; font-weight:700; }
        .tbl { font-size:38px; font-weight:800; margin:0 0 18px; letter-spacing:-0.02em; }
        img { width:240px; height:240px; display:block; margin:0 auto 18px; }
        .cta { font-size:16px; font-weight:700; margin:0 0 6px; }
        .sub { font-size:12px; color:#666; margin:0; }
      </style></head><body>
      <div class="card">
        <p class="brand">${escape(brandName)}</p>
        <p class="tbl">Table ${escape(cleanTable)}</p>
        <img src="${qrDataUrl}" alt="Table QR Code" />
        <p class="cta">Scan to Order</p>
        <p class="sub">No app download · Served directly to your table</p>
      </div></body></html>`);
    doc.close();
    iframe.onload = () => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      window.setTimeout(() => iframe.remove(), 1200);
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111111]/55 backdrop-blur-[2px] sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="table-qr-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl border border-[#E6E6E2] shadow-2xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="sm:hidden pt-2 pb-1 flex justify-center shrink-0">
          <span className="w-9 h-1 rounded-full bg-[#D4D4D0]" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#E6E6E2] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-[#F5F5F3] border border-[#E6E6E2] flex items-center justify-center text-[#111111] shrink-0">
              <QrCode className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 id="table-qr-title" className="text-sm sm:text-base font-bold text-[#111111] truncate">
                Table QR Self-Ordering
              </h2>
              <p className="text-[11px] text-[#6E6E6A] truncate">
                Generate table tent QR codes or simulate scanning from a phone
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Table QR modal"
            className="w-8 h-8 rounded-full hover:bg-[#F2F2EF] flex items-center justify-center text-[#555552]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-4 sm:px-5 pt-2.5 pb-2 border-b border-[#EFEFEC] shrink-0">
          <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#F2F2EF]">
            <button
              type="button"
              onClick={() => {
                clearTimers();
                setScanStage('idle');
                setTab('generate');
              }}
              className={`h-8 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'generate'
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-[#6E6E6A] hover:text-[#111111]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Generate QR</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('simulate')}
              className={`h-8 rounded-md text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                tab === 'simulate'
                  ? 'bg-white text-[#111111] shadow-sm'
                  : 'text-[#6E6E6A] hover:text-[#111111]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>Simulate Phone Scan</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-4">
          {/* Table Selector (shared across tabs) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="qr-table-input" className="text-[11px] font-semibold text-[#111111]">
                Select or enter table
              </label>
              <input
                id="qr-table-input"
                type="text"
                maxLength={20}
                value={tableNumber}
                onChange={(e) => {
                  setTableNumber(e.target.value);
                  setScanStage('idle');
                }}
                placeholder="e.g., T4"
                className="w-28 h-7 px-2.5 rounded-lg border border-[#DCDCD7] text-xs font-semibold text-[#111111] text-center focus:outline-none focus:border-[#111111]"
              />
            </div>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
              {TABLE_PRESETS.map((preset) => {
                const active = cleanTable.toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setTableNumber(preset);
                      setScanStage('idle');
                    }}
                    className={`h-7 px-2.5 rounded-md border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-[#111111] border-[#111111] text-white'
                        : 'bg-white border-[#E2E2DE] text-[#555552] hover:border-[#111111]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {tab === 'generate' ? (
            <div className="space-y-3.5">
              {/* Printable Table Tent Preview */}
              <div className="rounded-2xl border border-[#E6E6E2] bg-[#F8F8F6] p-5 flex flex-col items-center text-center">
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6E6E6A]">
                  {brandName}
                </p>
                <p className="font-display text-2xl font-bold text-[#111111] tracking-tight mt-0.5">
                  Table {cleanTable}
                </p>
                <div className="mt-3 p-3 rounded-xl bg-white border border-[#E6E6E2] shadow-sm">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR code for Table ${cleanTable}`}
                      className="w-44 h-44 block"
                    />
                  ) : (
                    <div className="w-44 h-44 flex items-center justify-center text-xs text-[#8A8A85]">
                      Generating QR...
                    </div>
                  )}
                </div>
                <p className="text-xs font-semibold text-[#111111] mt-3">
                  Scan to browse &amp; order from your phone
                </p>
                <p className="text-[10px] text-[#767672] mt-0.5 break-all max-w-full px-2">
                  {tableUrl}
                </p>
              </div>

              {/* Actions */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={!qrDataUrl}
                  className="h-9 rounded-lg border border-[#DCDCD7] bg-white hover:border-[#111111] text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="h-9 rounded-lg border border-[#DCDCD7] bg-white hover:border-[#111111] text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Copied' : 'Copy Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintTent}
                  disabled={!qrDataUrl}
                  className="h-9 rounded-lg border border-[#DCDCD7] bg-white hover:border-[#111111] text-xs font-semibold text-[#111111] inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setTab('simulate');
                  startSimulatedScan();
                }}
                className="w-full h-10 rounded-xl text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                style={{ backgroundColor: 'var(--accent)' }}
              >
                <ScanLine className="w-4 h-4" />
                <span>Simulate Scanning Table {cleanTable}</span>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center space-y-3.5">
              {/* Minimalist Phone Camera Simulator */}
              <div className="w-full max-w-[260px] rounded-[28px] border-[6px] border-[#111111] bg-[#161615] p-3 text-white shadow-xl">
                <div className="flex items-center justify-between text-[10px] text-white/70 px-1 mb-2.5">
                  <span className="inline-flex items-center gap-1">
                    <Camera className="w-3 h-3" />
                    Camera
                  </span>
                  <span className="tabular-nums">Table {cleanTable}</span>
                </div>

                {/* Viewfinder */}
                <div className="relative aspect-square rounded-2xl bg-[#222220] flex items-center justify-center overflow-hidden p-5">
                  <div className="relative w-full h-full flex items-center justify-center">
                    {qrDataUrl && (
                      <img
                        src={qrDataUrl}
                        alt={`Simulated camera view of Table ${cleanTable} QR`}
                        className={`w-full h-full object-contain rounded-lg transition-all duration-300 ${
                          scanStage === 'detected' ? 'opacity-30 scale-95' : 'opacity-95'
                        }`}
                      />
                    )}

                    {/* Corner Brackets */}
                    <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2 border-white rounded-tl-md" />
                    <span className="absolute top-0 right-0 w-5 h-5 border-t-2 border-r-2 border-white rounded-tr-md" />
                    <span className="absolute bottom-0 left-0 w-5 h-5 border-b-2 border-l-2 border-white rounded-bl-md" />
                    <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2 border-white rounded-br-md" />

                    {/* Animated Scan Beam */}
                    {scanStage === 'scanning' && (
                      <span
                        className="absolute inset-x-1 top-1 h-0.5 rounded-full animate-qr-sweep"
                        style={{
                          backgroundColor: '#34D399',
                          boxShadow: '0 0 12px 2px rgba(52,211,153,0.75)',
                        }}
                      />
                    )}

                    {/* Lock-On Success State */}
                    {scanStage === 'detected' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
                        <span className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center mb-2 shadow-lg">
                          <CheckCircle2 className="w-6 h-6" />
                        </span>
                        <p className="text-xs font-bold text-white">Table {cleanTable} Detected</p>
                        <p className="text-[10px] text-white/75 mt-0.5">Menu ready for self-ordering</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Phone Status Footer */}
                <div className="mt-3 px-1">
                  {scanStage === 'idle' && (
                    <button
                      type="button"
                      onClick={startSimulatedScan}
                      className="w-full h-9 rounded-xl bg-white text-[#111111] text-xs font-bold hover:bg-[#F2F2EF] transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <ScanLine className="w-3.5 h-3.5" />
                      <span>Tap to Scan QR</span>
                    </button>
                  )}
                  {scanStage === 'scanning' && (
                    <div className="h-9 rounded-xl bg-white/10 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                      <span>Reading table QR...</span>
                    </div>
                  )}
                  {scanStage === 'detected' && (
                    <button
                      type="button"
                      onClick={() => {
                        onStartTableOrder(cleanTable);
                        onClose();
                      }}
                      className="w-full h-9 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      <UtensilsCrossed className="w-3.5 h-3.5" />
                      <span>Open Menu · Table {cleanTable}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] text-[#6E6E6A]">
                {scanStage === 'detected' ? (
                  <button
                    type="button"
                    onClick={startSimulatedScan}
                    className="underline hover:text-[#111111]"
                  >
                    Scan again
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onStartTableOrder(cleanTable);
                      onClose();
                    }}
                    className="underline hover:text-[#111111]"
                  >
                    Skip simulator &amp; order at Table {cleanTable}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
