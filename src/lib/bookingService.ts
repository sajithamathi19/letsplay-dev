import { supabase } from '@/integrations/supabase/client';
import { format } from 'date-fns';

// ============================================
// TYPES
// ============================================

export type Branch = 'vr_mall' | 'express_avenue';
export type Activity = 'trampoline' | 'vr';
export type BookingStatus = 'confirmed' | 'arrived' | 'cancelled';

export interface Booking {
  id: string;
  name: string;
  phone: string;
  branch: Branch;
  activity: Activity;
  date: string;
  time: string;
  duration: 30 | 60;
  people_count: number;
  status: BookingStatus;
  is_walkin: boolean;
  notes?: string;
  created_at: string;
  updated_at: string;
}

// ============================================
// CONSTANTS
// ============================================

export const BRANCH_LABELS: Record<Branch, string> = {
  vr_mall: 'VR Mall, Anna Nagar',
  express_avenue: 'Express Avenue, Royapettah',
};

export const ACTIVITY_LABELS: Record<Activity, string> = {
  trampoline: 'Trampoline Park',
  vr: 'VR Gaming',
};

export const MAX_CAPACITY = 20;

// ============================================
// CREATE BOOKING
// ============================================

export const createBooking = async (booking: {
  name: string;
  phone: string;
  branch: Branch;
  activity: Activity;
  date: string;
  time: string;
  duration: 30 | 60;
  people_count: number;
  is_walkin?: boolean;
  notes?: string;
}) => {
  const { data, error } = await supabase
    .from('bookings')
    .insert([booking])
    .select()
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
};

// ============================================
// GET BOOKINGS BY DATE AND BRANCH
// ============================================

export const getBookingsByDate = async (
  date: string,
  branch: Branch,
  activity: Activity
) => {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('date', date)
    .eq('branch', branch)
    .eq('activity', activity)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);

  return data as Booking[];
};

// ============================================
// GET CURRENT CAPACITY
// ============================================

export const getCurrentCapacity = async (
  date: string,
  branch: Branch,
  activity: Activity
) => {
  const { data, error } = await supabase
    .from('bookings')
    .select('people_count')
    .eq('date', date)
    .eq('branch', branch)
    .eq('activity', activity)
    .neq('status', 'cancelled');

  if (error) throw new Error(error.message);

  const total = data?.reduce((sum, b) => sum + b.people_count, 0) ?? 0;
  return {
    booked: total,
    remaining: MAX_CAPACITY - total,
    isFull: total >= MAX_CAPACITY,
  };
};

// ============================================
// UPDATE BOOKING STATUS
// ============================================

export const updateBookingStatus = async (
  id: string,
  status: BookingStatus
) => {
  const { data, error } = await supabase
    .from('bookings')
    .update({ 
      status,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);

  return data as Booking;
};

// ============================================
// SEARCH BOOKING BY PHONE
// ============================================

export const searchBookingByPhone = async (
  phone: string,
  date: string
) => {
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('phone', phone)
    .eq('date', date)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);

  return data as Booking[];
};
// ============================================
// CANCEL BOOKING
// ============================================

export const cancelBooking = async (id: string) => {
  const { data, error } = await supabase
    .from('bookings')
    .update({ 
      status: 'cancelled',
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Booking;
};

// ============================================
// GET UPCOMING BOOKINGS BY PHONE
// ============================================

export const getUpcomingBookingsByPhone = async (phone: string) => {
  const today = format(new Date(), 'yyyy-MM-dd');
  
  const { data, error } = await supabase
    .from('bookings')
    .select('*')
    .eq('phone', phone)
    .gte('date', today)
    .neq('status', 'cancelled')
    .order('date', { ascending: true });

  if (error) throw new Error(error.message);
  return data as Booking[];
};