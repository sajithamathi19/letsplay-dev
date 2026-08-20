import { supabase } from '@/integrations/supabase/client';
import { WaiverForm, Participant, SocksOption, CardType, SockSizes } from './types';
import { Json } from '@/integrations/supabase/types';

// Generate a unique waiver code
export const generateWaiverCode = (): string => {
  return Math.random().toString(36).substring(2, 9).toUpperCase();
};

// Convert database status to app status
const dbStatusToApp = (status: string): WaiverForm['status'] => {
  switch (status) {
    case 'checked_in': return 'checked-in';
    case 'checked_out': return 'completed';
    default: return 'pending';
  }
};

// Convert app status to database status
const appStatusToDb = (status: WaiverForm['status']): string => {
  switch (status) {
    case 'checked-in': return 'checked_in';
    case 'completed': return 'checked_out';
    default: return 'pending';
  }
};

// Convert database record to app waiver format
const dbToAppWaiver = (dbWaiver: {
  id: string;
  waiver_code: string;
  guardian_name: string;
  mobile_number: string;
  parent_email: string;
  accompanied_by: string;
  participants: Json;
  duration: number;
  wrist_color: string;
  signature?: string | null;
  status: string;
  check_in_time: string | null;
  check_out_time: string | null;
  terms_accepted: boolean;
  created_at: string;
  updated_at: string;
  socks: string | null;
  socks_count: number | null;
  sock_sizes: Record<string, number> | null;
  card_type: string | null;
  card_number?: string | null;
}): WaiverForm => {
  const participants = (dbWaiver.participants as unknown as Participant[]) || [];
  
  return {
    id: dbWaiver.waiver_code,
    date: dbWaiver.created_at,
    wristColor: dbWaiver.wrist_color as WaiverForm['wristColor'],
    duration: dbWaiver.duration as WaiverForm['duration'],
    bookingType: participants.length >= 4 ? 'group' : 'individual',
    accompaniedByType: dbWaiver.accompanied_by as WaiverForm['accompaniedByType'],
    guardianName: dbWaiver.guardian_name,
    mobileNumber: dbWaiver.mobile_number,
    participants: participants,
    groupSize: participants.length >= 4 ? participants.length : undefined,
    // NOTE: we intentionally avoid selecting `signature` in list views for performance.
    // When not present, keep a safe placeholder; PDF download will fetch the full waiver.
    signature: dbWaiver.signature ?? '',
    termsAccepted: dbWaiver.terms_accepted,
    submittedAt: dbWaiver.created_at,
    status: dbStatusToApp(dbWaiver.status),
    entryTime: dbWaiver.check_in_time || undefined,
    exitTime: dbWaiver.check_out_time || undefined,
    socks: dbWaiver.socks as SocksOption | undefined,
    socksCount: dbWaiver.socks_count ?? undefined,
    sockSizes: dbWaiver.sock_sizes as SockSizes | undefined,
    cardType: dbWaiver.card_type as CardType | undefined,
    cardNumber: dbWaiver.card_number ?? undefined,
  };
};

// Create a new waiver (public - no auth required)
export const createWaiver = async (
  waiver: Omit<WaiverForm, 'id' | 'submittedAt' | 'status' | 'date'>,
  parentEmail: string
): Promise<{ data: WaiverForm | null; error: Error | null }> => {
  const waiverCode = generateWaiverCode();
  const nowIso = new Date().toISOString();
  
  // IMPORTANT:
  // Do NOT call `.select()` here for public/anon inserts.
  // PostgREST will attempt to return the inserted row (INSERT ... RETURNING *),
  // which is subject to SELECT RLS policies and can surface as an INSERT/RLS error.
  // We only need to know whether the insert succeeded, and we already have waiverCode.
  const { error } = await supabase
    .from('waivers')
    .insert({
      waiver_code: waiverCode,
      guardian_name: waiver.guardianName,
      mobile_number: waiver.mobileNumber,
      parent_email: parentEmail,
      accompanied_by: waiver.accompaniedByType,
      participants: waiver.participants as unknown as Json,
      duration: waiver.duration,
      wrist_color: waiver.wristColor,
      signature: waiver.signature,
      terms_accepted: waiver.termsAccepted,
      status: 'pending',
      card_number: (waiver as any).cardNumber || null,
      occasion: (waiver as any).occasion || 'General',
    });

  if (error) {
    console.error('Error creating waiver:', error);
    return { data: null, error: error as unknown as Error };
  }

  // Construct the WaiverForm response from known inputs (no DB read required).
  const created: WaiverForm = {
    id: waiverCode,
    date: nowIso,
    wristColor: waiver.wristColor,
    duration: waiver.duration,
    bookingType: waiver.bookingType,
    accompaniedByType: waiver.accompaniedByType,
    guardianName: waiver.guardianName,
    mobileNumber: waiver.mobileNumber,
    participants: waiver.participants,
    groupSize: waiver.groupSize,
    signature: waiver.signature,
    termsAccepted: waiver.termsAccepted,
    submittedAt: nowIso,
    status: 'pending',
  };

  return { data: created, error: null };
};

// Get all waivers (admin only - requires auth)
// Supabase has a default 1000-row limit per query, so we paginate to fetch everything.
export const getWaivers = async (): Promise<{ data: WaiverForm[]; error: Error | null }> => {
  const PAGE_SIZE = 1000;
  const columns = [
    'id',
    'waiver_code',
    'guardian_name',
    'mobile_number',
    'parent_email',
    'accompanied_by',
    'participants',
    'duration',
    'wrist_color',
    'status',
    'check_in_time',
    'check_out_time',
    'terms_accepted',
    'created_at',
    'updated_at',
    'socks',
    'socks_count',
    'sock_sizes',
    'card_type',
    'card_number',
  ].join(',');

  let allData: unknown[] = [];
  let from = 0;
  let hasMore = true;

  while (hasMore) {
    const { data, error } = await supabase
      .from('waivers')
      .select(columns)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1);

    if (error) {
      console.error('Error fetching waivers:', error);
      return { data: [], error: error as unknown as Error };
    }

    if (!data || data.length === 0) {
      hasMore = false;
    } else {
      allData = allData.concat(data);
      if (data.length < PAGE_SIZE) {
        hasMore = false;
      } else {
        from += PAGE_SIZE;
      }
    }
  }

  const waivers = allData.map(row => dbToAppWaiver(row as unknown as Parameters<typeof dbToAppWaiver>[0]));
  return { data: waivers, error: null };
};

// Get one waiver including signature (admin only - requires auth)
export const getWaiverByCode = async (
  waiverCode: string
): Promise<{ data: WaiverForm | null; error: Error | null }> => {
  const { data, error } = await supabase
    .from('waivers')
    .select('*')
    .eq('waiver_code', waiverCode)
    .maybeSingle();

  if (error) {
    console.error('Error fetching waiver by code:', error);
    return { data: null, error: error as unknown as Error };
  }

  if (!data) return { data: null, error: null };

  return {
    data: dbToAppWaiver(data as unknown as Parameters<typeof dbToAppWaiver>[0]),
    error: null,
  };
};

// Update waiver status (admin only - requires auth)
export const updateWaiverStatus = async (
  waiverCode: string,
  updates: Partial<Pick<WaiverForm, 'status' | 'entryTime' | 'duration' | 'socks' | 'socksCount' | 'sockSizes' | 'cardType' | 'cardNumber'>> & { storeType?: 'trampoline' | 'vr' }
): Promise<{ error: Error | null }> => {
  const dbUpdates: Record<string, unknown> = {};
  
  if (updates.status) {
    dbUpdates.status = appStatusToDb(updates.status);
  }
  if (updates.entryTime) {
    dbUpdates.check_in_time = updates.entryTime;
  }
  if (updates.status === 'completed') {
    dbUpdates.check_out_time = new Date().toISOString();
  }
  if (updates.duration) {
    dbUpdates.duration = updates.duration;
  }
  if (updates.socks) {
    dbUpdates.socks = updates.socks;
  }
  if (updates.socksCount !== undefined) {
    dbUpdates.socks_count = updates.socksCount;
  }
  if (updates.sockSizes !== undefined) {
    dbUpdates.sock_sizes = updates.sockSizes;
  }
  if (updates.cardType) {
    dbUpdates.card_type = updates.cardType;
  }
  if (updates.cardNumber !== undefined) {
    dbUpdates.card_number = updates.cardNumber;
  }
  if (updates.storeType) {
    dbUpdates.store_type = updates.storeType;
  }

  const { error } = await supabase
    .from('waivers')
    .update(dbUpdates)
    .eq('waiver_code', waiverCode);

  if (error) {
    console.error('Error updating waiver:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Delete waiver (super admin only - requires auth)
export const deleteWaiver = async (waiverCode: string): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('waivers')
    .delete()
    .eq('waiver_code', waiverCode);

  if (error) {
    console.error('Error deleting waiver:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Lookup previous waiver by mobile number (for returning customers)
export const lookupByMobile = async (
  mobileNumber: string
): Promise<{
  found: boolean;
  guardianName?: string;
  accompaniedBy?: string;
  participants?: Participant[];
  cardNumber?: string | null;
  existingWaiverCode?: string | null;
  existingWaiverStatus?: string | null;
}> => {
  try {
    const response = await supabase.functions.invoke('lookup-by-mobile', {
      body: { mobileNumber },
    });

    if (response.error) {
      console.error('Lookup error:', response.error);
      return { found: false };
    }

    return response.data;
  } catch (error) {
    console.error('Lookup error:', error);
    return { found: false };
  }
};

// Update participants on an existing waiver (admin - for adding participants during session)
export const updateWaiverParticipants = async (
  waiverId: string,
  participants: Participant[]
): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('waivers')
    .update({
      participants: participants as unknown as Json,
      updated_at: new Date().toISOString(),
    })
    .eq('waiver_code', waiverId)
    .in('status', ['pending', 'checked_in']);

  if (error) {
    console.error('Error updating waiver participants:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Update an existing waiver (pending or checked-in) with new participant data
export const updateExistingWaiver = async (
  waiverCode: string,
  waiver: Omit<WaiverForm, 'id' | 'submittedAt' | 'status' | 'date'>,
  currentStatus: string
): Promise<{ data: WaiverForm | null; error: Error | null }> => {
  const nowIso = new Date().toISOString();
  
  // Only allow updating pending or checked_in waivers
  if (currentStatus !== 'pending' && currentStatus !== 'checked_in') {
    return { data: null, error: new Error('Cannot update completed waiver') };
  }

  const { error } = await supabase
    .from('waivers')
    .update({
      guardian_name: waiver.guardianName,
      accompanied_by: waiver.accompaniedByType,
      participants: waiver.participants as unknown as Json,
      duration: waiver.duration,
      wrist_color: waiver.wristColor,
      signature: waiver.signature,
      terms_accepted: waiver.termsAccepted,
      card_number: (waiver as any).cardNumber || null,
      updated_at: nowIso,
    })
    .eq('waiver_code', waiverCode)
    .in('status', ['pending', 'checked_in']);

  if (error) {
    console.error('Error updating pending waiver:', error);
    return { data: null, error: error as unknown as Error };
  }

  // Construct the WaiverForm response
  const updated: WaiverForm = {
    id: waiverCode,
    date: nowIso,
    wristColor: waiver.wristColor,
    duration: waiver.duration,
    bookingType: waiver.bookingType,
    accompaniedByType: waiver.accompaniedByType,
    guardianName: waiver.guardianName,
    mobileNumber: waiver.mobileNumber,
    participants: waiver.participants,
    groupSize: waiver.groupSize,
    signature: waiver.signature,
    termsAccepted: waiver.termsAccepted,
    submittedAt: nowIso,
    status: 'pending',
  };

  return { data: updated, error: null };
};
