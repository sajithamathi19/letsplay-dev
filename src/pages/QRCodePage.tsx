import React, { useRef } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Printer, ArrowLeft, Download } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const QRCodePage: React.FC = () => {
  const navigate = useNavigate();
  const qrRef = useRef<HTMLDivElement>(null);
  const waiverUrl = 'https://trampoline.lovable.app';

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
      link.download = 'letsplay-waiver-qr.png';
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Print-only styles */}
      <style>
        {`
          @media print {
            .no-print {
              display: none !important;
            }
            .print-container {
              padding: 0 !important;
              margin: 0 auto !important;
            }
            body {
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
          }
        `}
      </style>

      {/* Back button - hidden when printing */}
      <div className="no-print fixed top-4 left-4 z-10">
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/')}
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </Button>
      </div>

      {/* Action buttons - hidden when printing */}
      <div className="no-print fixed top-4 right-4 z-10 flex gap-2">
        <Button
          variant="outline"
          onClick={handleDownload}
          className="gap-2"
        >
          <Download className="w-4 h-4" />
          Download
        </Button>
        <Button
          onClick={handlePrint}
          className="gap-2 bg-primary hover:bg-primary/90"
        >
          <Printer className="w-4 h-4" />
          Print
        </Button>
      </div>

      {/* Printable QR Code Section */}
      <div className="print-container flex flex-col items-center justify-center min-h-screen p-8">
        <div className="text-center space-y-8 max-w-lg">
          {/* Brand Header */}
          <div className="space-y-2">
            <h1 className="text-5xl md:text-6xl font-black text-primary tracking-tight">
              LETSPLAY
            </h1>
            <p className="text-xl font-bold text-foreground tracking-widest uppercase">
              Trampoline Park
            </p>
          </div>

          {/* QR Code */}
          <div className="flex justify-center">
            <div ref={qrRef} className="p-6 bg-white border-4 border-primary/20 rounded-3xl shadow-2xl">
              <QRCodeSVG
                value={waiverUrl}
                size={280}
                level="H"
                includeMargin
              />
            </div>
          </div>

          {/* Instructions */}
          <div className="space-y-4">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground">
              Scan to Fill Waiver
            </h2>
            <p className="text-lg text-muted-foreground">
              Point your phone camera at the QR code to complete your waiver form before jumping!
            </p>
          </div>

          {/* Decorative Footer */}
          <div className="pt-4">
            <div className="flex items-center justify-center gap-2">
              <div className="h-1 w-12 bg-primary/30 rounded-full" />
              <span className="text-sm font-medium text-muted-foreground">Jump Safe, Play Hard!</span>
              <div className="h-1 w-12 bg-primary/30 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodePage;
