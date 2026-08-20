import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { RefreshCw, Trash2, Download, Phone, Mail, Calendar, Clock, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { getEnquiries, deleteEnquiry, EnquiryRecord } from '@/lib/enquiryService';
import * as XLSX from 'xlsx';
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

interface EnquiryListProps {
  isSuperAdmin?: boolean;
}

const TIME_LABELS: Record<string, string> = {
  morning: 'Morning (9-12)',
  afternoon: 'Afternoon (12-4)',
  evening: 'Evening (4-7)',
};

const EnquiryList: React.FC<EnquiryListProps> = ({ isSuperAdmin = false }) => {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<EnquiryRecord | null>(null);

  const loadEnquiries = useCallback(async () => {
    setIsLoading(true);
    const data = await getEnquiries();
    setEnquiries(data);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadEnquiries();
  }, [loadEnquiries]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    const result = await deleteEnquiry(deleteTarget.id);
    if (result.success) {
      toast.success('Enquiry deleted');
      loadEnquiries();
    } else {
      toast.error('Failed to delete');
    }
    setDeleteTarget(null);
  };

  const downloadExcel = () => {
    if (enquiries.length === 0) {
      toast.error('No enquiries to download');
      return;
    }

    const exportData = enquiries.map(e => ({
      'Date': format(new Date(e.created_at), 'yyyy-MM-dd HH:mm'),
      'Parent Name': e.parent_name,
      'Mobile': e.mobile_number,
      'Email': e.email,
      'Enquiry For': e.enquiry_for === 'my_kids' ? 'My Kids' : 'Someone Else',
      'Participants': e.participant_names.join(', '),
      'Ages': e.participant_ages.join(', '),
      'Preferred Days': e.preferred_days.join(', '),
      'Preferred Time': TIME_LABELS[e.preferred_time] || e.preferred_time,
      'Notes': e.notes || '',
    }));

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Enquiries');
    ws['!cols'] = Object.keys(exportData[0]).map(key => ({ wch: Math.max(key.length, 15) }));
    XLSX.writeFile(wb, `Summer_Class_Enquiries_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
    toast.success(`Downloaded ${enquiries.length} enquiries`);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-lg">☀️</span>
          <h3 className="font-semibold text-lg">Summer Class Enquiries</h3>
          <Badge variant="secondary" className="text-xs">{enquiries.length}</Badge>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={downloadExcel} className="gap-1">
            <Download className="w-4 h-4" /> Export
          </Button>
          <Button variant="ghost" size="sm" onClick={loadEnquiries} disabled={isLoading}>
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* List */}
      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading enquiries...</div>
      ) : enquiries.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p>No enquiries yet</p>
        </div>
      ) : (
        <div className="space-y-3">
          {enquiries.map(e => (
            <div
              key={e.id}
              className="bg-card rounded-xl border border-border/50 p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 space-y-2">
                  {/* Name & date */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm">{e.parent_name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {e.enquiry_for === 'my_kids' ? '👶 My Kids' : '👤 Someone Else'}
                    </Badge>
                    <span className="text-xs text-muted-foreground ml-auto">
                      {format(new Date(e.created_at), 'MMM d, h:mm a')}
                    </span>
                  </div>

                  {/* Contact */}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Phone className="w-3 h-3" /> {e.mobile_number}
                    </span>
                    <span className="flex items-center gap-1">
                      <Mail className="w-3 h-3" /> {e.email}
                    </span>
                  </div>

                  {/* Participants */}
                  <div className="flex flex-wrap gap-1.5">
                    {e.participant_names.map((name, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {name} ({e.participant_ages[idx]} yrs)
                      </Badge>
                    ))}
                  </div>

                  {/* Schedule */}
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-amber-600">
                      <Calendar className="w-3 h-3" /> {e.preferred_days.join(', ')}
                    </span>
                    <span className="flex items-center gap-1 text-blue-600">
                      <Clock className="w-3 h-3" /> {TIME_LABELS[e.preferred_time] || e.preferred_time}
                    </span>
                  </div>

                  {e.notes && (
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded-lg px-3 py-1.5 mt-1">
                      💬 {e.notes}
                    </p>
                  )}
                </div>

                {isSuperAdmin && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive shrink-0"
                    onClick={() => setDeleteTarget(e)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Enquiry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete the enquiry from {deleteTarget?.parent_name}. This action cannot be undone.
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

export default EnquiryList;
