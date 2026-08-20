import React, { useState, useEffect, useCallback } from 'react';
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Search, Plus, Trash2, Gift, AlertTriangle, BarChart3, ChevronDown, ChevronUp, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import {
  RechargeOffer,
  SalesRechargeCustomer,
  getRechargeOffers,
  createRechargeOffer,
  deleteRechargeOffer,
  getSalesRechargeData,
  getVisitDatesForCards,
  ChildVisitInfo,
} from '@/lib/rechargeService';

interface RechargeManagementProps {
  isSuperAdmin: boolean;
}

const RechargeManagement: React.FC<RechargeManagementProps> = ({ isSuperAdmin }) => {
  const [offers, setOffers] = useState<RechargeOffer[]>([]);
  const [salesCustomers, setSalesCustomers] = useState<SalesRechargeCustomer[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSalesLoading, setIsSalesLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [visitDatesMap, setVisitDatesMap] = useState<Map<string, string[]>>(new Map());
  const [expandedCards, setExpandedCards] = useState<Set<string>>(new Set());
  // Add form state
  const [newCardNumber, setNewCardNumber] = useState('');
  const [newMobile, setNewMobile] = useState('');
  const [newGuardianName, setNewGuardianName] = useState('');
  const [newUsedVisits, setNewUsedVisits] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadOffers = useCallback(async () => {
    const { data, error } = await getRechargeOffers();
    if (error) {
      toast.error('Failed to load recharge offers');
      return;
    }
    setOffers(data);
    setIsLoading(false);
  }, []);

  const loadSalesData = useCallback(async () => {
    setIsSalesLoading(true);
    const { data, error } = await getSalesRechargeData('trampoline');
    if (error) {
      toast.error('Failed to load sales recharge data');
    } else {
      setSalesCustomers(data);
      // Load visit dates for all cards
      const allCards = data.map(c => c.card_number);
      const { data: datesMap } = await getVisitDatesForCards(allCards);
      setVisitDatesMap(datesMap);
    }
    setIsSalesLoading(false);
  }, []);

  const toggleExpanded = (cardNumber: string) => {
    setExpandedCards(prev => {
      const next = new Set(prev);
      if (next.has(cardNumber)) next.delete(cardNumber);
      else next.add(cardNumber);
      return next;
    });
  };

  useEffect(() => {
    loadOffers();
    loadSalesData();
    const interval = setInterval(loadOffers, 10000);
    return () => clearInterval(interval);
  }, [loadOffers, loadSalesData]);

  const handleAdd = async () => {
    if (!newCardNumber || newCardNumber.length !== 8) {
      toast.error('Card number must be exactly 8 characters');
      return;
    }
    if (!newMobile || newMobile.length < 10) {
      toast.error('Enter a valid mobile number');
      return;
    }
    if (!newGuardianName.trim()) {
      toast.error('Enter customer name');
      return;
    }

    setIsSubmitting(true);
    const { error } = await createRechargeOffer({
      card_number: newCardNumber,
      mobile_number: newMobile,
      guardian_name: newGuardianName.trim(),
      used_visits: newUsedVisits,
    });

    if (error) {
      toast.error('Failed to create recharge offer');
    } else {
      toast.success(`Recharge offer created for ${newGuardianName}`);
      setShowAddDialog(false);
      setNewCardNumber('');
      setNewMobile('');
      setNewGuardianName('');
      setNewUsedVisits(0);
      loadOffers();
      loadSalesData();
    }
    setIsSubmitting(false);
  };

  const handleAddFromSales = (customer: SalesRechargeCustomer) => {
    setNewCardNumber(customer.card_number);
    setNewGuardianName(customer.guardian_name || '');
    setNewMobile(customer.mobile_number || '');
    setNewUsedVisits(Math.min(customer.visit_count, 3));
    setShowAddDialog(true);
  };

  const handleDelete = async (offer: RechargeOffer) => {
    if (!confirm(`Delete recharge offer for ${offer.guardian_name}?`)) return;
    const { error } = await deleteRechargeOffer(offer.id);
    if (error) {
      toast.error('Failed to delete');
    } else {
      toast.success('Deleted');
      loadOffers();
      loadSalesData();
    }
  };

  // Build enriched offers: merge tracked offers with sales data
  const getEnrichedOffers = () => {
    const salesMap = new Map(salesCustomers.map(c => [c.card_number, c]));
    return offers.map(offer => ({
      ...offer,
      salesData: salesMap.get(offer.card_number) || null,
    }));
  };

  const enrichedOffers = getEnrichedOffers();

  const filtered = enrichedOffers.filter(o => {
    const matchesSearch =
      o.guardian_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.card_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.mobile_number.includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Untracked sales customers (not yet in tracked offers)
  const untrackedSales = salesCustomers.filter(c => !c.has_tracked_offer);
  const filteredUntracked = untrackedSales.filter(c => {
    const term = searchTerm.toLowerCase();
    return (
      c.card_number.toLowerCase().includes(term) ||
      (c.guardian_name || '').toLowerCase().includes(term) ||
      (c.mobile_number || '').includes(searchTerm)
    );
  });

  const activeCount = offers.filter(o => o.status === 'active').length;
  const completedCount = offers.filter(o => o.status === 'completed').length;

  // Sales analytics
  const totalSalesCards = salesCustomers.length;
  const multiVisitCustomers = salesCustomers.filter(c => c.visit_count >= 2).length;
  const totalRevenue = salesCustomers.reduce((acc, c) => acc + c.total_spent, 0);
  const untrackedCount = untrackedSales.length;

  const formatCurrency = (amount: number) =>
    new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

  return (
    <div className="space-y-4">
      {/* Stats - Combined tracked + sales analytics */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">{offers.length}</div>
          <div className="text-xs text-muted-foreground mt-1">Tracked Offers</div>
        </div>
        <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold text-emerald-500">{activeCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Active</div>
        </div>
        <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center">
          <div className="text-2xl font-bold text-muted-foreground">{completedCount}</div>
          <div className="text-xs text-muted-foreground mt-1">Completed</div>
        </div>
      </div>

      {/* Sales Analytics Row */}
      {!isSalesLoading && totalSalesCards > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 mb-1">
              <BarChart3 className="w-3.5 h-3.5 text-primary" />
              <span className="text-xs text-muted-foreground">Sales Cards</span>
            </div>
            <div className="text-xl font-bold text-primary">{totalSalesCards}</div>
          </div>
          <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1">2+ Visits</div>
            <div className="text-xl font-bold text-emerald-500">{multiVisitCustomers}</div>
          </div>
          <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1">Not Tracked</div>
            <div className="text-xl font-bold text-amber-500">{untrackedCount}</div>
          </div>
          <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-3 text-center">
            <div className="text-xs text-muted-foreground mb-1">Total Revenue</div>
            <div className="text-lg font-bold text-secondary">{formatCurrency(totalRevenue)}</div>
          </div>
        </div>
      )}

      {/* Search & Actions */}
      <div className="flex gap-3 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, card, or mobile..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-10 rounded-xl bg-card/80"
          />
        </div>
        <Button onClick={() => { setNewCardNumber(''); setNewMobile(''); setNewGuardianName(''); setNewUsedVisits(0); setShowAddDialog(true); }} className="gap-1.5">
          <Plus className="w-4 h-4" />
          Add Recharge
        </Button>
      </div>

      {/* Filter */}
      <div className="flex gap-2">
        {(['all', 'active', 'completed'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setStatusFilter(f)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
              statusFilter === f
                ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/25'
                : 'bg-card/80 text-muted-foreground hover:bg-muted'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Tracked Offers Table (with sales data merged) */}
      <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 border-b border-border">
              <tr>
                <th className="text-left p-3 font-semibold">Customer</th>
                <th className="text-left p-3 font-semibold">Card Number</th>
                <th className="text-center p-3 font-semibold">Kids</th>
                <th className="text-left p-3 font-semibold">Visits Used</th>
                <th className="text-left p-3 font-semibold">Remaining</th>
                <th className="text-right p-3 font-semibold">Sales Spent</th>
                <th className="text-left p-3 font-semibold">Status</th>
                {isSuperAdmin && <th className="text-left p-3 font-semibold">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">Loading...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={8} className="p-8 text-center text-muted-foreground">
                  <Gift className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  No recharge offers found
                </td></tr>
              ) : (
                filtered.map((offer) => {
                  const remaining = offer.total_visits - offer.used_visits;
                  const visitDates = visitDatesMap.get(offer.card_number) || [];
                  const isExpanded = expandedCards.has(offer.card_number);
                  return (
                    <React.Fragment key={offer.id}>
                      <tr className="border-b border-border hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => toggleExpanded(offer.card_number)}>
                        <td className="p-3">
                          <div className="font-semibold">{offer.guardian_name}</div>
                          <div className="text-xs text-muted-foreground">{offer.mobile_number}</div>
                        </td>
                        <td className="p-3 font-mono text-xs tracking-wider">{offer.card_number}</td>
                        <td className="p-3 text-center">
                          <span className="px-2 py-1 rounded-full text-xs font-bold bg-primary/10 text-primary">
                            {offer.salesData?.children_count || '—'}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="flex gap-1">
                            {[1, 2, 3].map((v) => (
                              <div key={v} className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                                v <= offer.used_visits ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
                              }`}>{v}</div>
                            ))}
                          </div>
                        </td>
                        <td className="p-3">
                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                            remaining === 0 ? 'bg-destructive/10 text-destructive'
                              : remaining === 1 ? 'bg-amber-100 text-amber-700'
                              : 'bg-emerald-100 text-emerald-700'
                          }`}>{remaining} visit{remaining !== 1 ? 's' : ''} left</span>
                        </td>
                        <td className="p-3 text-right">
                          {offer.salesData ? (
                            <span className="font-medium text-emerald-600">{formatCurrency(offer.salesData.total_spent)}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">—</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                              offer.status === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
                            }`}>{offer.status === 'active' ? '✅ Active' : '⏹ Completed'}</span>
                            {visitDates.length > 0 && (
                              isExpanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                          </div>
                        </td>
                        {isSuperAdmin && (
                          <td className="p-3" onClick={(e) => e.stopPropagation()}>
                            <Button onClick={() => handleDelete(offer)} size="sm" variant="ghost" className="text-destructive hover:text-destructive">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </td>
                        )}
                      </tr>
                      {isExpanded && (
                        <tr className="bg-muted/20">
                          <td colSpan={isSuperAdmin ? 8 : 7} className="px-4 py-3">
                            {/* Per-child visit breakdown */}
                            {offer.salesData && offer.salesData.children.length > 0 && (
                              <div className="mb-3">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="text-sm font-semibold">👧 Per-Child Visits ({offer.salesData.children_count} child{offer.salesData.children_count > 1 ? 'ren' : ''})</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  {offer.salesData.children.map((child: ChildVisitInfo, ci: number) => (
                                    <div key={ci} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-card border border-border">
                                      <div className="flex-1">
                                        <span className="text-sm font-medium">{child.name}</span>
                                        {child.age && <span className="text-xs text-muted-foreground ml-1">({child.age} yrs)</span>}
                                      </div>
                                      <div className="flex gap-1">
                                        {[1, 2, 3].map((v) => (
                                          <div key={v} className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                            v <= child.visit_count ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
                                          }`}>{v}</div>
                                        ))}
                                      </div>
                                      <span className={`text-xs font-bold ${
                                        child.visit_count >= 3 ? 'text-destructive' : 'text-emerald-600'
                                      }`}>
                                        {Math.max(0, 3 - child.visit_count)} left
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {/* Visit dates */}
                            {visitDates.length > 0 && (
                              <>
                                <div className="flex items-center gap-2 mb-2">
                                  <Calendar className="w-4 h-4 text-primary" />
                                  <span className="text-sm font-semibold">Visit Dates ({visitDates.length})</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                  {visitDates.map((date, i) => (
                                    <span key={i} className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-medium">
                                      Visit {i + 1}: {format(new Date(date), 'MMM d, yyyy')}
                                    </span>
                                  ))}
                                </div>
                              </>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Untracked Customers from Sales */}
      {filteredUntracked.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
            <span className="text-amber-700">
              <strong>{untrackedCount}</strong> customer{untrackedCount > 1 ? 's' : ''} from sales data not tracked yet. Click "Track" to add.
            </span>
          </div>

          <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-amber-500/20 overflow-hidden shadow-lg">
            <div className="px-4 py-2.5 bg-amber-500/5 border-b border-amber-500/20 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span className="text-sm font-semibold text-amber-700">Untracked Sales Customers</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="text-left p-3 font-semibold">Customer</th>
                    <th className="text-left p-3 font-semibold">Card Number</th>
                    <th className="text-center p-3 font-semibold">Visits</th>
                    <th className="text-right p-3 font-semibold">Spent</th>
                    <th className="text-left p-3 font-semibold">Last Visit</th>
                    <th className="text-right p-3 font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUntracked.map((customer) => {
                    const visitDates = visitDatesMap.get(customer.card_number) || [];
                    const isExpanded = expandedCards.has(customer.card_number);
                    return (
                      <React.Fragment key={customer.card_number}>
                        <tr className="border-b border-border hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => toggleExpanded(customer.card_number)}>
                          <td className="p-3">
                            <div className="font-semibold">{customer.guardian_name || <span className="text-muted-foreground italic">Unknown</span>}</div>
                            {customer.mobile_number && (
                              <div className="text-xs text-muted-foreground">{customer.mobile_number}</div>
                            )}
                          </td>
                          <td className="p-3 font-mono text-xs tracking-wider">{customer.card_number}</td>
                          <td className="p-3 text-center">
                            <div className="flex gap-1 justify-center">
                              {[1, 2, 3].map((v) => (
                                <div key={v} className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                                  v <= customer.visit_count
                                    ? customer.visit_count > 3 ? 'bg-destructive text-white' : 'bg-emerald-500 text-white'
                                    : 'bg-muted text-muted-foreground'
                                }`}>{v}</div>
                              ))}
                              {customer.visit_count > 3 && (
                                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold bg-destructive/10 text-destructive">
                                  +{customer.visit_count - 3}
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-right font-medium text-emerald-600">{formatCurrency(customer.total_spent)}</td>
                          <td className="p-3 text-muted-foreground text-xs">
                            <div className="flex items-center gap-1">
                              {format(new Date(customer.last_visit), 'MMM d, yyyy')}
                              {visitDates.length > 0 && (
                                isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                              )}
                            </div>
                          </td>
                          <td className="p-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <Button size="sm" variant="outline" onClick={() => handleAddFromSales(customer)} className="text-xs">
                              <Plus className="w-3 h-3 mr-1" />
                              Track
                            </Button>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-muted/20">
                            <td colSpan={6} className="px-4 py-3">
                              {/* Per-child breakdown */}
                              {customer.children.length > 0 && (
                                <div className="mb-3">
                                  <div className="flex items-center gap-2 mb-2">
                                    <span className="text-sm font-semibold">👧 Children ({customer.children_count})</span>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {customer.children.map((child: ChildVisitInfo, ci: number) => (
                                      <div key={ci} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-card border border-border">
                                        <div className="flex-1">
                                          <span className="text-sm font-medium">{child.name}</span>
                                          {child.age && <span className="text-xs text-muted-foreground ml-1">({child.age} yrs)</span>}
                                        </div>
                                        <div className="flex gap-1">
                                          {[1, 2, 3].map((v) => (
                                            <div key={v} className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                                              v <= child.visit_count ? 'bg-emerald-500 text-white' : 'bg-muted text-muted-foreground'
                                            }`}>{v}</div>
                                          ))}
                                        </div>
                                        <span className={`text-xs font-bold ${
                                          child.visit_count >= 3 ? 'text-destructive' : 'text-emerald-600'
                                        }`}>
                                          {Math.max(0, 3 - child.visit_count)} left
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              {/* Visit dates */}
                              {visitDates.length > 0 && (
                                <>
                                  <div className="flex items-center gap-2 mb-2">
                                    <Calendar className="w-4 h-4 text-primary" />
                                    <span className="text-sm font-semibold">Visit Dates ({visitDates.length})</span>
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {visitDates.map((date, i) => (
                                      <span key={i} className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs font-medium">
                                        Visit {i + 1}: {format(new Date(date), 'MMM d, yyyy')}
                                      </span>
                                    ))}
                                  </div>
                                </>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gift className="w-5 h-5 text-primary" />
              Add 999 Recharge Offer
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Customer Name <span className="text-destructive">*</span></label>
              <Input placeholder="Full Name" value={newGuardianName} onChange={(e) => setNewGuardianName(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Card Number <span className="text-destructive">*</span></label>
              <Input
                placeholder="8-digit (e.g. 02D8799F)"
                value={newCardNumber}
                onChange={(e) => { const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (val.length <= 8) setNewCardNumber(val); }}
                maxLength={8}
                className="font-mono tracking-wider"
              />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Mobile Number <span className="text-destructive">*</span></label>
              <Input type="tel" placeholder="10-15 digits" value={newMobile} onChange={(e) => setNewMobile(e.target.value.replace(/[^0-9]/g, '').slice(0, 15))} maxLength={15} />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Visits Already Completed</label>
              <p className="text-xs text-muted-foreground mb-2">Set this for existing customers who already used some visits</p>
              <div className="flex gap-2">
                {[0, 1, 2, 3].map((v) => (
                  <button
                    key={v}
                    onClick={() => setNewUsedVisits(v)}
                    className={`flex-1 py-3 rounded-xl border-2 font-bold text-lg transition-all ${
                      newUsedVisits === v ? 'border-primary bg-primary/10 text-primary' : 'border-border hover:border-primary/50'
                    }`}
                  >{v}</button>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowAddDialog(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleAdd} disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Creating...' : 'Create Offer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RechargeManagement;
