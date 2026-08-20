import React, { useState, useCallback, useEffect } from 'react';
import { format, startOfYear, startOfDay, endOfDay } from 'date-fns';
import { BarChart3, TrendingUp, CreditCard, Package, Calendar as CalendarIcon, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { getSalesAnalytics, SalesAnalytics as SalesAnalyticsType } from '@/lib/salesService';
import { Progress } from '@/components/ui/progress';

interface SalesAnalyticsProps {
  storeType: 'trampoline' | 'vr';
}

const SalesAnalytics: React.FC<SalesAnalyticsProps> = ({ storeType }) => {
  const [analytics, setAnalytics] = useState<SalesAnalyticsType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [fromDate, setFromDate] = useState<Date>(startOfYear(new Date()));
  const [toDate, setToDate] = useState<Date>(new Date());

  const loadAnalytics = useCallback(async () => {
    setIsLoading(true);
    const data = await getSalesAnalytics(storeType, startOfDay(fromDate), endOfDay(toDate));
    setAnalytics(data);
    setIsLoading(false);
  }, [storeType, fromDate, toDate]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const matchedTotal = (analytics?.newCardSales || 0) + (analytics?.oldCardSales || 0);
  const unmatchedSales = (analytics?.totalSales || 0) - matchedTotal;

  return (
    <div className="space-y-6">
      {/* Date Range Selector */}
      <div className="bg-card rounded-2xl border border-border/50 p-4">
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-sm font-medium">Date Range:</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[140px]">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(fromDate, 'MMM d, yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 z-50" align="start">
              <Calendar
                mode="single"
                selected={fromDate}
                onSelect={(date) => date && setFromDate(date)}
                disabled={(date) => date > toDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <span className="text-muted-foreground">to</span>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="w-[140px]">
                <CalendarIcon className="mr-2 h-4 w-4" />
                {format(toDate, 'MMM d, yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 z-50" align="start">
              <Calendar
                mode="single"
                selected={toDate}
                onSelect={(date) => date && setToDate(date)}
                disabled={(date) => date > new Date() || date < fromDate}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          <Button variant="secondary" size="sm" onClick={loadAnalytics} disabled={isLoading}>
            <RefreshCw className={cn("w-4 h-4 mr-1", isLoading && "animate-spin")} />
            Refresh
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Loading analytics...</div>
      ) : !analytics || analytics.totalTransactions === 0 ? (
        <div className="text-center py-12 text-muted-foreground">
          <BarChart3 className="w-12 h-12 mx-auto mb-2 opacity-50" />
          No sales data available for selected period
        </div>
      ) : (
        <>
          {/* Key Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-7 gap-4">
            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <TrendingUp className="w-4 h-4" />
                <span className="text-xs font-medium">Total Sales & Tax</span>
              </div>
              <div className="text-2xl font-bold text-emerald-600">
                {formatCurrency(analytics.totalSales)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Tax: {formatCurrency(analytics.totalTax)} · {analytics.totalTransactions.toLocaleString()} txns
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <CreditCard className="w-4 h-4" />
                <span className="text-xs font-medium">Unique Cards & ARPU</span>
              </div>
              <div className="text-2xl font-bold">{analytics.uniqueCards.toLocaleString()}</div>
              <div className="text-xs text-muted-foreground mt-1">
                ARPU: {formatCurrency(analytics.arpu)}
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <div className="w-4 h-4 flex items-center justify-center">🆕</div>
                <span className="text-xs font-medium">New Cards</span>
              </div>
              <div className="text-2xl font-bold text-blue-600">
                {analytics.newCardCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {formatCurrency(analytics.newCardSales)} sales
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <div className="w-4 h-4 flex items-center justify-center">🔄</div>
                <span className="text-xs font-medium">Old Cards Recharged</span>
              </div>
              <div className="text-2xl font-bold text-orange-600">
                {analytics.oldCardCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {formatCurrency(analytics.oldCardSales)} sales
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <div className="w-4 h-4 flex items-center justify-center">💳</div>
                <span className="text-xs font-medium">Old Cards (No Recharge)</span>
              </div>
              <div className="text-2xl font-bold text-purple-600">
                {analytics.oldCardNoRechargeCount.toLocaleString()}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Played with existing balance
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <div className="w-4 h-4 flex items-center justify-center">🎂</div>
                <span className="text-xs font-medium">Birthdays</span>
              </div>
              <div className="text-2xl font-bold text-pink-600">
                {formatCurrency(analytics.birthdaySales)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                {analytics.birthdayCount} events · {analytics.birthdayParticipants} kids
              </div>
            </div>

            <div className="bg-card rounded-2xl border border-border/50 p-4">
              <div className="flex items-center gap-2 text-muted-foreground mb-2">
                <BarChart3 className="w-4 h-4" />
                <span className="text-xs font-medium">Avg per Transaction</span>
              </div>
              <div className="text-2xl font-bold">
                {formatCurrency(analytics.avgTransactionValue)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                per line item
              </div>
            </div>
          </div>

          {/* Recharge Split Visual */}
          <div className="bg-card rounded-2xl border border-border/50 p-6">
            <h3 className="text-lg font-semibold mb-4">New vs Old Card Recharge Split</h3>
            
            {matchedTotal > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="flex items-center gap-1">
                        <span className="w-3 h-3 rounded bg-blue-500"></span>
                        New Cards: {formatCurrency(analytics.newCardSales)}
                      </span>
                      <span className="font-medium">{analytics.newCardPercentage.toFixed(1)}%</span>
                    </div>
                    <Progress value={analytics.newCardPercentage} className="h-3" />
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-2">
                      <span className="flex items-center gap-1">
                        <span className="w-3 h-3 rounded bg-gray-500"></span>
                        Old Cards (Recharged): {formatCurrency(analytics.oldCardSales)}
                      </span>
                      <span className="font-medium">{(100 - analytics.newCardPercentage).toFixed(1)}%</span>
                    </div>
                    <Progress value={100 - analytics.newCardPercentage} className="h-3 [&>div]:bg-gray-500" />
                  </div>
                </div>

                {analytics.oldCardNoRechargeCount > 0 && (
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <div className="flex justify-between text-sm mb-2">
                        <span className="flex items-center gap-1">
                          <span className="w-3 h-3 rounded bg-purple-500"></span>
                          Old Cards (No Recharge): {analytics.oldCardNoRechargeCount} cards
                        </span>
                        <span className="font-medium text-purple-600">
                          {((analytics.oldCardNoRechargeCount / (analytics.oldCardCount + analytics.oldCardNoRechargeCount)) * 100).toFixed(1)}% of old cards
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {unmatchedSales > 0 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    * {formatCurrency(unmatchedSales)} in sales could not be matched with waiver records
                  </p>
                )}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-4">
                No card numbers matched with waiver data. Make sure to capture card numbers during check-in.
              </p>
            )}
          </div>

          {/* Product Breakdown */}
          <div className="bg-card rounded-2xl border border-border/50 p-6">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Package className="w-5 h-5" />
              Product Breakdown (All)
            </h3>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 border-b border-border">
                  <tr>
                    <th className="text-left p-3 font-semibold">Product</th>
                    <th className="text-right p-3 font-semibold">Count</th>
                    <th className="text-right p-3 font-semibold">Total Sales</th>
                    <th className="text-right p-3 font-semibold">% of Total</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.productBreakdown.slice(0, 10).map((product, idx) => (
                    <tr key={idx} className="border-b border-border/50 hover:bg-muted/30">
                      <td className="p-3 font-medium">{product.product}</td>
                      <td className="p-3 text-right">{product.count.toLocaleString()}</td>
                      <td className="p-3 text-right text-emerald-600">{formatCurrency(product.sales)}</td>
                      <td className="p-3 text-right text-muted-foreground">
                        {((product.sales / analytics.totalSales) * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* New Card Product Breakdown */}
          {analytics.newCardProductBreakdown.length > 0 && (
            <div className="bg-card rounded-2xl border border-blue-200 p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-blue-700">
                🆕 New Card Product Breakdown
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-blue-50 border-b border-blue-200">
                    <tr>
                      <th className="text-left p-3 font-semibold">Product</th>
                      <th className="text-right p-3 font-semibold">Count</th>
                      <th className="text-right p-3 font-semibold">Total Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.newCardProductBreakdown.slice(0, 5).map((product, idx) => (
                      <tr key={idx} className="border-b border-blue-100 hover:bg-blue-50/50">
                        <td className="p-3 font-medium">{product.product}</td>
                        <td className="p-3 text-right">{product.count.toLocaleString()}</td>
                        <td className="p-3 text-right text-blue-600">{formatCurrency(product.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Old Card Product Breakdown */}
          {analytics.oldCardProductBreakdown.length > 0 && (
            <div className="bg-card rounded-2xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-gray-700">
                🔄 Old Card (Recharge) Product Breakdown
              </h3>
              
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left p-3 font-semibold">Product</th>
                      <th className="text-right p-3 font-semibold">Count</th>
                      <th className="text-right p-3 font-semibold">Total Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.oldCardProductBreakdown.slice(0, 5).map((product, idx) => (
                      <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50/50">
                        <td className="p-3 font-medium">{product.product}</td>
                        <td className="p-3 text-right">{product.count.toLocaleString()}</td>
                        <td className="p-3 text-right text-gray-600">{formatCurrency(product.sales)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SalesAnalytics;
