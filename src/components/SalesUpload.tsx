import React, { useState, useCallback, useEffect } from 'react';
import { format } from 'date-fns';
import { Upload, FileSpreadsheet, Trash2, Calendar as CalendarIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { uploadSalesData, getSalesUploads, deleteSalesUpload, SalesUpload as SalesUploadType } from '@/lib/salesService';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface SalesUploadProps {
  storeType: 'trampoline' | 'vr';
  isSuperAdmin?: boolean;
}

const SalesUpload: React.FC<SalesUploadProps> = ({ storeType, isSuperAdmin = false }) => {
  const [uploads, setUploads] = useState<SalesUploadType[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadDate, setUploadDate] = useState<Date>(new Date());
  const [deleteTarget, setDeleteTarget] = useState<SalesUploadType | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const loadUploads = useCallback(async () => {
    setIsLoading(true);
    const data = await getSalesUploads(storeType);
    setUploads(data);
    setIsLoading(false);
  }, [storeType]);

  useEffect(() => {
    loadUploads();
  }, [loadUploads]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/octet-stream',
    ];
    const isExcel = validTypes.includes(file.type) || 
                    file.name.endsWith('.xls') || 
                    file.name.endsWith('.xlsx');
    
    if (!isExcel) {
      toast.error('Please upload an Excel file (.xls or .xlsx)');
      return;
    }

    setIsUploading(true);
    const result = await uploadSalesData(file, storeType, uploadDate);
    setIsUploading(false);

    if (result.success) {
      toast.success(`Uploaded ${result.recordCount} transactions successfully!`);
      loadUploads();
    } else {
      toast.error(`Upload failed: ${result.error}`);
    }

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    
    const result = await deleteSalesUpload(deleteTarget.id);
    if (result.success) {
      toast.success('Upload deleted successfully');
      loadUploads();
    } else {
      toast.error(`Delete failed: ${result.error}`);
    }
    setDeleteTarget(null);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  return (
    <div className="space-y-6">
      {/* Upload Section */}
      <div className="bg-card rounded-2xl border border-border/50 p-6">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Upload className="w-5 h-5 text-primary" />
          Upload Daily Sales Report
        </h3>
        
        <div className="flex flex-wrap items-end gap-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Report Date</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[200px] justify-start text-left font-normal",
                    !uploadDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {uploadDate ? format(uploadDate, 'PPP') : 'Select date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0 z-50" align="start">
                <Calendar
                  mode="single"
                  selected={uploadDate}
                  onSelect={(date) => date && setUploadDate(date)}
                  disabled={(date) => date > new Date()}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">Excel File</label>
            <div className="flex items-center gap-2">
              <Input
                ref={fileInputRef}
                type="file"
                accept=".xls,.xlsx"
                onChange={handleFileSelect}
                disabled={isUploading}
                className="max-w-[300px]"
              />
              {isUploading && (
                <RefreshCw className="w-5 h-5 animate-spin text-primary" />
              )}
            </div>
          </div>
        </div>

        <p className="text-xs text-muted-foreground mt-3">
          Upload bill-wise Excel report. The system will parse transactions and match card numbers with waiver data.
        </p>
      </div>

      {/* Upload History */}
      <div className="bg-card rounded-2xl border border-border/50 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-primary" />
            Upload History
          </h3>
          <Button variant="ghost" size="sm" onClick={loadUploads} disabled={isLoading}>
            <RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />
          </Button>
        </div>

        {isLoading ? (
          <div className="text-center py-8 text-muted-foreground">Loading...</div>
        ) : uploads.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <FileSpreadsheet className="w-12 h-12 mx-auto mb-2 opacity-50" />
            No uploads yet
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 border-b border-border">
                <tr>
                  <th className="text-left p-3 font-semibold">Date</th>
                  <th className="text-left p-3 font-semibold">File</th>
                  <th className="text-right p-3 font-semibold">Records</th>
                  <th className="text-right p-3 font-semibold">Total Sales</th>
                  <th className="text-left p-3 font-semibold">Uploaded</th>
                  {isSuperAdmin && <th className="text-right p-3 font-semibold">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {uploads.map((upload) => (
                  <tr key={upload.id} className="border-b border-border/50 hover:bg-muted/30">
                    <td className="p-3 font-medium">
                      {format(upload.uploadDate, 'MMM d, yyyy')}
                    </td>
                    <td className="p-3 text-muted-foreground">{upload.fileName}</td>
                    <td className="p-3 text-right">{upload.totalRecords.toLocaleString()}</td>
                    <td className="p-3 text-right font-medium text-emerald-600">
                      {formatCurrency(upload.totalGrossSales)}
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {format(upload.createdAt, 'MMM d, h:mm a')}
                    </td>
                    {isSuperAdmin && (
                      <td className="p-3 text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => setDeleteTarget(upload)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Upload?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the upload and all {deleteTarget?.totalRecords.toLocaleString()} associated transactions.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default SalesUpload;
