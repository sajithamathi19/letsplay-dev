import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Package, Plus, Minus, Trash2, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface StockItem {
  id: string;
  name: string;
  current_quantity: number;
}

interface StockMovement {
  id: string;
  stock_item_id: string;
  movement_type: string;
  quantity: number;
  reason: string | null;
  created_at: string;
  stock_item?: {
    name: string;
  };
}

interface VRStockManagementProps {
  isSuperAdmin: boolean;
}

const VRStockManagement: React.FC<VRStockManagementProps> = ({ isSuperAdmin }) => {
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isAdjustDialogOpen, setIsAdjustDialogOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<StockItem | null>(null);
  const [selectedItemFilter, setSelectedItemFilter] = useState<string>('all');
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState(0);
  const [adjustmentType, setAdjustmentType] = useState<'add' | 'remove'>('add');
  const [adjustmentQuantity, setAdjustmentQuantity] = useState(0);
  const [adjustmentReason, setAdjustmentReason] = useState('');

  const loadStockItems = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('vr_stock_items')
      .select('*')
      .order('name');

    if (error) {
      toast.error('Failed to load stock items');
      console.error(error);
    } else {
      setStockItems(data || []);
    }
    setLoading(false);
  };

  const loadMovements = async () => {
    let query = supabase
      .from('vr_stock_movements')
      .select(`
        *,
        stock_item:vr_stock_items(name)
      `)
      .order('created_at', { ascending: false })
      .limit(100);
    
    if (selectedItemFilter !== 'all') {
      query = query.eq('stock_item_id', selectedItemFilter);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Failed to load movements:', error);
    } else {
      setMovements(data || []);
    }
  };

  useEffect(() => {
    loadStockItems();
  }, []);

  useEffect(() => {
    loadMovements();
  }, [selectedItemFilter]);

  const handleAddItem = async () => {
    if (!newItemName.trim()) {
      toast.error('Please enter item name');
      return;
    }

    const { data: newItem, error: insertError } = await supabase
      .from('vr_stock_items')
      .insert({ name: newItemName.trim(), current_quantity: newItemQuantity })
      .select()
      .single();

    if (insertError) {
      toast.error('Failed to add item');
      return;
    }

    if (newItemQuantity > 0) {
      await supabase.from('vr_stock_movements').insert({
        stock_item_id: newItem.id,
        movement_type: 'add',
        quantity: newItemQuantity,
        reason: 'Initial stock',
      });
    }

    toast.success('Item added successfully');
    setNewItemName('');
    setNewItemQuantity(0);
    setIsAddDialogOpen(false);
    loadStockItems();
    loadMovements();
  };

  const handleAdjustStock = async () => {
    if (!selectedItem || adjustmentQuantity <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    const newQuantity = adjustmentType === 'add'
      ? selectedItem.current_quantity + adjustmentQuantity
      : Math.max(0, selectedItem.current_quantity - adjustmentQuantity);

    const { error: updateError } = await supabase
      .from('vr_stock_items')
      .update({ current_quantity: newQuantity })
      .eq('id', selectedItem.id);

    if (updateError) {
      toast.error('Failed to update stock');
      return;
    }

    await supabase.from('vr_stock_movements').insert({
      stock_item_id: selectedItem.id,
      movement_type: adjustmentType,
      quantity: adjustmentType === 'add' ? adjustmentQuantity : -adjustmentQuantity,
      reason: adjustmentReason || (adjustmentType === 'add' ? 'Stock added' : 'Stock removed'),
    });

    toast.success('Stock updated successfully');
    setAdjustmentQuantity(0);
    setAdjustmentReason('');
    setIsAdjustDialogOpen(false);
    setSelectedItem(null);
    loadStockItems();
    loadMovements();
  };

  const handleDeleteItem = async (item: StockItem) => {
    if (!confirm(`Delete "${item.name}"? This will also delete all movement history.`)) return;

    const { error } = await supabase
      .from('vr_stock_items')
      .delete()
      .eq('id', item.id);

    if (error) {
      toast.error('Failed to delete item');
      return;
    }

    toast.success('Item deleted');
    loadStockItems();
    loadMovements();
  };

  const openAdjustDialog = (item: StockItem, type: 'add' | 'remove') => {
    setSelectedItem(item);
    setAdjustmentType(type);
    setAdjustmentQuantity(0);
    setAdjustmentReason('');
    setIsAdjustDialogOpen(true);
  };

  const fetchData = () => {
    loadStockItems();
    loadMovements();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-6 h-6 animate-spin text-violet-500" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between bg-card/60 backdrop-blur-sm rounded-lg border border-border/50 px-3 py-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-violet-500/10 flex items-center justify-center">
            <Package className="w-3 h-3 text-violet-500" />
          </div>
          <h2 className="text-sm font-semibold">Stock Management</h2>
        </div>
        <div className="flex items-center gap-1.5">
          <Button variant="ghost" size="sm" onClick={fetchData} className="h-7 px-2 text-xs">
            <RefreshCw className="w-3 h-3 mr-1" />
            Refresh
          </Button>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-7 px-2 text-xs bg-violet-500 hover:bg-violet-600">
                <Plus className="w-3 h-3 mr-1" />
                Add Item
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-sm">
              <DialogHeader>
                <DialogTitle className="text-base">Add New Stock Item</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 pt-3">
                <Input
                  placeholder="Item name (e.g., VR Headset)"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="h-8 text-sm"
                />
                <Input
                  type="number"
                  placeholder="Initial quantity"
                  value={newItemQuantity || ''}
                  onChange={(e) => setNewItemQuantity(parseInt(e.target.value) || 0)}
                  className="h-8 text-sm"
                />
                <Button onClick={handleAddItem} className="w-full h-8 text-sm bg-violet-500 hover:bg-violet-600">
                  Add Item
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Tabs defaultValue="inventory" className="space-y-2">
        <TabsList className="h-7">
          <TabsTrigger value="inventory" className="text-[11px] px-2 h-6">Current Inventory</TabsTrigger>
          <TabsTrigger value="movements" className="text-[11px] px-2 h-6">Movement History</TabsTrigger>
        </TabsList>

        {/* Current Inventory Tab */}
        <TabsContent value="inventory" className="space-y-2">
          <div className="grid gap-2 grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {stockItems.map((item) => (
              <div
                key={item.id}
                className="bg-card/80 backdrop-blur-sm rounded-lg border border-border/50 p-2 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-1">
                  <h3 className="font-medium text-xs">{item.name}</h3>
                  {isSuperAdmin && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-5 w-5 text-destructive hover:text-destructive -mr-1"
                      onClick={() => handleDeleteItem(item)}
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </Button>
                  )}
                </div>

                <div className="text-center py-1">
                  <span className="text-lg font-bold text-violet-500">
                    {item.current_quantity.toLocaleString()}
                  </span>
                  <p className="text-[9px] text-muted-foreground uppercase tracking-wide">Available</p>
                </div>

                <div className="flex gap-1 mt-1">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-6 text-[10px] px-1"
                    onClick={() => openAdjustDialog(item, 'add')}
                  >
                    <TrendingUp className="w-2.5 h-2.5 mr-0.5 text-emerald-500" />
                    Add
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-6 text-[10px] px-1"
                    onClick={() => openAdjustDialog(item, 'remove')}
                  >
                    <TrendingDown className="w-2.5 h-2.5 mr-0.5 text-red-500" />
                    Deduct
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {stockItems.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-xs">No stock items yet. Click "Add Item" to get started.</p>
            </div>
          )}
        </TabsContent>

        {/* Movement History Tab */}
        <TabsContent value="movements" className="space-y-2">
          <div className="flex items-center gap-2">
            <Select value={selectedItemFilter} onValueChange={setSelectedItemFilter}>
              <SelectTrigger className="w-32 h-7 text-[11px]">
                <SelectValue placeholder="Filter by item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Items</SelectItem>
                {stockItems.map((item) => (
                  <SelectItem key={item.id} value={item.id} className="text-xs">
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border/50 overflow-hidden bg-card/60 backdrop-blur-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-[10px] h-7 py-1">Date</TableHead>
                  <TableHead className="text-[10px] h-7 py-1">Item</TableHead>
                  <TableHead className="text-[10px] h-7 py-1">Type</TableHead>
                  <TableHead className="text-[10px] h-7 py-1 text-right">Qty</TableHead>
                  <TableHead className="text-[10px] h-7 py-1">Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-6 text-muted-foreground text-xs">
                      No movement history yet
                    </TableCell>
                  </TableRow>
                ) : (
                  movements.map((movement) => (
                    <TableRow key={movement.id} className="text-[11px]">
                      <TableCell className="whitespace-nowrap py-1.5">
                        {format(new Date(movement.created_at), 'dd MMM yy HH:mm')}
                      </TableCell>
                      <TableCell className="py-1.5 font-medium">
                        {movement.stock_item?.name || 'Unknown'}
                      </TableCell>
                      <TableCell className="py-1.5">
                        <Badge
                          variant={movement.quantity > 0 ? 'default' : 'destructive'}
                          className="capitalize text-[9px] px-1 py-0"
                        >
                          {movement.quantity > 0 ? (
                            <TrendingUp className="w-2 h-2 mr-0.5" />
                          ) : (
                            <TrendingDown className="w-2 h-2 mr-0.5" />
                          )}
                          {movement.quantity > 0 ? 'add' : 'deduct'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono py-1.5">
                        <span className={movement.quantity > 0 ? 'text-emerald-600' : 'text-red-500'}>
                          {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-24 truncate py-1.5 text-muted-foreground">
                        {movement.reason || '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Adjust Stock Dialog */}
      <Dialog open={isAdjustDialogOpen} onOpenChange={setIsAdjustDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">
              {adjustmentType === 'add' ? 'Add Stock' : 'Remove Stock'} - {selectedItem?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 pt-3">
            <div>
              <label className="text-xs text-muted-foreground">Current: {selectedItem?.current_quantity}</label>
              <Input
                type="number"
                placeholder="Quantity"
                value={adjustmentQuantity || ''}
                onChange={(e) => setAdjustmentQuantity(parseInt(e.target.value) || 0)}
                min={1}
                className="h-8 text-sm"
              />
            </div>
            <Input
              placeholder="Reason (optional)"
              value={adjustmentReason}
              onChange={(e) => setAdjustmentReason(e.target.value)}
              className="h-8 text-sm"
            />
            <Button
              onClick={handleAdjustStock}
              className={`w-full h-8 text-sm ${adjustmentType === 'add' ? 'bg-green-500 hover:bg-green-600' : 'bg-orange-500 hover:bg-orange-600'}`}
            >
              {adjustmentType === 'add' ? 'Add' : 'Remove'} {adjustmentQuantity} items
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VRStockManagement;
