import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const SummerClassQR: React.FC = () => {
  const navigate = useNavigate();
  const qrRef = useRef<HTMLDivElement>(null);
  const enquiryUrl = 'https://trampoline.lovable.app/summer-class';

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!qrRef.current) return;

    const svg = qrRef.current.querySelector('svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx?.drawImage(img, 0, 0);

      const link = document.createElement('a');
      link.download = 'letsplay-summer-class-qr.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="min-h-screen bg-white">
      <style>
        {`
          @media print {
            .no-print { display: none !important; }
            .print-container { padding: 0 !important; margin: 0 auto !important; }
            body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          }
        `}
      </style>

      <div className="no-print fixed top-4 left-4 z-10">
        <Button variant="outline" size="sm" onClick={() => navigate('/')} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back
        </Button>
      </div>

      <div className="no-print fixed top-4 right-4 z-10 flex gap-2">
        <Button variant="outline" onClick={handleDownload} className="gap-2">
          <Download className="w-4 h-4" /> Download
        </Button>
        <Button onClick={handlePrint} className="gap-2 bg-amber-500 hover:bg-amber-600">
          <Printer className="w-4 h-4" /> Print
        </Button>
      </div>

      <div className="print-container flex flex-col items-center justify-center min-h-screen p-8">
        <div className="text-center space-y-8 max-w-lg">
          <div className="space-y-2">
            <h1 className="text-5xl md:text-6xl font-black text-amber-500 tracking-tight">
              LETSPLAY
            </h1>
            <p className="text-xl font-bold text-gray-800 tracking-widest uppercase">
              Summer Classes 2025 ☀️
            </p>
          </div>

          <div className="flex justify-center">
            <div ref={qrRef} className="p-6 bg-white border-4 border-amber-300 rounded-3xl shadow-2xl">
              <QRCodeSVG
                value={enquiryUrl}
                size={280}
                level="H"
                includeMargin
                fgColor="#f59e0b"
              />
            </div>
          </div>

          <div className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
              Scan to Register Interest
            </h2>
            <p className="text-lg text-gray-500">
              Point your phone camera at the QR code to fill in the summer class enquiry form!
            </p>
          </div>

          <div className="pt-4">
            <div className="flex items-center justify-center gap-2">
              <div className="h-1 w-12 bg-amber-300 rounded-full" />
              <span className="text-sm font-medium text-gray-500">Fun Starts This Summer! ☀️</span>
              <div className="h-1 w-12 bg-amber-300 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SummerClassQR;
