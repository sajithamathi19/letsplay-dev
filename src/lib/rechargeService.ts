import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/paginatedQuery';

export interface RechargeOffer {
  id: string;
  card_number: string;
  mobile_number: string;
  guardian_name: string;
  total_visits: number;
  used_visits: number;
  status: string;
  created_at: string;
  updated_at: string;
}

// Get all recharge offers
export const getRechargeOffers = async (): Promise<{ data: RechargeOffer[]; error: Error | null }> => {
  const { data, error } = await supabase
    .from('recharge_offers')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching recharge offers:', error);
    return { data: [], error: error as unknown as Error };
  }

  return { data: (data as unknown as RechargeOffer[]) || [], error: null };
};

// Get active recharge offer by card number
export const getActiveRechargeByCard = async (
  cardNumber: string
): Promise<{ data: RechargeOffer | null; error: Error | null }> => {
  const { data, error } = await supabase
    .from('recharge_offers')
    .select('*')
    .eq('card_number', cardNumber.toUpperCase())
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error('Error fetching recharge offer:', error);
    return { data: null, error: error as unknown as Error };
  }

  return { data: data as unknown as RechargeOffer | null, error: null };
};

// Create a new recharge offer
export const createRechargeOffer = async (
  offer: Pick<RechargeOffer, 'card_number' | 'mobile_number' | 'guardian_name'> & { used_visits?: number }
): Promise<{ data: RechargeOffer | null; error: Error | null }> => {
  const { data, error } = await supabase
    .from('recharge_offers')
    .insert({
      card_number: offer.card_number.toUpperCase(),
      mobile_number: offer.mobile_number,
      guardian_name: offer.guardian_name,
      total_visits: 3,
      used_visits: offer.used_visits || 0,
      status: (offer.used_visits || 0) >= 3 ? 'completed' : 'active',
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating recharge offer:', error);
    return { data: null, error: error as unknown as Error };
  }

  return { data: data as unknown as RechargeOffer, error: null };
};

// Use one visit (increment used_visits)
export const useRechargeVisit = async (
  offerId: string,
  currentUsed: number,
  totalVisits: number
): Promise<{ error: Error | null }> => {
  const newUsed = currentUsed + 1;
  const newStatus = newUsed >= totalVisits ? 'completed' : 'active';

  const { error } = await supabase
    .from('recharge_offers')
    .update({
      used_visits: newUsed,
      status: newStatus,
    })
    .eq('id', offerId);

  if (error) {
    console.error('Error using recharge visit:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Delete a recharge offer (super admin only)
export const deleteRechargeOffer = async (offerId: string): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('recharge_offers')
    .delete()
    .eq('id', offerId);

  if (error) {
    console.error('Error deleting recharge offer:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Get visit dates for a specific card number (for any offer product)
export const getVisitDatesForCard = async (
  cardNumber: string,
  productName: string = 'ONE HOUR 999',
  storeType: string = 'trampoline'
): Promise<{ data: string[]; error: Error | null }> => {
  const rows = await fetchAllRows<{ transaction_date: string }>(
    'sales_transactions',
    (q) => q.select('transaction_date')
      .eq('card_number', cardNumber.toUpperCase())
      .eq('product_name', productName)
      .eq('store_type', storeType)
      .order('transaction_date', { ascending: true })
  );

  return {
    data: rows.map(t => t.transaction_date),
    error: null,
  };
};

// Get visit dates for multiple cards at once
export const getVisitDatesForCards = async (
  cardNumbers: string[],
  productName: string = 'ONE HOUR 999',
  storeType: string = 'trampoline'
): Promise<{ data: Map<string, string[]>; error: Error | null }> => {
  if (cardNumbers.length === 0) return { data: new Map(), error: null };

  const rows = await fetchAllRows<{ card_number: string; transaction_date: string }>(
    'sales_transactions',
    (q) => q.select('card_number, transaction_date')
      .in('card_number', cardNumbers.map(c => c.toUpperCase()))
      .eq('product_name', productName)
      .eq('store_type', storeType)
      .order('transaction_date', { ascending: true })
  );

  const result = new Map<string, string[]>();
  rows.forEach(t => {
    const existing = result.get(t.card_number) || [];
    existing.push(t.transaction_date);
    result.set(t.card_number, existing);
  });

  return { data: result, error: null };
};

// Sales-based 999 recharge insights
export interface ChildVisitInfo {
  name: string;
  age?: number;
  visit_count: number; // same as parent visit_count (each txn date = 1 visit per child)
  total_visits: number; // e.g. 3
}

export interface SalesRechargeCustomer {
  card_number: string;
  visit_count: number;
  total_spent: number;
  first_visit: string;
  last_visit: string;
  guardian_name: string | null;
  mobile_number: string | null;
  has_tracked_offer: boolean;
  children: ChildVisitInfo[];
  children_count: number;
}

export const getSalesRechargeData = async (
  storeType: string = 'trampoline'
): Promise<{ data: SalesRechargeCustomer[]; error: Error | null }> => {
  // Get all "ONE HOUR 999" transactions grouped by card (paginated)
  const salesData = await fetchAllRows<{ card_number: string; gross_sales: number; transaction_date: string }>(
    'sales_transactions',
    (q) => q.select('card_number, gross_sales, transaction_date')
      .eq('store_type', storeType)
      .eq('product_name', 'ONE HOUR 999')
      .order('transaction_date', { ascending: false })
  );

  // Group by card number
  const cardMap = new Map<string, { count: number; total: number; first: string; last: string }>();
  salesData.forEach((t) => {
    const existing = cardMap.get(t.card_number);
    if (existing) {
      existing.count += 1;
      existing.total += Number(t.gross_sales);
      if (t.transaction_date < existing.first) existing.first = t.transaction_date;
      if (t.transaction_date > existing.last) existing.last = t.transaction_date;
    } else {
      cardMap.set(t.card_number, {
        count: 1,
        total: Number(t.gross_sales),
        first: t.transaction_date,
        last: t.transaction_date,
      });
    }
  });

  // Look up waiver data for customer names AND participants (paginated)
  const cardNumbers = Array.from(cardMap.keys());
  let waiverMap = new Map<string, { name: string; mobile: string; participants: Array<{ name: string; age?: number }> }>();
  
  if (cardNumbers.length > 0) {
    const waiverData = await fetchAllRows<{ card_number: string | null; guardian_name: string; mobile_number: string; participants: unknown }>(
      'waivers',
      (q) => q.select('card_number, guardian_name, mobile_number, participants')
        .in('card_number', cardNumbers)
        .order('created_at', { ascending: false })
    );

    waiverData.forEach((w) => {
      if (w.card_number && !waiverMap.has(w.card_number)) {
        const participants: Array<{ name: string; age?: number }> = [];
        if (Array.isArray(w.participants)) {
          w.participants.forEach((p: unknown) => {
            if (p && typeof p === 'object' && 'name' in p) {
              const pObj = p as { name: string; age?: number };
              if (pObj.name) participants.push({ name: pObj.name, age: pObj.age });
            }
          });
        }
        waiverMap.set(w.card_number, { name: w.guardian_name, mobile: w.mobile_number, participants });
      }
    });
  }

  // Check which cards already have tracked offers (paginated)
  const existingOffers = cardNumbers.length > 0
    ? await fetchAllRows<{ card_number: string }>(
        'recharge_offers',
        (q) => q.select('card_number').in('card_number', cardNumbers)
      )
    : [];

  const trackedCards = new Set(existingOffers.map(o => o.card_number));

  const result: SalesRechargeCustomer[] = Array.from(cardMap.entries())
    .map(([card, info]) => {
      const waiver = waiverMap.get(card);
      const participants = waiver?.participants || [];
      const childrenCount = Math.max(participants.length, 1);
      
      // Each transaction date = 1 visit per child
      // Visit count per child = total transaction count (each date all children play)
      const children: ChildVisitInfo[] = participants.length > 0
        ? participants.map(p => ({
            name: p.name,
            age: p.age,
            visit_count: info.count,
            total_visits: 3,
          }))
        : [{ name: 'Child 1', visit_count: info.count, total_visits: 3 }];

      return {
        card_number: card,
        visit_count: info.count,
        total_spent: info.total,
        first_visit: info.first,
        last_visit: info.last,
        guardian_name: waiver?.name || null,
        mobile_number: waiver?.mobile || null,
        has_tracked_offer: trackedCards.has(card),
        children,
        children_count: childrenCount,
      };
    })
    .sort((a, b) => b.visit_count - a.visit_count);

  return { data: result, error: null };
};
