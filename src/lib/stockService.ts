import { supabase } from '@/integrations/supabase/client';
import { fetchAllRows } from '@/lib/paginatedQuery';

export interface StockItem {
  id: string;
  name: string;
  current_quantity: number;
  is_auto_deduct: boolean;
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  stock_item_id: string;
  movement_type: 'add' | 'deduct' | 'adjustment';
  quantity: number;
  reason: string | null;
  usage_date: string | null;
  waiver_code: string | null;
  created_by: string | null;
  created_at: string;
  stock_item?: StockItem;
}

// Get all stock items
export const getStockItems = async (): Promise<{ data: StockItem[]; error: Error | null }> => {
  const { data, error } = await supabase
    .from('stock_items')
    .select('*')
    .order('name');

  if (error) {
    console.error('Error fetching stock items:', error);
    return { data: [], error: error as unknown as Error };
  }

  return { data: data || [], error: null };
};

// Add a new stock item
export const addStockItem = async (
  name: string,
  initialQuantity: number = 0,
  isAutoDeduct: boolean = false
): Promise<{ data: StockItem | null; error: Error | null }> => {
  const { data, error } = await supabase
    .from('stock_items')
    .insert({
      name,
      current_quantity: initialQuantity,
      is_auto_deduct: isAutoDeduct,
    })
    .select()
    .single();

  if (error) {
    console.error('Error adding stock item:', error);
    return { data: null, error: error as unknown as Error };
  }

  return { data, error: null };
};

// Update stock item
export const updateStockItem = async (
  id: string,
  updates: Partial<Pick<StockItem, 'name' | 'current_quantity' | 'is_auto_deduct'>>
): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('stock_items')
    .update(updates)
    .eq('id', id);

  if (error) {
    console.error('Error updating stock item:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Delete stock item (super admin only)
export const deleteStockItem = async (id: string): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('stock_items')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting stock item:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Get stock movements with optional filters
export const getStockMovements = async (
  stockItemId?: string,
  startDate?: string,
  endDate?: string
): Promise<{ data: StockMovement[]; error: Error | null }> => {
  const data = await fetchAllRows<StockMovement>(
    'stock_movements',
    (q) => {
      let query = q.select(`
        *,
        stock_item:stock_items(*)
      `)
      .order('created_at', { ascending: false });

      if (stockItemId) query = query.eq('stock_item_id', stockItemId);
      if (startDate) query = query.gte('created_at', startDate);
      if (endDate) query = query.lte('created_at', endDate);

      return query;
    }
  );

  return { data, error: null };
};

// Add stock movement and update quantity
export const addStockMovement = async (
  stockItemId: string,
  movementType: 'add' | 'deduct' | 'adjustment',
  quantity: number,
  reason?: string,
  usageDate?: string,
  waiverCode?: string
): Promise<{ error: Error | null }> => {
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();

  // Insert movement record
  const { error: movementError } = await supabase
    .from('stock_movements')
    .insert({
      stock_item_id: stockItemId,
      movement_type: movementType,
      quantity,
      reason: reason || null,
      usage_date: usageDate || null,
      waiver_code: waiverCode || null,
      created_by: user?.id || null,
    });

  if (movementError) {
    console.error('Error adding stock movement:', movementError);
    return { error: movementError as unknown as Error };
  }

  // Get current quantity
  const { data: stockItem, error: fetchError } = await supabase
    .from('stock_items')
    .select('current_quantity')
    .eq('id', stockItemId)
    .single();

  if (fetchError) {
    console.error('Error fetching stock item:', fetchError);
    return { error: fetchError as unknown as Error };
  }

  // Calculate new quantity
  let newQuantity = stockItem.current_quantity;
  if (movementType === 'add') {
    newQuantity += quantity;
  } else if (movementType === 'deduct') {
    newQuantity -= quantity;
  } else {
    newQuantity = quantity; // adjustment sets exact value
  }

  // Update stock item quantity
  const { error: updateError } = await supabase
    .from('stock_items')
    .update({ current_quantity: Math.max(0, newQuantity) })
    .eq('id', stockItemId);

  if (updateError) {
    console.error('Error updating stock quantity:', updateError);
    return { error: updateError as unknown as Error };
  }

  return { error: null };
};

// Delete stock movement (super admin only)
export const deleteStockMovement = async (id: string): Promise<{ error: Error | null }> => {
  const { error } = await supabase
    .from('stock_movements')
    .delete()
    .eq('id', id);

  if (error) {
    console.error('Error deleting stock movement:', error);
    return { error: error as unknown as Error };
  }

  return { error: null };
};

// Sock sizes type
export type SockSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';
export type SockSizes = Record<SockSize, number>;

// Auto-deduct socks by size when customer checks in
export const deductSocksBySize = async (
  sockSizes: SockSizes,
  waiverCode: string
): Promise<{ error: Error | null }> => {
  const totalSocks = Object.values(sockSizes).reduce((sum, count) => sum + count, 0);
  
  if (totalSocks <= 0) {
    return { error: null };
  }

  try {
    // Get all sock size stock items
    const { data: sockItems, error: fetchError } = await supabase
      .from('stock_items')
      .select('id, name, current_quantity, is_auto_deduct')
      .like('name', 'Socks %')
      .eq('is_auto_deduct', true);

    if (fetchError) {
      console.error('Error finding sock items:', fetchError);
      return { error: fetchError as unknown as Error };
    }

    // Map stock items by size
    const stockBySize: Record<string, { id: string; quantity: number }> = {};
    sockItems?.forEach(item => {
      // Extract size from name like "Socks XS", "Socks S", etc.
      const size = item.name.replace('Socks ', '').trim();
      if (['XS', 'S', 'M', 'L', 'XL', 'XXL'].includes(size)) {
        stockBySize[size] = { id: item.id, quantity: item.current_quantity };
      }
    });

    // Process each size that has quantity > 0
    const movements: Array<{
      stock_item_id: string;
      movement_type: string;
      quantity: number;
      reason: string;
      usage_date: string;
      waiver_code: string;
      sock_size: string;
    }> = [];

    const updates: Array<{ id: string; newQuantity: number }> = [];

    for (const [size, count] of Object.entries(sockSizes)) {
      if (count <= 0) continue;
      
      const stockItem = stockBySize[size];
      if (!stockItem) {
        console.log(`Socks ${size} not found in stock, skipping`);
        continue;
      }

      movements.push({
        stock_item_id: stockItem.id,
        movement_type: 'deduct',
        quantity: count,
        reason: 'Customer check-in (auto)',
        usage_date: new Date().toISOString().split('T')[0],
        waiver_code: waiverCode,
        sock_size: size,
      });

      updates.push({
        id: stockItem.id,
        newQuantity: Math.max(0, stockItem.quantity - count),
      });
    }

    // Insert all movements
    if (movements.length > 0) {
      const { error: movementError } = await supabase
        .from('stock_movements')
        .insert(movements);

      if (movementError) {
        console.error('Error adding sock movements:', movementError);
        return { error: movementError as unknown as Error };
      }

      // Update quantities
      for (const update of updates) {
        const { error: updateError } = await supabase
          .from('stock_items')
          .update({ current_quantity: update.newQuantity })
          .eq('id', update.id);

        if (updateError) {
          console.error('Error updating sock quantity:', updateError);
          // Continue with other updates even if one fails
        }
      }
    }

    console.log(`Auto-deducted socks by size for waiver ${waiverCode}:`, sockSizes);
    return { error: null };
  } catch (err) {
    console.error('Unexpected error in deductSocksBySize:', err);
    return { error: err as Error };
  }
};

// Legacy function for backward compatibility - deducts from general "Socks" item
export const deductSocksOnCheckIn = async (
  socksCount: number,
  waiverCode: string
): Promise<{ error: Error | null }> => {
  if (socksCount <= 0) {
    return { error: null };
  }

  try {
    // Find the socks stock item
    const { data: socksItem, error: fetchError } = await supabase
      .from('stock_items')
      .select('id, current_quantity')
      .eq('name', 'Socks')
      .eq('is_auto_deduct', true)
      .maybeSingle();

    if (fetchError) {
      console.error('Error finding socks item:', fetchError);
      return { error: fetchError as unknown as Error };
    }

    if (!socksItem) {
      console.log('Socks item not found or auto-deduct disabled');
      return { error: null };
    }

    // Insert movement record directly (without auth check since this is triggered by admin action)
    const { error: movementError } = await supabase
      .from('stock_movements')
      .insert({
        stock_item_id: socksItem.id,
        movement_type: 'deduct',
        quantity: socksCount,
        reason: 'Customer check-in (auto)',
        usage_date: new Date().toISOString().split('T')[0],
        waiver_code: waiverCode,
      });

    if (movementError) {
      console.error('Error adding socks movement:', movementError);
      return { error: movementError as unknown as Error };
    }

    // Update stock quantity
    const newQuantity = Math.max(0, socksItem.current_quantity - socksCount);
    const { error: updateError } = await supabase
      .from('stock_items')
      .update({ current_quantity: newQuantity })
      .eq('id', socksItem.id);

    if (updateError) {
      console.error('Error updating socks quantity:', updateError);
      return { error: updateError as unknown as Error };
    }

    console.log(`Auto-deducted ${socksCount} socks for waiver ${waiverCode}. New quantity: ${newQuantity}`);
    return { error: null };
  } catch (err) {
    console.error('Unexpected error in deductSocksOnCheckIn:', err);
    return { error: err as Error };
  }
};

// Get total socks stock across all sizes
export const getTotalSocksStock = async (): Promise<{ quantity: number; bySize: Record<string, number>; error: Error | null }> => {
  const { data, error } = await supabase
    .from('stock_items')
    .select('name, current_quantity')
    .like('name', 'Socks%');

  if (error) {
    console.error('Error fetching socks stock:', error);
    return { quantity: 0, bySize: {}, error: error as unknown as Error };
  }

  const bySize: Record<string, number> = {};
  let total = 0;

  data?.forEach(item => {
    if (item.name === 'Socks') {
      // Legacy "Socks" item
      total += item.current_quantity;
      bySize['General'] = item.current_quantity;
    } else {
      // Size-specific items like "Socks XS"
      const size = item.name.replace('Socks ', '').trim();
      bySize[size] = item.current_quantity;
      total += item.current_quantity;
    }
  });

  return { quantity: total, bySize, error: null };
};

// Get socks stock item for quick reference (legacy - returns total from general Socks item)
export const getSocksStock = async (): Promise<{ quantity: number; error: Error | null }> => {
  // Try to get total from all sock sizes first
  const { quantity, error } = await getTotalSocksStock();
  return { quantity, error };
};
