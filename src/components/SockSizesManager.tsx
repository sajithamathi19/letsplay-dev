import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Minus, Plus, Save, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { SOCK_SIZE_OPTIONS, SockSize } from '@/lib/types';

interface SockSizeStock {
  id: string;
  size: SockSize;
  quantity: number;
}

interface SockSizesManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: () => void;
  isSuperAdmin: boolean;
}

const SockSizesManager: React.FC<SockSizesManagerProps> = ({ 
  open, 
  onOpenChange, 
  onSave,
  isSuperAdmin 
}) => {
  const [sockSizes, setSockSizes] = useState<SockSizeStock[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editedQuantities, setEditedQuantities] = useState<Record<string, number>>({});
  const [addQuantities, setAddQuantities] = useState<Record<string, number>>({});

  const loadSockSizes = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('stock_items')
        .select('id, name, current_quantity')
        .like('name', 'Socks %')
        .eq('is_auto_deduct', true)
        .order('name');

      if (error) throw error;

      const sizes: SockSizeStock[] = [];
      data?.forEach(item => {
        const size = item.name.replace('Socks ', '').trim() as SockSize;
        if (SOCK_SIZE_OPTIONS.includes(size)) {
          sizes.push({
            id: item.id,
            size,
            quantity: item.current_quantity,
          });
        }
      });

      // Ensure all sizes exist
      const existingSizes = sizes.map(s => s.size);
      const missingSizes = SOCK_SIZE_OPTIONS.filter(s => !existingSizes.includes(s));
      
      if (missingSizes.length > 0) {
        // Create missing sock size items
        for (const size of missingSizes) {
          const { data: newItem } = await supabase
            .from('stock_items')
            .insert({
              name: `Socks ${size}`,
              current_quantity: 0,
              is_auto_deduct: true,
            })
            .select()
            .single();
          
          if (newItem) {
            sizes.push({
              id: newItem.id,
              size,
              quantity: 0,
            });
          }
        }
      }

      // Sort by size order
      sizes.sort((a, b) => 
        SOCK_SIZE_OPTIONS.indexOf(a.size) - SOCK_SIZE_OPTIONS.indexOf(b.size)
      );

      setSockSizes(sizes);
      
      // Initialize edit quantities
      const quantities: Record<string, number> = {};
      sizes.forEach(s => { quantities[s.id] = s.quantity; });
      setEditedQuantities(quantities);
      
      // Initialize add quantities
      const addQtys: Record<string, number> = {};
      sizes.forEach(s => { addQtys[s.id] = 0; });
      setAddQuantities(addQtys);
      
    } catch (err) {
      console.error('Error loading sock sizes:', err);
      toast.error('Failed to load sock sizes');
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadSockSizes();
      setEditMode(false);
    }
  }, [open]);

  const handleAddStock = async (sizeItem: SockSizeStock, quantity: number) => {
    if (quantity <= 0) return;

    try {
      // Add movement record
      await supabase.from('stock_movements').insert({
        stock_item_id: sizeItem.id,
        movement_type: 'add',
        quantity,
        reason: 'Manual stock addition',
        usage_date: new Date().toISOString().split('T')[0],
      });

      // Update quantity
      await supabase
        .from('stock_items')
        .update({ current_quantity: sizeItem.quantity + quantity })
        .eq('id', sizeItem.id);

      toast.success(`Added ${quantity} to Socks ${sizeItem.size}`);
      loadSockSizes();
      onSave();
    } catch (err) {
      toast.error('Failed to add stock');
    }
  };

  const handleSaveEdit = async () => {
    try {
      for (const item of sockSizes) {
        const newQty = editedQuantities[item.id];
        if (newQty !== item.quantity) {
          const diff = newQty - item.quantity;
          
          // Add movement record for adjustment
          await supabase.from('stock_movements').insert({
            stock_item_id: item.id,
            movement_type: diff > 0 ? 'add' : 'deduct',
            quantity: Math.abs(diff),
            reason: 'Stock adjustment',
            usage_date: new Date().toISOString().split('T')[0],
          });

          // Update quantity
          await supabase
            .from('stock_items')
            .update({ current_quantity: newQty })
            .eq('id', item.id);
        }
      }

      toast.success('Stock quantities updated');
      setEditMode(false);
      loadSockSizes();
      onSave();
    } catch (err) {
      toast.error('Failed to update quantities');
    }
  };

  const totalStock = sockSizes.reduce((sum, s) => sum + s.quantity, 0);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            🧦 Socks Stock by Size
            <Badge variant="outline" className="ml-2">
              Total: {totalStock}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <div className="space-y-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-20">Size</TableHead>
                  <TableHead className="text-center">Current Stock</TableHead>
                  <TableHead className="text-right">Quick Add</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sockSizes.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Badge variant="secondary" className="font-bold">
                        {item.size}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      {editMode ? (
                        <Input
                          type="number"
                          min={0}
                          value={editedQuantities[item.id]}
                          onChange={(e) => setEditedQuantities({
                            ...editedQuantities,
                            [item.id]: parseInt(e.target.value) || 0,
                          })}
                          className="w-20 h-8 text-center mx-auto"
                        />
                      ) : (
                        <span className={`font-bold text-lg ${
                          item.quantity <= 10 
                            ? 'text-destructive' 
                            : item.quantity <= 30 
                              ? 'text-amber-500' 
                              : 'text-emerald-600'
                        }`}>
                          {item.quantity}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      {!editMode && (
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setAddQuantities({
                              ...addQuantities,
                              [item.id]: Math.max(0, (addQuantities[item.id] || 0) - 10),
                            })}
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <Input
                            type="number"
                            min={0}
                            value={addQuantities[item.id] || 0}
                            onChange={(e) => setAddQuantities({
                              ...addQuantities,
                              [item.id]: parseInt(e.target.value) || 0,
                            })}
                            className="w-16 h-7 text-center text-sm"
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setAddQuantities({
                              ...addQuantities,
                              [item.id]: (addQuantities[item.id] || 0) + 10,
                            })}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 ml-1"
                            disabled={!addQuantities[item.id]}
                            onClick={() => {
                              handleAddStock(item, addQuantities[item.id]);
                              setAddQuantities({ ...addQuantities, [item.id]: 0 });
                            }}
                          >
                            <TrendingUp className="h-3 w-3 mr-1 text-emerald-500" />
                            Add
                          </Button>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {/* Quick add all */}
            {!editMode && (
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <span className="text-sm text-muted-foreground">Quick add all sizes:</span>
                <div className="flex gap-1">
                  {[10, 25, 50, 100].map(qty => (
                    <Button
                      key={qty}
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={async () => {
                        for (const item of sockSizes) {
                          await handleAddStock(item, qty);
                        }
                      }}
                    >
                      +{qty} each
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter className="flex gap-2">
          {editMode ? (
            <>
              <Button variant="outline" onClick={() => setEditMode(false)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit}>
                <Save className="h-4 w-4 mr-1" />
                Save Changes
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              <Button variant="secondary" onClick={() => setEditMode(true)}>
                Edit Quantities
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SockSizesManager;
