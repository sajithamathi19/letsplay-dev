import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { format, startOfDay, startOfWeek, startOfMonth, isAfter, addMinutes, differenceInMinutes, subDays, isSameDay } from 'date-fns';
import * as XLSX from 'xlsx';
import { WaiverForm, Duration, SocksOption, CardType, SockSizes, Participant, createEmptySockSizes, getTotalSockCount } from '@/lib/types';
import { getWaivers, getWaiverByCode, updateWaiverStatus, updateWaiverParticipants } from '@/lib/waiversService';
import { getSocksStock } from '@/lib/stockService';
import { useAuth } from '@/hooks/useAuth';
import { sanitizeForExcel } from '@/lib/validation';
import { playNotificationSound, initAudioContext } from '@/lib/notificationSound';
import { queueVoiceAnnouncement, testVoiceAnnouncement, initVoices } from '@/lib/voiceAnnouncementService';
import { downloadWaiverPdf, downloadBulkWaiversPdf } from '@/lib/generateWaiverPdf';
import NotificationOverlay from '@/components/NotificationOverlay';
import EditParticipantsDialog from '@/components/EditParticipantsDialog';
import RechargeManagement from '@/components/RechargeManagement';
import SalesUpload from '@/components/SalesUpload';
import SalesAnalytics from '@/components/SalesAnalytics';
import TrampolineEmployeeManagement from '@/components/trampoline/TrampolineEmployeeManagement';
import TrampolineScheduleManagement from '@/components/trampoline/TrampolineScheduleManagement';
import TrampolineAttendanceManagement from '@/components/trampoline/TrampolineAttendanceManagement';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getActiveRechargeByCard, useRechargeVisit, RechargeOffer } from '@/lib/rechargeService';
import StaffBookingDashboard from '@/components/booking/StaffBookingDashboard';
import { supabase } from '@/integrations/supabase/client';

import { 
  LogOut, 
  Users, 
  Clock, 
  CheckCircle, 
  Search,
  Play,
  RefreshCw,
  Download,
  Bell,
  AlertTriangle,
  CalendarDays,
  ChevronDown,
  Square,
  Edit2,
  FileDown,
  Volume2,
  Package,
  ClipboardCheck,
  Calendar as CalendarIcon,
  Gift,
  BarChart3
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';


const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, adminRole, isLoading: authLoading, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState('waivers');
  const [waivers, setWaivers] = useState<WaiverForm[]>([]);
  const waiversRef = useRef<WaiverForm[]>([]);
  const isFetchingWaiversRef = useRef(false);
  const lastLoadWaiversErrorRef = useRef<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'checked-in' | 'completed'>('pending');
  const [waiversDate, setWaiversDate] = useState<Date>(new Date());
  const notifiedWaivers = useRef<Set<string>>(new Set());
  const [overlayNotification, setOverlayNotification] = useState<{
    type: 'warning' | 'alert';
    title: string;
    message: string;
  } | null>(null);
  const [extensionWaiver, setExtensionWaiver] = useState<WaiverForm | null>(null);
  const [socksStock, setSocksStock] = useState<number>(0);
  const [editingWaiver, setEditingWaiver] = useState<WaiverForm | null>(null);
  const editingWaiverRef = useRef<WaiverForm | null>(null);
  const isSuperAdmin = adminRole === 'super_admin';

  // Request notification permission on mount and init audio/voices
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
    initAudioContext();
    initVoices();
  }, []);

  // ============================================
  // BIRTHDAY BOOKING NOTIFICATIONS
  // ============================================
  useEffect(() => {
    if (!user) return;

    const checkPendingBirthdays = async () => {
      const { data } = await supabase
        .from('birthday_bookings')
        .select('id')
        .eq('status', 'pending');

      if (data && data.length > 0) {
        const notifiedCount = sessionStorage.getItem('birthday_notified_count');
        const currentCount = data.length.toString();
        if (notifiedCount !== currentCount) {
          sessionStorage.setItem('birthday_notified_count', currentCount);
          toast.warning(
            `🎂 You have ${data.length} pending birthday booking${data.length > 1 ? 's' : ''}! Check the Super Admin dashboard.`,
            { duration: 10000 }
          );
        }
      }
    };

    checkPendingBirthdays();
    const hourlyTimer = setInterval(checkPendingBirthdays, 60 * 60 * 1000);
    return () => clearInterval(hourlyTimer);
  }, [user]);

  const sendNotification = useCallback((title: string, body: string, soundType: 'warning' | 'alert' = 'warning') => {
    playNotificationSound(soundType);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.ico' });
    }
    setOverlayNotification({ type: soundType, title, message: body });
  }, []);

  const showDemoNotification = (type: 'warning' | 'alert') => {
    if (type === 'warning') {
      sendNotification(
        '⏰ Session Ending Soon!',
        "Demo Kid's session (30 min) ends in 5 minutes!",
        'warning'
      );
    } else {
      sendNotification(
        '🔴 Session Ended!',
        "Demo Kid's session has ended. Please check them out.",
        'alert'
      );
    }
  };

  const showDemoVoiceAnnouncement = (type: 'warning' | 'ended') => {
    testVoiceAnnouncement(type);
    toast.info(`Playing ${type === 'warning' ? '5-minute warning' : 'session ended'} voice announcement...`);
  };

  useEffect(() => {
    waiversRef.current = waivers;
  }, [waivers]);

  useEffect(() => {
    const checkSessionTimers = () => {
      const now = new Date();
      waiversRef.current
        .filter(w => w.status === 'checked-in' && w.entryTime)
        .forEach(waiver => {
          const entryTime = new Date(waiver.entryTime!);
          const endTime = addMinutes(entryTime, waiver.duration);
          const minutesRemaining = differenceInMinutes(endTime, now);
          
          const notificationKey = `${waiver.id}-5min`;
          
          if (minutesRemaining <= 5 && minutesRemaining > 0 && !notifiedWaivers.current.has(notificationKey)) {
            notifiedWaivers.current.add(notificationKey);
            queueVoiceAnnouncement(waiver.guardianName, 'warning', waiver.duration, minutesRemaining);
            sendNotification(
              '⏰ Session Ending Soon!',
              `${waiver.guardianName}'s session (${waiver.duration} min) ends in ${minutesRemaining} minutes!`,
              'warning'
            );
          }
          
          const endedKey = `${waiver.id}-ended`;
          if (minutesRemaining <= 0 && !notifiedWaivers.current.has(endedKey)) {
            notifiedWaivers.current.add(endedKey);
            queueVoiceAnnouncement(waiver.guardianName, 'ended', waiver.duration);
            setExtensionWaiver(waiver);
            sendNotification(
              '🔴 Session Ended!',
              `${waiver.guardianName}'s session has ended. Extend or check out?`,
              'alert'
            );
          }
        });
    };

    checkSessionTimers();
    const interval = setInterval(checkSessionTimers, 30000);
    return () => clearInterval(interval);
  }, [sendNotification]);

  useEffect(() => {
    if (!authLoading && (!user || (adminRole !== 'store_manager' && adminRole !== 'super_admin'))) {
      navigate('/admin');
    }
  }, [user, adminRole, authLoading, navigate]);

  const [isLoadingWaivers, setIsLoadingWaivers] = useState(true);

  const loadWaivers = useCallback(async (showLoading = false) => {
    if (isFetchingWaiversRef.current) return;
    isFetchingWaiversRef.current = true;

    if (showLoading) setIsLoadingWaivers(true);
    try {
      const { data, error } = await getWaivers();
      if (error) {
        const msg = (error as unknown as { message?: string })?.message || 'Failed to load waivers';
        if (lastLoadWaiversErrorRef.current !== msg) {
          lastLoadWaiversErrorRef.current = msg;
          toast.error(msg);
        }
        return;
      }

      lastLoadWaiversErrorRef.current = null;
      if (data) {
        setWaivers(data);
      }
    } catch (err) {
      console.error('Failed to load waivers:', err);
      const msg = 'Failed to load waivers';
      if (lastLoadWaiversErrorRef.current !== msg) {
        lastLoadWaiversErrorRef.current = msg;
        toast.error(msg);
      }
    } finally {
      setIsLoadingWaivers(false);
      isFetchingWaiversRef.current = false;
    }
  }, []);

  const loadSocksStock = useCallback(async () => {
    const { quantity } = await getSocksStock();
    setSocksStock(quantity);
  }, []);

  useEffect(() => {
    if (user && adminRole) {
      loadWaivers(true);
      loadSocksStock();
      
      const interval = setInterval(() => {
        if (editingWaiverRef.current) return;
        loadWaivers(false);
        loadSocksStock();
      }, 5000);
      
      const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
          loadWaivers(true);
          loadSocksStock();
        }
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
      
      return () => {
        clearInterval(interval);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      };
    }
  }, [user, adminRole, loadWaivers, loadSocksStock]);

  const handleCheckIn = async (waiver: WaiverForm, socks: SocksOption, socksCount: number, sockSizes: SockSizes | null, cardType: CardType, cardNumber?: string) => {
    const entryTime = new Date().toISOString();
    await updateWaiverStatus(waiver.id, { 
      status: 'checked-in', 
      entryTime,
      storeType: 'trampoline',
      socks, 
      socksCount, 
      sockSizes: sockSizes || undefined,
      cardType,
      cardNumber: cardNumber || undefined
    });
    
    const lookupCard = cardNumber || waiver.cardNumber;
    if (lookupCard) {
      const { data: rechargeOffer } = await getActiveRechargeByCard(lookupCard);
      if (rechargeOffer) {
        const visitNumber = rechargeOffer.used_visits + 1;
        const remaining = rechargeOffer.total_visits - rechargeOffer.used_visits;
        if (remaining > 0) {
          await useRechargeVisit(rechargeOffer.id, rechargeOffer.used_visits, rechargeOffer.total_visits);
          if (visitNumber >= rechargeOffer.total_visits) {
            sendNotification(
              '🎫 Offer Fully Used!',
              `${waiver.guardianName}'s 999 Recharge – All ${rechargeOffer.total_visits} visits used. No remaining sessions.`,
              'alert'
            );
          } else {
            toast.info(`🎫 999 Recharge: Visit ${visitNumber} of ${rechargeOffer.total_visits} — ${rechargeOffer.total_visits - visitNumber} visit(s) remaining`, { duration: 8000 });
          }
        } else {
          sendNotification(
            '⛔ Offer Fully Used!',
            `${waiver.guardianName}'s 999 Recharge has been fully used — No remaining sessions.`,
            'alert'
          );
        }
      }
    }
    
    playNotificationSound('success');
    const socksMsg = socks === 'with_socks' ? `With ${socksCount} Socks` : `Without Socks (${socksCount})`;
    const cardMsg = cardType === 'new_card' ? 'New Card' : 'Old Card';
    const cardNumMsg = cardNumber ? ` (${cardNumber})` : '';
    toast.success(`Checked in: ${waiver.guardianName} (${socksMsg}, ${cardMsg}${cardNumMsg})`);
    loadWaivers();
    loadSocksStock();
  };

  const handleCheckOut = async (waiver: WaiverForm) => {
    await updateWaiverStatus(waiver.id, { status: 'completed' });
    playNotificationSound('success');
    toast.success(`Checked out: ${waiver.guardianName}`);
    setExtensionWaiver(null);
    loadWaivers();
  };

  const handleMoveBackToPlaying = async (waiver: WaiverForm) => {
    const entryTime = new Date().toISOString();
    await updateWaiverStatus(waiver.id, { status: 'checked-in', entryTime });
    playNotificationSound('success');
    toast.success(`Moved back to Playing: ${waiver.guardianName}`);
    loadWaivers();
  };

  const handleExtendSession = async (waiver: WaiverForm, extraMinutes: 30 | 60) => {
    const newEntryTime = new Date().toISOString();
    await updateWaiverStatus(waiver.id, { duration: extraMinutes, entryTime: newEntryTime });
    notifiedWaivers.current.delete(`${waiver.id}-ended`);
    notifiedWaivers.current.delete(`${waiver.id}-5min`);
    playNotificationSound('success');
    toast.success(`Extended ${waiver.guardianName}'s session by ${extraMinutes} minutes`);
    setExtensionWaiver(null);
    loadWaivers();
  };

  const [bulkDownloading, setBulkDownloading] = useState(false);

  const handleBulkPdfDownload = async () => {
    const filtered = dateFilteredWaivers;
    if (filtered.length === 0) {
      toast.error('No waivers to download for the selected period');
      return;
    }
    setBulkDownloading(true);
    toast.info(`Preparing ${filtered.length} waiver PDFs...`);
    try {
      const fullWaivers: WaiverForm[] = [];
      for (const w of filtered) {
        const { data } = await getWaiverByCode(w.id);
        fullWaivers.push(data ?? w);
      }
      const label = format(waiversDate, 'MMM_yyyy');
      await downloadBulkWaiversPdf(fullWaivers, label);
      toast.success(`Downloaded ${fullWaivers.length} waivers as PDF`);
    } catch (err) {
      console.error('Bulk PDF download error:', err);
      toast.error('Failed to generate bulk PDF');
    } finally {
      setBulkDownloading(false);
    }
  };

  const handleDurationChange = async (waiverId: string, newDuration: Duration) => {
    await updateWaiverStatus(waiverId, { duration: newDuration });
    playNotificationSound('success');
    toast.success(`Duration updated to ${newDuration} minutes`);
    loadWaivers();
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/admin');
  };

  const [filterFromDate, setFilterFromDate] = useState<Date | null>(null);
  const [filterToDate, setFilterToDate] = useState<Date | null>(null);
  const [customRangeFrom, setCustomRangeFrom] = useState<Date | undefined>(undefined);
  const [customRangeTo, setCustomRangeTo] = useState<Date | undefined>(undefined);

  const updateStatusFilterForDateView = (from: Date, to?: Date) => {
    const today = new Date();
    const isTodayOnly = isSameDay(from, today) && (!to || isSameDay(to, today));
    setFilter(isTodayOnly ? 'pending' : 'all');
  };

  const downloadReport = (period: 'day' | 'week' | 'month' | 'yesterday' | 'last7' | 'custom', customDate?: Date) => {
    const now = new Date();
    let filterDate: Date;
    let endDate: Date = now;
    let periodLabel: string;

    switch (period) {
      case 'day':
        filterDate = startOfDay(now);
        periodLabel = format(now, 'yyyy-MM-dd');
        setFilterFromDate(filterDate);
        setFilterToDate(now);
        setWaiversDate(now);
        updateStatusFilterForDateView(filterDate, now);
        break;
      case 'yesterday':
        filterDate = startOfDay(subDays(now, 1));
        endDate = startOfDay(now);
        periodLabel = format(subDays(now, 1), 'yyyy-MM-dd');
        setFilterFromDate(filterDate);
        setFilterToDate(endDate);
        setWaiversDate(subDays(now, 1));
        updateStatusFilterForDateView(filterDate, endDate);
        break;
      case 'last7':
        filterDate = startOfDay(subDays(now, 7));
        periodLabel = `Last7Days_${format(now, 'yyyy-MM-dd')}`;
        setFilterFromDate(filterDate);
        setFilterToDate(now);
        updateStatusFilterForDateView(filterDate, now);
        break;
      case 'week':
        filterDate = startOfWeek(now, { weekStartsOn: 1 });
        periodLabel = `Week_${format(filterDate, 'yyyy-MM-dd')}`;
        setFilterFromDate(filterDate);
        setFilterToDate(now);
        updateStatusFilterForDateView(filterDate, now);
        break;
      case 'month':
        filterDate = startOfMonth(now);
        periodLabel = format(now, 'yyyy-MM');
        setFilterFromDate(filterDate);
        setFilterToDate(now);
        updateStatusFilterForDateView(filterDate, now);
        break;
      case 'custom':
        if (!customDate) return;
        filterDate = startOfDay(customDate);
        endDate = startOfDay(new Date(customDate.getTime() + 86400000));
        periodLabel = format(customDate, 'yyyy-MM-dd');
        updateStatusFilterForDateView(filterDate, customDate);
        break;
    }

    const filteredData = waivers.filter(w => {
      const submitDate = new Date(w.submittedAt);
      if (period === 'yesterday' || period === 'custom') {
        return isAfter(submitDate, filterDate) && submitDate < endDate;
      }
      return isAfter(submitDate, filterDate);
    });

    if (filteredData.length === 0) {
      toast.error(`No waivers found for this ${period}`);
      return;
    }

    const exportData: Record<string, string | number>[] = [];
    
    filteredData.forEach(w => {
      const socksLabel = w.socks === 'with_socks' 
        ? 'With Socks' 
        : w.socks === 'without_socks' 
          ? 'Without Socks' 
          : 'N/A';
      const actualSocksCount = w.socksCount || w.participants?.length || 0;
      const cardTypeLabel = w.cardType === 'new_card' ? 'New Card' : w.cardType === 'old_card' ? 'Old Card' : 'N/A';
      
      const sockSizesStr = w.sockSizes 
        ? Object.entries(w.sockSizes)
            .filter(([_, count]) => count > 0)
            .map(([size, count]) => `${size}:${count}`)
            .join(', ')
        : '';
      
      w.participants.forEach((p, idx) => {
        exportData.push({
          'Waiver ID': idx === 0 ? w.id : '',
          'Date': idx === 0 ? format(new Date(w.submittedAt), 'yyyy-MM-dd') : '',
          'Time': idx === 0 ? format(new Date(w.submittedAt), 'HH:mm') : '',
          'Contact Name': idx === 0 ? sanitizeForExcel(w.guardianName) : '',
          'Accompanied By': idx === 0 ? ((w.accompaniedByType || 'parent').charAt(0).toUpperCase() + (w.accompaniedByType || 'parent').slice(1)) : '',
          'Mobile': idx === 0 ? w.mobileNumber : '',
          'Duration (min)': idx === 0 ? w.duration : '',
          'Duration Color': idx === 0 ? (w.duration === 30 ? 'Orange' : 'Yellow') : '',
          'Socks': socksLabel,
          'Socks Count': idx === 0 ? actualSocksCount : '',
          'Sock Sizes': idx === 0 ? sockSizesStr : '',
          'Card Type': idx === 0 ? cardTypeLabel : '',
          'Card Number': idx === 0 ? (w.cardNumber || 'N/A') : '',
          'Status': idx === 0 ? w.status : '',
          'Entry Time': idx === 0 ? (w.entryTime ? format(new Date(w.entryTime), 'HH:mm') : 'N/A') : '',
          'Exit Time': idx === 0 ? (w.exitTime ? format(new Date(w.exitTime), 'HH:mm') : 'N/A') : '',
          'Kid Name': sanitizeForExcel(p.name),
          'Age': p.age,
          'Weight (kg)': p.weight,
          'Gender': p.gender,
          'Dress Color': sanitizeForExcel(p.dressColor),
        });
      });
    });

    const totalWithoutSocks = filteredData
      .filter(w => w.socks === 'without_socks')
      .reduce((acc, w) => acc + (w.socksCount || w.participants?.length || 0), 0);
    const totalSocksGiven = filteredData
      .filter(w => w.socks === 'with_socks')
      .reduce((acc, w) => acc + (w.socksCount || 0), 0);

    const newCardCount = filteredData.filter(w => w.cardType === 'new_card').length;
    const oldCardCount = filteredData.filter(w => w.cardType === 'old_card').length;

    const sockSizeTotals: Record<string, number> = { XS: 0, S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
    filteredData.forEach(w => {
      if (w.sockSizes && w.socks === 'with_socks') {
        Object.entries(w.sockSizes).forEach(([size, count]) => {
          if (sockSizeTotals[size] !== undefined) {
            sockSizeTotals[size] += count as number;
          }
        });
      }
    });

    const emptyRow = {
      'Waiver ID': '', 'Date': '', 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '',
      'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Sock Sizes': '', 'Card Type': '', 'Card Number': '',
      'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '',
      'Weight (kg)': '', 'Gender': '', 'Dress Color': '',
    };

    exportData.push({ ...emptyRow });
    exportData.push({ ...emptyRow, 'Waiver ID': 'SUMMARY' });
    exportData.push({ ...emptyRow, 'Waiver ID': 'Total Socks Given', 'Date': totalSocksGiven });
    exportData.push({ ...emptyRow, 'Waiver ID': 'Without Socks', 'Date': totalWithoutSocks });
    exportData.push({ ...emptyRow, 'Waiver ID': 'New Cards', 'Date': newCardCount });
    exportData.push({ ...emptyRow, 'Waiver ID': 'Old Cards', 'Date': oldCardCount });
    exportData.push({ ...emptyRow });
    exportData.push({ ...emptyRow, 'Waiver ID': 'SOCKS BY SIZE' });
    Object.entries(sockSizeTotals).forEach(([size, count]) => {
      exportData.push({ ...emptyRow, 'Waiver ID': `Size ${size}`, 'Date': count });
    });

    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Waivers');
    
    const colWidths = Object.keys(exportData[0]).map(key => ({
      wch: Math.max(key.length, 15)
    }));
    ws['!cols'] = colWidths;

    XLSX.writeFile(wb, `Waivers_${periodLabel}.xlsx`);
    toast.success(`Downloaded ${filteredData.length} waivers`);
  };

  const dateFilteredWaivers = waivers.filter(w => {
    const waiverDate = new Date(w.submittedAt);
    if (filterFromDate && filterToDate) {
      return (isAfter(waiverDate, filterFromDate) || isSameDay(waiverDate, filterFromDate)) &&
             (waiverDate < filterToDate || isSameDay(waiverDate, filterToDate));
    }
    return isSameDay(waiverDate, waiversDate);
  });

  const filteredWaivers = dateFilteredWaivers.filter(w => {
    const matchesSearch = 
      w.guardianName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      w.mobileNumber.includes(searchTerm);
    
    const matchesFilter = 
      filter === 'all' || 
      (filter === 'pending' && w.status === 'pending') ||
      (filter === 'checked-in' && w.status === 'checked-in') ||
      (filter === 'completed' && w.status === 'completed');
    
    return matchesSearch && matchesFilter;
  }).sort((a, b) => {
    if (a.status === 'checked-in' && b.status === 'checked-in' && a.entryTime && b.entryTime) {
      const aEnd = addMinutes(new Date(a.entryTime), a.duration).getTime();
      const bEnd = addMinutes(new Date(b.entryTime), b.duration).getTime();
      return aEnd - bEnd;
    }
    if (a.status === 'checked-in' && b.status !== 'checked-in') return -1;
    if (a.status !== 'checked-in' && b.status === 'checked-in') return 1;
    return 0;
  });

  const totalCount = dateFilteredWaivers.length;

  const pendingKids = dateFilteredWaivers
    .filter(w => w.status === 'pending')
    .reduce((acc, w) => acc + (w.participants?.length || 0), 0);
  const checkedInKids = dateFilteredWaivers
    .filter(w => w.status === 'checked-in')
    .reduce((acc, w) => acc + (w.participants?.length || 0), 0);
  const completedKids = dateFilteredWaivers
    .filter(w => w.status === 'completed')
    .reduce((acc, w) => acc + (w.participants?.length || 0), 0);

  const stats = {
    total: totalCount,
    pending: pendingKids,
    checkedIn: checkedInKids,
    completed: completedKids,
  };

  const isToday = isSameDay(waiversDate, new Date()) && !filterFromDate;
  const hasDateRange = filterFromDate && filterToDate && !isSameDay(filterFromDate, filterToDate);

  const getFilterLabel = () => {
    if (filterFromDate && filterToDate) {
      if (isSameDay(filterFromDate, filterToDate)) {
        return format(filterFromDate, 'PPP');
      }
      return `${format(filterFromDate, 'MMM d')} - ${format(filterToDate, 'MMM d, yyyy')}`;
    }
    return isToday ? "Today" : format(waiversDate, "PPP");
  };

  const handleResetToToday = () => {
    setFilterFromDate(null);
    setFilterToDate(null);
    setWaiversDate(new Date());
    setCustomRangeFrom(undefined);
    setCustomRangeTo(undefined);
    setFilter('pending');
  };

  const applyCustomDateRange = (download: boolean = false) => {
    if (!customRangeFrom || !customRangeTo) {
      toast.error('Please select both From and To dates');
      return;
    }
    
    if (isAfter(customRangeFrom, customRangeTo)) {
      toast.error('From date must be before To date');
      return;
    }
    
    setFilterFromDate(startOfDay(customRangeFrom));
    setFilterToDate(customRangeTo);
    updateStatusFilterForDateView(customRangeFrom, customRangeTo);
    
    if (download) {
      const rangeFrom = startOfDay(customRangeFrom);
      const rangeTo = customRangeTo;
      
      const filteredData = waivers.filter(w => {
        const submitDate = new Date(w.submittedAt);
        return (isAfter(submitDate, rangeFrom) || isSameDay(submitDate, rangeFrom)) &&
               (submitDate < rangeTo || isSameDay(submitDate, rangeTo));
      });

      if (filteredData.length === 0) {
        toast.error('No waivers found for selected date range');
        return;
      }

      const exportData: Record<string, string | number>[] = [];
      
      filteredData.forEach(w => {
        const socksLabel = w.socks === 'with_socks' 
          ? 'With Socks' 
          : w.socks === 'without_socks' 
            ? 'Without Socks' 
            : 'N/A';
        const actualSocksCount = w.socksCount || w.participants?.length || 0;
        const cardTypeLabel = w.cardType === 'new_card' ? 'New Card' : w.cardType === 'old_card' ? 'Old Card' : 'N/A';

        w.participants.forEach((p, idx) => {
          exportData.push({
            'Waiver ID': idx === 0 ? w.id : '',
            'Date': idx === 0 ? format(new Date(w.submittedAt), 'yyyy-MM-dd') : '',
            'Time': idx === 0 ? format(new Date(w.submittedAt), 'HH:mm') : '',
            'Contact Name': idx === 0 ? sanitizeForExcel(w.guardianName) : '',
            'Accompanied By': idx === 0 ? ((w.accompaniedByType || 'parent').charAt(0).toUpperCase() + (w.accompaniedByType || 'parent').slice(1)) : '',
            'Mobile': idx === 0 ? w.mobileNumber : '',
            'Duration (min)': idx === 0 ? w.duration : '',
            'Duration Color': idx === 0 ? (w.duration === 30 ? 'Orange' : 'Yellow') : '',
            'Socks': socksLabel,
            'Socks Count': idx === 0 ? actualSocksCount : '',
            'Card Type': idx === 0 ? cardTypeLabel : '',
            'Card Number': idx === 0 ? (w.cardNumber || 'N/A') : '',
            'Status': idx === 0 ? w.status : '',
            'Entry Time': idx === 0 ? (w.entryTime ? format(new Date(w.entryTime), 'HH:mm') : 'N/A') : '',
            'Exit Time': idx === 0 ? (w.exitTime ? format(new Date(w.exitTime), 'HH:mm') : 'N/A') : '',
            'Kid Name': sanitizeForExcel(p.name),
            'Age': p.age,
            'Weight (kg)': p.weight,
            'Gender': p.gender,
            'Dress Color': sanitizeForExcel(p.dressColor),
          });
        });
      });

      const totalWithoutSocks = filteredData
        .filter(w => w.socks === 'without_socks')
        .reduce((acc, w) => acc + (w.socksCount || w.participants?.length || 0), 0);
      const totalSocksGiven = filteredData
        .filter(w => w.socks === 'with_socks')
        .reduce((acc, w) => acc + (w.socksCount || 0), 0);
      const newCardCount = filteredData.filter(w => w.cardType === 'new_card').length;
      const oldCardCount = filteredData.filter(w => w.cardType === 'old_card').length;

      exportData.push({ 'Waiver ID': '', 'Date': '', 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });
      exportData.push({ 'Waiver ID': 'SUMMARY', 'Date': '', 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });
      exportData.push({ 'Waiver ID': 'Total Socks Given', 'Date': totalSocksGiven, 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });
      exportData.push({ 'Waiver ID': 'Without Socks', 'Date': totalWithoutSocks, 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });
      exportData.push({ 'Waiver ID': 'New Cards', 'Date': newCardCount, 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });
      exportData.push({ 'Waiver ID': 'Old Cards', 'Date': oldCardCount, 'Time': '', 'Contact Name': '', 'Accompanied By': '', 'Mobile': '', 'Duration (min)': '', 'Duration Color': '', 'Socks': '', 'Socks Count': '', 'Card Type': '', 'Card Number': '', 'Status': '', 'Entry Time': '', 'Exit Time': '', 'Kid Name': '', 'Age': '', 'Weight (kg)': '', 'Gender': '', 'Dress Color': '' });

      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Waivers');
      
      const colWidths = Object.keys(exportData[0]).map(key => ({ wch: Math.max(key.length, 15) }));
      ws['!cols'] = colWidths;

      const periodLabel = `${format(customRangeFrom, 'yyyy-MM-dd')}_to_${format(customRangeTo, 'yyyy-MM-dd')}`;
      XLSX.writeFile(wb, `Waivers_${periodLabel}.xlsx`);
      toast.success(`Downloaded ${filteredData.length} waivers`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 via-background to-secondary/5 relative">
      {overlayNotification && (
        <NotificationOverlay
          type={overlayNotification.type}
          title={overlayNotification.title}
          message={overlayNotification.message}
          onClose={() => setOverlayNotification(null)}
        />
      )}

      <Dialog open={!!extensionWaiver} onOpenChange={(open) => !open && setExtensionWaiver(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-xl">Extend Session?</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-center text-muted-foreground mb-6">
              <strong>{extensionWaiver?.guardianName}</strong>'s session has ended
            </p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <button
                onClick={() => extensionWaiver && handleExtendSession(extensionWaiver, 30)}
                className="p-6 rounded-xl border-2 border-orange-200 hover:border-orange-500 hover:bg-orange-50 transition-all flex flex-col items-center gap-3"
              >
                <div className="w-16 h-16 rounded-full bg-orange-100 flex items-center justify-center">
                  <Clock className="w-8 h-8 text-orange-600" />
                </div>
                <div className="font-bold text-lg text-orange-700">+30 min</div>
              </button>
              <button
                onClick={() => extensionWaiver && handleExtendSession(extensionWaiver, 60)}
                className="p-6 rounded-xl border-2 border-yellow-200 hover:border-yellow-500 hover:bg-yellow-50 transition-all flex flex-col items-center gap-3"
              >
                <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center">
                  <Clock className="w-8 h-8 text-yellow-600" />
                </div>
                <div className="font-bold text-lg text-yellow-700">+60 min</div>
              </button>
            </div>
            <button
              onClick={() => extensionWaiver && handleCheckOut(extensionWaiver)}
              className="w-full p-4 rounded-xl border-2 border-red-200 hover:border-red-500 hover:bg-red-50 transition-all flex items-center justify-center gap-3"
            >
              <Square className="w-5 h-5 text-red-600" />
              <span className="font-bold text-lg text-red-700">No - End Session</span>
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="fixed top-0 left-0 w-72 h-72 bg-primary/5 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-96 h-96 bg-secondary/5 rounded-full blur-3xl translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <header className="sticky top-0 z-10 bg-card/80 backdrop-blur-md border-b border-border/50 shadow-sm">
        <div className="container py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div>
                <div className="relative inline-block">
                  <h1 className="text-2xl font-black bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent tracking-tight">LETSPLAY</h1>
                </div>
                <p className="text-xs text-muted-foreground">Store Manager Dashboard</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex flex-col items-center p-2 hover:bg-muted/80 rounded-xl transition-all duration-200 min-w-[60px] group">
                    <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <Download className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-[10px] mt-1 text-muted-foreground">Reports</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="flex items-center gap-2">
                    <CalendarDays className="w-4 h-4" />
                    Download Reports
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => downloadReport('day')}>📅 Today's Report</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => downloadReport('yesterday')}>⏪ Yesterday's Report</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => downloadReport('last7')}>📊 Last 7 Days</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => downloadReport('week')}>📆 This Week</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => downloadReport('month')}>🗓️ This Month</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex flex-col items-center p-2 hover:bg-muted/80 rounded-xl transition-all duration-200 min-w-[60px] group">
                    <div className="w-9 h-9 rounded-xl bg-amber-500/10 flex items-center justify-center group-hover:bg-amber-500/20 transition-colors">
                      <Volume2 className="w-4 h-4 text-amber-500" />
                    </div>
                    <span className="text-[10px] mt-1 text-muted-foreground">Demo</span>
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                  <DropdownMenuLabel className="flex items-center gap-2">
                    <Bell className="w-4 h-4" />
                    Test Notifications
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => showDemoNotification('warning')}>⏰ 5-Min Warning Demo</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => showDemoNotification('alert')}>🚨 Session Ended Demo</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel className="flex items-center gap-2">
                    <Volume2 className="w-4 h-4" />
                    Voice Announcements
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => showDemoVoiceAnnouncement('warning')}>🔊 5-Min Warning Voice</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => showDemoVoiceAnnouncement('ended')}>🔊 Session Ended Voice</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => playNotificationSound('success')}>🎉 Success Sound</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <div className="flex flex-col items-center p-2 min-w-[60px]">
                <div className={cn(
                  "w-9 h-9 rounded-xl flex items-center justify-center font-bold text-sm",
                  socksStock <= 10 ? "bg-destructive/10 text-destructive" : 
                  socksStock <= 50 ? "bg-amber-500/10 text-amber-600" : 
                  "bg-emerald-500/10 text-emerald-600"
                )}>
                  {socksStock}
                </div>
                <span className="text-[10px] mt-1 text-muted-foreground">🧦 Socks</span>
              </div>

              <button onClick={() => navigate('/stock')} className="flex flex-col items-center p-2 hover:bg-muted/80 rounded-xl transition-all duration-200 min-w-[60px] group">
                <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center group-hover:bg-purple-500/20 transition-colors">
                  <Package className="w-4 h-4 text-purple-500" />
                </div>
                <span className="text-[10px] mt-1 text-muted-foreground">Stock</span>
              </button>

              <button onClick={() => loadWaivers(true)} className="flex flex-col items-center p-2 hover:bg-muted/80 rounded-xl transition-all duration-200 min-w-[60px] group">
                <div className="w-9 h-9 rounded-xl bg-secondary/10 flex items-center justify-center group-hover:bg-secondary/20 transition-colors">
                  <RefreshCw className="w-4 h-4 text-secondary" />
                </div>
                <span className="text-[10px] mt-1 text-muted-foreground">Refresh</span>
              </button>

              <button onClick={handleLogout} className="flex flex-col items-center p-2 hover:bg-destructive/10 rounded-xl transition-all duration-200 min-w-[60px] group">
                <div className="w-9 h-9 rounded-xl bg-destructive/10 flex items-center justify-center group-hover:bg-destructive/20 transition-colors">
                  <LogOut className="w-4 h-4 text-destructive" />
                </div>
                <span className="text-[10px] mt-1 text-destructive">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="container py-4 space-y-4">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="grid w-full grid-cols-7 lg:w-auto lg:inline-flex h-8">
            <TabsTrigger value="waivers" className="flex items-center gap-1.5 text-xs h-7">
              <CheckCircle className="w-3 h-3" />
              <span className="hidden sm:inline">Waivers</span>
            </TabsTrigger>
            <TabsTrigger value="sales" className="flex items-center gap-1.5 text-xs h-7">
              <BarChart3 className="w-3 h-3" />
              <span className="hidden sm:inline">Sales</span>
            </TabsTrigger>
            <TabsTrigger value="attendance" className="flex items-center gap-1.5 text-xs h-7">
              <ClipboardCheck className="w-3 h-3" />
              <span className="hidden sm:inline">Attendance</span>
            </TabsTrigger>
            <TabsTrigger value="schedule" className="flex items-center gap-1.5 text-xs h-7">
              <CalendarIcon className="w-3 h-3" />
              <span className="hidden sm:inline">Schedules</span>
            </TabsTrigger>
            <TabsTrigger value="employees" className="flex items-center gap-1.5 text-xs h-7">
              <Users className="w-3 h-3" />
              <span className="hidden sm:inline">Employees</span>
            </TabsTrigger>
            <TabsTrigger value="bookings" className="flex items-center gap-1.5 text-xs h-7">
              <CalendarDays className="w-3 h-3" />
              <span className="hidden sm:inline">Bookings</span>
            </TabsTrigger>
            <TabsTrigger value="recharge" className="flex items-center gap-1.5 text-xs h-7">
              <Gift className="w-3 h-3" />
              <span className="hidden sm:inline">999 Recharge</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="waivers" className="space-y-4">
            <div className="flex flex-col gap-4 bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold">Waivers</h2>
                  {isToday && (
                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-600 text-xs font-medium">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live
                    </span>
                  )}
                  {hasDateRange && (
                    <span className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                      Date Range
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(hasDateRange || !isToday) && (
                    <Button variant="ghost" size="sm" onClick={handleResetToToday} className="text-muted-foreground text-xs">
                      Show Today
                    </Button>
                  )}
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className={cn("w-auto min-w-[150px] justify-start text-left font-normal", !waiversDate && "text-muted-foreground")}>
                        <CalendarDays className="mr-2 h-4 w-4" />
                        {getFilterLabel()}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-50" align="end">
                      <Calendar
                        mode="single"
                        selected={waiversDate}
                        onSelect={(date) => {
                          if (date) {
                            setWaiversDate(date);
                            setFilterFromDate(null);
                            setFilterToDate(null);
                            setCustomRangeFrom(undefined);
                            setCustomRangeTo(undefined);
                            updateStatusFilterForDateView(date, date);
                          }
                        }}
                        disabled={(date) => date > new Date()}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border/50">
                <span className="text-sm font-medium text-muted-foreground">Custom Range:</span>
                <div className="flex items-center gap-2">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("w-[130px] justify-start text-left font-normal", !customRangeFrom && "text-muted-foreground")}>
                        <CalendarDays className="mr-2 h-3.5 w-3.5" />
                        {customRangeFrom ? format(customRangeFrom, 'MMM d, yyyy') : 'From Date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-50" align="start">
                      <Calendar mode="single" selected={customRangeFrom} onSelect={setCustomRangeFrom} disabled={(date) => date > new Date()} initialFocus className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                  <span className="text-muted-foreground">to</span>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" size="sm" className={cn("w-[130px] justify-start text-left font-normal", !customRangeTo && "text-muted-foreground")}>
                        <CalendarDays className="mr-2 h-3.5 w-3.5" />
                        {customRangeTo ? format(customRangeTo, 'MMM d, yyyy') : 'To Date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 z-50" align="start">
                      <Calendar mode="single" selected={customRangeTo} onSelect={setCustomRangeTo} disabled={(date) => date > new Date() || (customRangeFrom && date < customRangeFrom)} initialFocus className={cn("p-3 pointer-events-auto")} />
                    </PopoverContent>
                  </Popover>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => applyCustomDateRange(false)} disabled={!customRangeFrom || !customRangeTo}>
                    <Search className="w-3.5 h-3.5 mr-1" />
                    View
                  </Button>
                  <Button variant="default" size="sm" onClick={() => applyCustomDateRange(true)} disabled={!customRangeFrom || !customRangeTo}>
                    <Download className="w-3.5 h-3.5 mr-1" />
                    Download
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center hover:shadow-lg transition-shadow">
                <div className="text-2xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">{stats.total}</div>
                <div className="text-xs text-muted-foreground mt-1">Total</div>
              </div>
              <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center hover:shadow-lg transition-shadow">
                <div className="text-2xl font-bold text-orange-500">{stats.pending}</div>
                <div className="text-xs text-muted-foreground mt-1">Pending</div>
              </div>
              <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center hover:shadow-lg transition-shadow">
                <div className="text-2xl font-bold text-emerald-500">{stats.checkedIn}</div>
                <div className="text-xs text-muted-foreground mt-1">Playing</div>
              </div>
              <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 p-4 text-center hover:shadow-lg transition-shadow">
                <div className="text-2xl font-bold text-muted-foreground">{stats.completed}</div>
                <div className="text-xs text-muted-foreground mt-1">Done</div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
                <Input placeholder="Search by name, ID, or phone..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-12 h-12 rounded-xl bg-card/80 backdrop-blur-sm border-border/50" />
              </div>
              
              <div className="flex gap-2 flex-wrap">
                {(['pending', 'checked-in', 'completed', 'all'] as const).map((f) => (
                  <button key={f} onClick={() => setFilter(f)} className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${filter === f ? 'bg-gradient-to-r from-primary to-primary/80 text-primary-foreground shadow-lg shadow-primary/25' : 'bg-card/80 text-muted-foreground hover:bg-muted'}`}>
                    {f === 'checked-in' ? 'Playing' : f === 'completed' ? 'Completed' : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
                <Button onClick={handleBulkPdfDownload} disabled={bulkDownloading} size="sm" variant="outline" className="ml-auto">
                  <FileDown className="w-3.5 h-3.5 mr-1" />
                  {bulkDownloading ? 'Downloading...' : 'All Waivers PDF'}
                </Button>
              </div>
            </div>

            <div className="bg-card/80 backdrop-blur-sm rounded-2xl border border-border/50 overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 border-b border-border">
                    <tr>
                      <th className="text-left p-3 font-semibold">Duration</th>
                      <th className="text-left p-3 font-semibold">Accompanied By</th>
                      <th className="text-left p-3 font-semibold">Mobile</th>
                      <th className="text-left p-3 font-semibold">Kids</th>
                      <th className="text-left p-3 font-semibold">Dress Color</th>
                      <th className="text-left p-3 font-semibold">Age</th>
                      <th className="text-left p-3 font-semibold">Time</th>
                      <th className="text-left p-3 font-semibold">Entry Time</th>
                      <th className="text-left p-3 font-semibold">Exit Time</th>
                      <th className="text-left p-3 font-semibold">Status</th>
                      <th className="text-left p-3 font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredWaivers.length === 0 ? (
                      <tr>
                        <td colSpan={11} className="p-8 text-center text-muted-foreground">
                          <Users className="w-12 h-12 mx-auto mb-4" />
                          No waivers found
                        </td>
                      </tr>
                    ) : (
                      filteredWaivers.map((waiver) => (
                        <WaiverRow
                          key={waiver.id}
                          waiver={waiver}
                          onCheckIn={(socks: SocksOption, socksCount: number, sockSizes: SockSizes | null, cardType: CardType, cardNumber?: string) => handleCheckIn(waiver, socks, socksCount, sockSizes, cardType, cardNumber)}
                          onCheckOut={() => handleCheckOut(waiver)}
                          onDurationChange={(newDuration) => handleDurationChange(waiver.id, newDuration)}
                          onEditClick={() => { editingWaiverRef.current = waiver; setEditingWaiver(waiver); }}
                          onMoveBackToPlaying={() => handleMoveBackToPlaying(waiver)}
                        />
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="attendance">
            <TrampolineAttendanceManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="schedule">
            <TrampolineScheduleManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="employees">
            <TrampolineEmployeeManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="recharge">
            <RechargeManagement isSuperAdmin={isSuperAdmin} />
          </TabsContent>

          <TabsContent value="sales" className="space-y-6">
            <SalesUpload storeType="trampoline" isSuperAdmin={isSuperAdmin} />
            <SalesAnalytics storeType="trampoline" />
          </TabsContent>

          <TabsContent value="bookings">
            <StaffBookingDashboard branch="vr_mall" activity="trampoline" />
          </TabsContent>
        </Tabs>
      </main>

      {editingWaiver && (
        <EditParticipantsDialog
          open={!!editingWaiver}
          onOpenChange={(open) => { if (!open) { editingWaiverRef.current = null; setEditingWaiver(null); } }}
          participants={editingWaiver.participants || []}
          guardianName={editingWaiver.guardianName}
          onSave={async (updatedParticipants) => {
            const { error } = await updateWaiverParticipants(editingWaiver.id, updatedParticipants);
            if (error) {
              throw new Error('Failed to update participants');
            }
            playNotificationSound('success');
            toast.success(`Updated participants for ${editingWaiver.guardianName}`);
            editingWaiverRef.current = null;
            setEditingWaiver(null);
            loadWaivers();
          }}
        />
      )}
    </div>
  );
};

const WaiverRow: React.FC<{
  waiver: WaiverForm; 
  onCheckIn: (socks: SocksOption, socksCount: number, sockSizes: SockSizes | null, cardType: CardType, cardNumber?: string) => void;
  onCheckOut: () => void;
  onDurationChange: (newDuration: Duration) => void;
  onEditClick: () => void;
  onMoveBackToPlaying: () => void;
}> = ({
  waiver,
  onCheckIn,
  onCheckOut,
  onDurationChange,
  onEditClick,
  onMoveBackToPlaying,
}) => {
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [isOvertime, setIsOvertime] = useState(false);
  const [showDurationDialog, setShowDurationDialog] = useState(false);
  const [showSocksDialog, setShowSocksDialog] = useState(false);
  const [showWithoutSocksCountDialog, setShowWithoutSocksCountDialog] = useState(false);
  const [showCardTypeDialog, setShowCardTypeDialog] = useState(false);
  const participantCount = waiver.participants?.length || 1;
  const [withSocksCount, setWithSocksCount] = useState<number>(participantCount);
  const [withoutSocksCount, setWithoutSocksCount] = useState<number>(participantCount);
  const [pendingSocks, setPendingSocks] = useState<SocksOption>('with_socks');
  const [pendingSocksCount, setPendingSocksCount] = useState<number>(participantCount);
  const [showWithSocksCountDialog, setShowWithSocksCountDialog] = useState(false);
  const [selectedCardType, setSelectedCardType] = useState<CardType | null>(null);
  const [rechargeInfo, setRechargeInfo] = useState<RechargeOffer | null>(null);

  useEffect(() => {
    const cardNum = waiver.cardNumber;
    if (cardNum) {
      getActiveRechargeByCard(cardNum).then(({ data }) => {
        setRechargeInfo(data);
      });
    }
  }, [waiver.cardNumber]);

  useEffect(() => {
    setWithoutSocksCount(waiver.participants?.length || 1);
    setWithSocksCount(waiver.participants?.length || 1);
  }, [waiver.participants?.length]);

  useEffect(() => {
    if (waiver.status !== 'checked-in' || !waiver.entryTime) return;

    const updateTimer = () => {
      const now = new Date();
      const entryTime = new Date(waiver.entryTime!);
      const endTime = addMinutes(entryTime, waiver.duration);
      const remaining = differenceInMinutes(endTime, now);
      setTimeRemaining(remaining);
      setIsOvertime(remaining < 0);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 10000);
    return () => clearInterval(interval);
  }, [waiver.status, waiver.entryTime, waiver.duration]);

  const getStatusStyle = () => {
    if (waiver.status === 'completed') return 'bg-muted text-muted-foreground';
    if (waiver.status === 'pending') return 'bg-secondary/10 text-secondary';
    if (isOvertime) return 'bg-destructive/10 text-destructive';
    if (timeRemaining !== null && timeRemaining <= 5) return 'bg-warning/10 text-warning';
    return 'bg-success/10 text-success';
  };

  const getStatusText = () => {
    if (waiver.status === 'completed') return 'Completed';
    if (waiver.status === 'pending') return 'Pending';
    if (isOvertime) return `Overtime (${Math.abs(timeRemaining!)}m)`;
    if (timeRemaining !== null && timeRemaining <= 5) return `${timeRemaining}m left!`;
    return `${timeRemaining}m left`;
  };

  const getKidsInfo = () => {
    const participants = waiver.participants ?? [];
    const names = participants.map(p => p?.name).filter(Boolean).join(', ');
    if (names) return names;
    if (waiver.bookingType === 'group' && waiver.groupSize) return `Group of ${waiver.groupSize}`;
    return '-';
  };

  const getKidsCount = () => {
    const participants = waiver.participants ?? [];
    if (participants.length) return participants.length;
    return waiver.groupSize || 0;
  };

  const getDressColors = () => {
    const participants = waiver.participants ?? [];
    const colors = participants.map(p => p?.dressColor).filter(Boolean).join(', ');
    return colors || '-';
  };

  const getAges = () => {
    const participants = waiver.participants ?? [];
    const ages = participants.map(p => p?.age).filter((a) => a !== undefined && a !== null && String(a).trim() !== '').join(', ');
    return ages || '-';
  };

  const durationColor = waiver.duration === 30 ? '#F97316' : '#EAB308';
  const durationLabel = waiver.duration === 30 ? 'O' : 'Y';

  const handleDurationSelect = (newDuration: Duration) => {
    if (newDuration !== waiver.duration) {
      onDurationChange(newDuration);
    }
    setShowDurationDialog(false);
  };

  return (
    <>
      <tr className={`border-b border-border hover:bg-muted/30 transition-colors ${isOvertime ? 'bg-destructive/5' : ''}`}>
        <td className="p-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => waiver.status === 'pending' && setShowDurationDialog(true)}
              className={`w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs shadow-sm transition-transform ${waiver.status === 'pending' ? 'hover:scale-110 cursor-pointer' : ''}`}
              style={{ backgroundColor: durationColor }}
              title={waiver.status === 'pending' ? 'Click to change duration' : (waiver.duration === 30 ? 'Orange - 30 min' : 'Yellow - 60 min')}
              disabled={waiver.status !== 'pending'}
            >
              {durationLabel}
            </button>
            <div className="flex flex-col">
              <span className="text-sm font-medium">{waiver.duration}m</span>
              {waiver.status === 'pending' && (
                <button onClick={() => setShowDurationDialog(true)} className="text-[10px] text-primary hover:underline flex items-center gap-0.5">
                  <Edit2 className="w-2.5 h-2.5" />
                  Change
                </button>
              )}
            </div>
          </div>
        </td>
        <td className="p-3">
          <div className="font-semibold">{waiver.guardianName}</div>
          <div className="text-xs text-muted-foreground capitalize">{waiver.accompaniedByType || 'Parent'}</div>
          {rechargeInfo && (
            <div className={`mt-1 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${rechargeInfo.used_visits >= rechargeInfo.total_visits ? 'bg-destructive/10 text-destructive' : 'bg-amber-100 text-amber-700'}`}>
              🎫 999 Recharge: {rechargeInfo.total_visits - rechargeInfo.used_visits}/{rechargeInfo.total_visits} left
            </div>
          )}
        </td>
        <td className="p-3 text-muted-foreground">{waiver.mobileNumber}</td>
        <td className="p-3">
          <div className="flex flex-col">
            <span className="font-medium">{getKidsCount() > 3 ? '3+' : getKidsCount()} kids</span>
            <span className="text-xs text-muted-foreground whitespace-normal break-words" title={(waiver.participants ?? []).map(p => p?.name).filter(Boolean).join(', ')}>
              {getKidsInfo()}
            </span>
          </div>
        </td>
        <td className="p-3">
          <div className="text-sm font-medium whitespace-normal break-words" title={getDressColors()}>{getDressColors()}</div>
        </td>
        <td className="p-3">
          <div className="text-sm whitespace-normal break-words" title={getAges()}>{getAges()}</div>
        </td>
        <td className="p-3 text-muted-foreground">{format(new Date(waiver.submittedAt), 'h:mm a')}</td>
        <td className="p-3">{waiver.entryTime ? format(new Date(waiver.entryTime), 'h:mm a') : '-'}</td>
        <td className="p-3">{waiver.exitTime ? format(new Date(waiver.exitTime), 'h:mm a') : '-'}</td>
        <td className="p-3">
          <span className={`px-2 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 ${getStatusStyle()}`}>
            {isOvertime && <AlertTriangle className="w-3 h-3" />}
            {timeRemaining !== null && timeRemaining <= 5 && timeRemaining > 0 && <Bell className="w-3 h-3" />}
            {getStatusText()}
          </span>
        </td>
        <td className="p-3">
          <div className="flex items-center gap-2">
            {waiver.status === 'pending' && (
              <>
                <Button onClick={() => setShowSocksDialog(true)} size="sm" className="btn-primary">
                  <Play className="w-3 h-3 mr-1" />
                  Check In
                </Button>
                <Button onClick={() => onEditClick()} size="sm" variant="outline" title="Edit Participants">
                  <Edit2 className="w-3 h-3" />
                </Button>
              </>
            )}
            {waiver.status === 'checked-in' && (
              <>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${waiver.socks === 'with_socks' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                  {waiver.socks === 'with_socks' ? `🧦 ${waiver.socksCount || 0}` : `👣 ${waiver.socksCount || 0}`}
                </span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${waiver.cardType === 'new_card' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>
                  {waiver.cardType === 'new_card' ? '🆕 New' : '🔄 Old'}
                </span>
                <Button onClick={() => onEditClick()} size="sm" variant="outline" title="Edit Participants">
                  <Edit2 className="w-3 h-3" />
                </Button>
                <Button onClick={onCheckOut} size="sm" variant={isOvertime ? "destructive" : "outline"}>
                  <Square className="w-3 h-3 mr-1" />
                  Check Out
                </Button>
              </>
            )}
            {waiver.status === 'completed' && (
              <div className="flex items-center gap-1">
                <Button onClick={() => onMoveBackToPlaying()} size="sm" variant="outline" title="Move back to Playing" className="text-xs">
                  <Play className="w-3 h-3 mr-1" />
                  Back to Playing
                </Button>
              </div>
            )}
            <Button
              onClick={async () => {
                const { data, error } = await getWaiverByCode(waiver.id);
                if (error) { toast.error('Failed to load waiver signature for PDF'); return; }
                await downloadWaiverPdf(data ?? waiver);
              }}
              size="sm" variant="ghost" className="text-muted-foreground hover:text-foreground" title="Download Waiver PDF"
            >
              <FileDown className="w-4 h-4" />
            </Button>
          </div>
        </td>
      </tr>

      <Dialog open={showDurationDialog} onOpenChange={setShowDurationDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Change Duration</DialogTitle></DialogHeader>
          <div className="py-4">
            <p className="text-sm text-muted-foreground mb-4">Select the correct duration for <strong>{waiver.guardianName}</strong>:</p>
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => handleDurationSelect(30)} className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${waiver.duration === 30 ? 'border-orange-500 bg-orange-50' : 'border-border hover:border-orange-300'}`}>
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md" style={{ backgroundColor: '#F97316' }}>O</div>
                <div className="text-center"><div className="font-bold text-lg">30 min</div><div className="text-xs text-muted-foreground">Orange</div></div>
              </button>
              <button onClick={() => handleDurationSelect(60)} className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${waiver.duration === 60 ? 'border-yellow-500 bg-yellow-50' : 'border-border hover:border-yellow-300'}`}>
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-md" style={{ backgroundColor: '#EAB308' }}>Y</div>
                <div className="text-center"><div className="font-bold text-lg">60 min</div><div className="text-xs text-muted-foreground">Yellow</div></div>
              </button>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShowDurationDialog(false)}>Cancel</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showSocksDialog} onOpenChange={setShowSocksDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-center text-xl">Socks?</DialogTitle></DialogHeader>
          <div className="py-4">
            <div className="grid grid-cols-2 gap-4">
              <button onClick={() => { setShowSocksDialog(false); setWithSocksCount(participantCount); setShowWithSocksCountDialog(true); }} className="p-6 rounded-xl border-2 border-emerald-200 hover:border-emerald-500 hover:bg-emerald-50 transition-all flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center text-4xl">🧦</div>
                <div className="font-bold text-lg text-emerald-700">Yes</div>
              </button>
              <button onClick={() => { setShowSocksDialog(false); setWithoutSocksCount(participantCount); setShowWithoutSocksCountDialog(true); }} className="p-6 rounded-xl border-2 border-amber-200 hover:border-amber-500 hover:bg-amber-50 transition-all flex flex-col items-center gap-3">
                <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center text-4xl">👣</div>
                <div className="font-bold text-lg text-amber-700">No</div>
              </button>
            </div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setShowSocksDialog(false)} className="w-full">Cancel</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showWithSocksCountDialog} onOpenChange={setShowWithSocksCountDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-center text-xl">How many socks?</DialogTitle></DialogHeader>
          <div className="py-4">
            <p className="text-sm text-center mb-1 font-medium text-foreground">{participantCount} participant{participantCount > 1 ? 's' : ''} getting socks</p>
            <p className="text-xs text-muted-foreground text-center mb-4">Adjust if needed</p>
            <div className="flex items-center justify-center gap-4">
              <button onClick={() => setWithSocksCount(Math.max(1, withSocksCount - 1))} className="w-12 h-12 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-2xl font-bold transition-colors">−</button>
              <div className="w-20 h-20 rounded-2xl bg-emerald-100 flex items-center justify-center"><span className="text-4xl font-bold text-emerald-700">{withSocksCount}</span></div>
              <button onClick={() => setWithSocksCount(withSocksCount + 1)} className="w-12 h-12 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-2xl font-bold transition-colors">+</button>
            </div>
            <div className="flex gap-2 justify-center mt-4">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setWithSocksCount(n)} className={`w-10 h-10 rounded-lg flex items-center justify-center font-medium transition-colors ${withSocksCount === n ? 'bg-emerald-500 text-white' : 'bg-muted hover:bg-muted/80'}`}>{n}</button>
              ))}
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowWithSocksCountDialog(false)} className="flex-1">Cancel</Button>
            <Button onClick={() => { setPendingSocks('with_socks'); setPendingSocksCount(withSocksCount); setShowWithSocksCountDialog(false); setShowCardTypeDialog(true); }} className="flex-1 bg-emerald-600 hover:bg-emerald-700">Confirm ({withSocksCount} 🧦)</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showWithoutSocksCountDialog} onOpenChange={setShowWithoutSocksCountDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-center text-xl">How many without socks?</DialogTitle></DialogHeader>
          <div className="py-4">
            <p className="text-sm text-center mb-1 font-medium text-foreground">{participantCount} participant{participantCount > 1 ? 's' : ''} going without socks</p>
            <p className="text-xs text-muted-foreground text-center mb-4">Adjust if needed</p>
            <div className="flex items-center justify-center gap-4">
              <button onClick={() => setWithoutSocksCount(Math.max(1, withoutSocksCount - 1))} className="w-12 h-12 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-2xl font-bold transition-colors">−</button>
              <div className="w-20 h-20 rounded-2xl bg-amber-100 flex items-center justify-center"><span className="text-4xl font-bold text-amber-700">{withoutSocksCount}</span></div>
              <button onClick={() => setWithoutSocksCount(withoutSocksCount + 1)} className="w-12 h-12 rounded-full bg-muted hover:bg-muted/80 flex items-center justify-center text-2xl font-bold transition-colors">+</button>
            </div>
            <div className="flex gap-2 justify-center mt-4">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setWithoutSocksCount(n)} className={`w-10 h-10 rounded-lg flex items-center justify-center font-medium transition-colors ${withoutSocksCount === n ? 'bg-amber-500 text-white' : 'bg-muted hover:bg-muted/80'}`}>{n}</button>
              ))}
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => setShowWithoutSocksCountDialog(false)} className="flex-1">Cancel</Button>
            <Button onClick={() => { setPendingSocks('without_socks'); setPendingSocksCount(withoutSocksCount); setShowWithoutSocksCountDialog(false); setShowCardTypeDialog(true); }} className="flex-1 bg-amber-600 hover:bg-amber-700">Confirm ({withoutSocksCount} 👣)</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showCardTypeDialog} onOpenChange={(open) => { setShowCardTypeDialog(open); if (!open) { setSelectedCardType(null); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-center text-xl">Customer Type</DialogTitle></DialogHeader>
          <div className="py-4 space-y-4">
            {rechargeInfo && (
              <div className={`p-3 rounded-xl border-2 ${rechargeInfo.used_visits >= rechargeInfo.total_visits ? 'border-destructive/50 bg-destructive/5' : 'border-amber-400 bg-amber-50'}`}>
                <div className="flex items-center gap-2 mb-1">
                  <Gift className="w-4 h-4 text-amber-600" />
                  <span className="font-bold text-sm">999 Recharge Offer</span>
                </div>
                {rechargeInfo.used_visits >= rechargeInfo.total_visits ? (
                  <p className="text-xs text-destructive font-bold">⛔ Offer fully used – No remaining sessions</p>
                ) : (
                  <p className="text-xs text-amber-700 font-semibold">🎫 Visit {rechargeInfo.used_visits + 1} of {rechargeInfo.total_visits} — {rechargeInfo.total_visits - rechargeInfo.used_visits} remaining</p>
                )}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium">New or Old Customer? <span className="text-destructive">*</span></label>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setSelectedCardType('new_card')} className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${selectedCardType === 'new_card' ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20' : 'border-blue-200 hover:border-blue-400 hover:bg-blue-50/50'}`}>
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-2xl">🆕</div>
                  <div className={`font-bold ${selectedCardType === 'new_card' ? 'text-blue-700' : 'text-blue-600'}`}>New Customer</div>
                </button>
                <button onClick={() => setSelectedCardType('old_card')} className={`p-4 rounded-xl border-2 transition-all flex flex-col items-center gap-2 ${selectedCardType === 'old_card' ? 'border-gray-500 bg-gray-50 ring-2 ring-gray-500/20' : 'border-gray-200 hover:border-gray-400 hover:bg-gray-50/50'}`}>
                  <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center text-2xl">🔄</div>
                  <div className={`font-bold ${selectedCardType === 'old_card' ? 'text-gray-700' : 'text-gray-600'}`}>Old Customer</div>
                </button>
              </div>
            </div>
          </div>
          <DialogFooter className="flex gap-2">
            <Button variant="outline" onClick={() => { setShowCardTypeDialog(false); setSelectedCardType(null); }} className="flex-1">Cancel</Button>
            <Button onClick={() => { if (!selectedCardType) { toast.error('Please select customer type'); return; } onCheckIn(pendingSocks, pendingSocksCount, null, selectedCardType); setShowCardTypeDialog(false); setSelectedCardType(null); }} disabled={!selectedCardType} className="flex-1">
              <Play className="w-4 h-4 mr-1" />
              Check In
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default AdminDashboard;