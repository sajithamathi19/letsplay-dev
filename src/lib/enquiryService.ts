import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/paginatedQuery';

export interface EnquiryFormData {
  parentName: string;
  mobileNumber: string;
  email: string;
  enquiryFor: 'my_kids' | 'someone_else';
  participantNames: string[];
  participantAges: number[];
  preferredDays: string[];
  preferredTime: string;
  numberOfParticipants: number;
  notes?: string;
}

export interface EnquiryRecord {
  id: string;
  parent_name: string;
  mobile_number: string;
  email: string;
  enquiry_for: string;
  participant_names: string[];
  participant_ages: number[];
  preferred_days: string[];
  preferred_time: string;
  number_of_participants: number;
  notes: string | null;
  created_at: string;
}

export const submitEnquiry = async (data: EnquiryFormData): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase
      .from('summer_class_enquiries' as any)
      .insert({
        parent_name: data.parentName.trim(),
        mobile_number: data.mobileNumber.trim(),
        email: data.email.trim().toLowerCase(),
        enquiry_for: data.enquiryFor,
        participant_names: data.participantNames.map(n => n.trim()),
        participant_ages: data.participantAges,
        preferred_days: data.preferredDays,
        preferred_time: data.preferredTime,
        number_of_participants: data.numberOfParticipants,
        notes: data.notes?.trim() || null,
      });

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error submitting enquiry:', err);
    return { success: false, error: err.message || 'Failed to submit enquiry' };
  }
};

export const getEnquiries = async (): Promise<EnquiryRecord[]> => {
  try {
    const data = await fetchAllRows<EnquiryRecord>(
      'summer_class_enquiries',
      (q) => (q as any).select('*').order('created_at', { ascending: false })
    );
    return data;
  } catch (err: any) {
    console.error('Error fetching enquiries:', err);
    return [];
  }
};

export const deleteEnquiry = async (id: string): Promise<{ success: boolean; error?: string }> => {
  try {
    const { error } = await supabase
      .from('summer_class_enquiries' as any)
      .delete()
      .eq('id', id);

    if (error) throw error;
    return { success: true };
  } catch (err: any) {
    console.error('Error deleting enquiry:', err);
    return { success: false, error: err.message };
  }
};
