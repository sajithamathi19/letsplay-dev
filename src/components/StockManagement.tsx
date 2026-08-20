import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Package, Plus, Minus, Edit2, Trash2, TrendingUp, TrendingDown, RefreshCw, Calendar, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import {
  StockItem,
  StockMovement,
  getStockItems,
  getStockMovements,
  addStockItem,
  updateStockItem,
  deleteStockItem,
  addStockMovement,
  deleteStockMovement,
  getTotalSocksStock,
} from '@/lib/stockService';
import SockSizesManager from './SockSizesManager';

interface StockManagementProps {
  isSuperAdmin: boolean;
}

const StockManagement: React.FC<StockManagementProps> = ({ isSuperAdmin }) => {
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedItemId, setSelectedItemId] = useState<string>('all');

  // Socks consolidated state
  const [socksTotal, setSocksTotal] = useState(0);
  const [socksBySize, setSocksBySize] = useState<Record<string, number>>({});
  const [showSockSizesManager, setShowSockSizesManager] = useState(false);

  // Dialog states
  const [showAddItemDialog, setShowAddItemDialog] = useState(false);
  const [showEditItemDialog, setShowEditItemDialog] = useState(false);
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<StockItem | null>(null);
  const [movementItem, setMovementItem] = useState<StockItem | null>(null);

  // Form states
  const [newItemName, setNewItemName] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState(0);
  const [movementType, setMovementType] = useState<'add' | 'deduct'>('add');
  const [movementQuantity, setMovementQuantity] = useState(0);
  const [movementReason, setMovementReason] = useState('');
  const [movementDate, setMovementDate] = useState(format(new Date(), 'yyyy-MM-dd'));

  const fetchData = async () => {
    setIsLoading(true);
    const [itemsResult, movementsResult, socksResult] = await Promise.all([
      getStockItems(),
      getStockMovements(selectedItemId === 'all' ? undefined : selectedItemId),
      getTotalSocksStock(),
    ]);

    if (!itemsResult.error) {
      // Filter out ALL sock items (both "Socks" and "Socks XS", etc.) - we show them consolidated
      const nonSockItems = itemsResult.data.filter(item => 
        !item.name.startsWith('Socks') || (!item.is_auto_deduct && item.name !== 'Socks')
      );
      setStockItems(nonSockItems);
    }
    if (!movementsResult.error) {
      // Filter out auto-deducted sock movements - only show when socks are added
      const filteredMovements = movementsResult.data.filter(movement => {
        const isSockItem = movement.stock_item?.name?.startsWith('Socks');
        const isAutoDeduct = movement.reason === 'Customer check-in (auto)';
        // Hide sock auto-deductions, show sock additions and all other items
        return !(isSockItem && isAutoDeduct);
      });
      setMovements(filteredMovements);
    }
    if (!socksResult.error) {
      setSocksTotal(socksResult.quantity);
      setSocksBySize(socksResult.bySize);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [selectedItemId]);

  const handleAddItem = async () => {
    if (!newItemName.trim()) {
      toast.error('Please enter item name');
      return;
    }

    const { error } = await addStockItem(newItemName.trim(), newItemQuantity, false);
    if (error) {
      toast.error('Failed to add stock item');
      return;
    }

    toast.success('Stock item added successfully');
    setShowAddItemDialog(false);
    setNewItemName('');
    setNewItemQuantity(0);
    fetchData();
  };

  const handleUpdateItem = async () => {
    if (!editingItem) return;

    const { error } = await updateStockItem(editingItem.id, {
      name: editingItem.name,
      current_quantity: editingItem.current_quantity,
    });

    if (error) {
      toast.error('Failed to update stock item');
      return;
    }

    toast.success('Stock item updated successfully');
    setShowEditItemDialog(false);
    setEditingItem(null);
    fetchData();
  };

  const handleDeleteItem = async (item: StockItem) => {
    if (!confirm(`Delete "${item.name}"? This will also delete all movement history.`)) {
      return;
    }

    const { error } = await deleteStockItem(item.id);
    if (error) {
      toast.error('Failed to delete stock item');
      return;
    }

    toast.success('Stock item deleted');
    fetchData();
  };

  const handleAddMovement = async () => {
    if (!movementItem || movementQuantity <= 0) {
      toast.error('Please enter a valid quantity');
      return;
    }

    // For non-socks items, require reason and date
    if (!movementItem.is_auto_deduct && movementType === 'deduct' && !movementReason.trim()) {
      toast.error('Please enter reason for deduction');
      return;
    }

    const { error } = await addStockMovement(
      movementItem.id,
      movementType,
      movementQuantity,
      movementReason.trim() || undefined,
      movementDate || undefined
    );

    if (error) {
      toast.error('Failed to record movement');
      return;
    }

    toast.success(`Stock ${movementType === 'add' ? 'added' : 'deducted'} successfully`);
    setShowMovementDialog(false);
    setMovementItem(null);
    setMovementQuantity(0);
    setMovementReason('');
    setMovementDate(format(new Date(), 'yyyy-MM-dd'));
    fetchData();
  };

  const handleDeleteMovement = async (movement: StockMovement) => {
    if (!confirm('Delete this movement record?')) {
      return;
    }

    const { error } = await deleteStockMovement(movement.id);
    if (error) {
      toast.error('Failed to delete movement');
      return;
    }

    toast.success('Movement deleted');
    fetchData();
  };

  const openMovementDialog = (item: StockItem, type: 'add' | 'deduct') => {
    setMovementItem(item);
    setMovementType(type);
    setMovementQuantity(0);
    setMovementReason('');
    setMovementDate(format(new Date(), 'yyyy-MM-dd'));
    setShowMovementDialog(true);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-card/60 backdrop-blur-sm rounded-xl border border-border/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
            <Package className="w-4 h-4 text-primary" />
          </div>
          <h2 className="text-lg font-semibold">Stock Management</h2>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={fetchData} className="h-8 px-3">
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowAddItemDialog(true)} className="h-8 px-3">
            <Plus className="w-3.5 h-3.5 mr-1.5" />
            Add Item
          </Button>
        </div>
      </div>

      <Tabs defaultValue="inventory" className="space-y-3">
        <TabsList className="h-9">
          <TabsTrigger value="inventory" className="text-xs px-3">Current Inventory</TabsTrigger>
          <TabsTrigger value="movements" className="text-xs px-3">Movement History</TabsTrigger>
        </TabsList>

        {/* Current Inventory Tab */}
        <TabsContent value="inventory" className="space-y-3">
          <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {/* Consolidated Socks Card */}
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 backdrop-blur-sm rounded-xl border-2 border-amber-200 dark:border-amber-800 p-3 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-lg">🧦</span>
                  <h3 className="font-medium text-sm">Socks</h3>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Auto</Badge>
                </div>
              </div>

              <div className="text-center py-2">
                <span className={`text-2xl font-bold ${
                  socksTotal <= 50 
                    ? 'text-destructive' 
                    : socksTotal <= 150 
                      ? 'text-amber-600' 
                      : 'text-emerald-600'
                }`}>
                  {socksTotal.toLocaleString()}
                </span>
                <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">Total Stock</p>
              </div>

              {/* Size breakdown preview */}
              <div className="flex flex-wrap gap-1 justify-center mb-2">
                {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map(size => (
                  <Badge 
                    key={size} 
                    variant="outline" 
                    className={`text-[9px] px-1.5 py-0 ${
                      (socksBySize[size] || 0) <= 10 
                        ? 'border-destructive text-destructive' 
                        : (socksBySize[size] || 0) <= 30 
                          ? 'border-amber-500 text-amber-600' 
                          : ''
                    }`}
                  >
                    {size}: {socksBySize[size] || 0}
                  </Badge>
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                className="w-full h-7 text-xs"
                onClick={() => setShowSockSizesManager(true)}
              >
                <ExternalLink className="w-3 h-3 mr-1" />
                Manage Sizes
              </Button>
            </div>

            {/* Other stock items */}
            {stockItems.map((item) => (
              <div
                key={item.id}
                className="bg-card/80 backdrop-blur-sm rounded-xl border border-border/50 p-3 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-medium text-sm">{item.name}</h3>
                    {item.is_auto_deduct && (
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">Auto</Badge>
                    )}
                  </div>
                  <div className="flex items-center -mr-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6"
                      onClick={() => {
                        setEditingItem({ ...item });
                        setShowEditItemDialog(true);
                      }}
                    >
                      <Edit2 className="w-3 h-3" />
                    </Button>
                    {isSuperAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={() => handleDeleteItem(item)}
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="text-center py-2">
                  <span className="text-2xl font-bold text-primary">
                    {item.current_quantity.toLocaleString()}
                  </span>
                  <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wide">Available</p>
                </div>

                <div className="flex gap-1.5 mt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-7 text-xs px-2"
                    onClick={() => openMovementDialog(item, 'add')}
                  >
                    <TrendingUp className="w-3 h-3 mr-1 text-emerald-500" />
                    Add
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 h-7 text-xs px-2"
                    onClick={() => openMovementDialog(item, 'deduct')}
                  >
                    <TrendingDown className="w-3 h-3 mr-1 text-red-500" />
                    Deduct
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {stockItems.length === 0 && socksTotal === 0 && !isLoading && (
            <div className="text-center py-10 text-muted-foreground">
              <Package className="w-10 h-10 mx-auto mb-3 opacity-50" />
              <p className="text-sm">No stock items yet. Click "Add Item" to get started.</p>
            </div>
          )}
        </TabsContent>

        {/* Movement History Tab */}
        <TabsContent value="movements" className="space-y-3">
          <div className="flex items-center gap-3">
            <Select value={selectedItemId} onValueChange={setSelectedItemId}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <SelectValue placeholder="Filter by item" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Items</SelectItem>
                {stockItems.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-xl border border-border/50 overflow-hidden bg-card/60 backdrop-blur-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="text-xs h-9">Date</TableHead>
                  <TableHead className="text-xs h-9">Item</TableHead>
                  <TableHead className="text-xs h-9">Type</TableHead>
                  <TableHead className="text-xs h-9 text-right">Qty</TableHead>
                  <TableHead className="text-xs h-9">Reason</TableHead>
                  <TableHead className="text-xs h-9">Waiver</TableHead>
                  {isSuperAdmin && <TableHead className="w-10 h-9"></TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {movements.map((movement) => (
                  <TableRow key={movement.id} className="text-xs">
                    <TableCell className="whitespace-nowrap py-2">
                      {format(new Date(movement.created_at), 'dd MMM yy HH:mm')}
                    </TableCell>
                    <TableCell className="py-2 font-medium">{movement.stock_item?.name || 'Unknown'}</TableCell>
                    <TableCell className="py-2">
                      <Badge
                        variant={movement.movement_type === 'add' ? 'default' : 'destructive'}
                        className="capitalize text-[10px] px-1.5 py-0"
                      >
                        {movement.movement_type === 'add' ? (
                          <TrendingUp className="w-2.5 h-2.5 mr-0.5" />
                        ) : (
                          <TrendingDown className="w-2.5 h-2.5 mr-0.5" />
                        )}
                        {movement.movement_type}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono py-2">
                      <span className={movement.movement_type === 'add' ? 'text-emerald-600' : 'text-red-500'}>
                        {movement.movement_type === 'add' ? '+' : '-'}{movement.quantity}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-32 truncate py-2 text-muted-foreground">
                      {movement.reason || '-'}
                    </TableCell>
                    <TableCell className="py-2">
                      {movement.waiver_code ? (
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono">{movement.waiver_code}</Badge>
                      ) : (
                        <span className="text-muted-foreground">-</span>
                      )}
                    </TableCell>
                    {isSuperAdmin && (
                      <TableCell className="py-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-6 w-6 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteMovement(movement)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
                {movements.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={isSuperAdmin ? 7 : 6} className="text-center py-6 text-muted-foreground text-xs">
                      No movement records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add Item Dialog */}
      <Dialog open={showAddItemDialog} onOpenChange={setShowAddItemDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Stock Item</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">Item Name</label>
              <Input
                placeholder="e.g., Grip Tape, Safety Pads"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Initial Quantity</label>
              <Input
                type="number"
                min={0}
                value={newItemQuantity}
                onChange={(e) => setNewItemQuantity(parseInt(e.target.value) || 0)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddItemDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddItem}>Add Item</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={showEditItemDialog} onOpenChange={setShowEditItemDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Stock Item</DialogTitle>
          </DialogHeader>
          {editingItem && (
            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-medium">Item Name</label>
                <Input
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  disabled={editingItem.is_auto_deduct} // Don't allow renaming Socks
                />
              </div>
              <div>
                <label className="text-sm font-medium">Current Quantity</label>
                <Input
                  type="number"
                  min={0}
                  value={editingItem.current_quantity}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      current_quantity: parseInt(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditItemDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateItem}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add/Deduct Movement Dialog */}
      <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {movementType === 'add' ? 'Add Stock' : 'Deduct Stock'} - {movementItem?.name}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium">Quantity</label>
              <Input
                type="number"
                min={1}
                value={movementQuantity || ''}
                onChange={(e) => setMovementQuantity(parseInt(e.target.value) || 0)}
                placeholder="Enter quantity"
              />
            </div>
            <div>
              <label className="text-sm font-medium flex items-center gap-1">
                <Calendar className="w-4 h-4" />
                Date
              </label>
              <Input
                type="date"
                value={movementDate}
                onChange={(e) => setMovementDate(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">
                Reason {movementType === 'deduct' && !movementItem?.is_auto_deduct && '*'}
              </label>
              <Textarea
                value={movementReason}
                onChange={(e) => setMovementReason(e.target.value)}
                placeholder={
                  movementType === 'add'
                    ? 'e.g., New stock received from supplier'
                    : 'e.g., Damaged items removed, Used for event'
                }
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowMovementDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddMovement}
              variant={movementType === 'add' ? 'default' : 'destructive'}
            >
              {movementType === 'add' ? 'Add Stock' : 'Deduct Stock'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Sock Sizes Manager */}
      <SockSizesManager
        open={showSockSizesManager}
        onOpenChange={setShowSockSizesManager}
        onSave={fetchData}
        isSuperAdmin={isSuperAdmin}
      />
    </div>
  );
};

export default StockManagement;
