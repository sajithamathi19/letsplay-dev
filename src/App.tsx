import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import CustomerWaiverForm from "./pages/CustomerWaiverForm";
import WaiverConfirmation from "./pages/WaiverConfirmation";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import SuperAdminLogin from "./pages/SuperAdminLogin";
import SuperAdminDashboard from "./pages/SuperAdminDashboard";
import QRCodePage from "./pages/QRCodePage";
import StockManagementPage from "./pages/StockManagementPage";
import VRAdminLogin from "./pages/VRAdminLogin";
import VRAdminDashboard from "./pages/VRAdminDashboard";
import SummerClassEnquiry from "./pages/SummerClassEnquiry";
import SummerClassQR from "./pages/SummerClassQR";
import ResetPassword from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import Booking from './pages/Booking';
import BookingConfirmation from './pages/BookingConfirmation';
import BookingCancel from './pages/BookingCancel';
import BirthdayBooking from './pages/BirthdayBooking';

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/waiver" element={<CustomerWaiverForm />} />
            <Route path="/confirmation" element={<WaiverConfirmation />} />
            <Route path="/admin" element={<AdminLogin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/superadmin" element={<SuperAdminLogin />} />
            <Route path="/superadmin/dashboard" element={<SuperAdminDashboard />} />
            <Route path="/qr" element={<QRCodePage />} />
            <Route path="/stock" element={<StockManagementPage />} />
            <Route path="/vr-admin" element={<VRAdminLogin />} />
            <Route path="/vr-admin/dashboard" element={<VRAdminDashboard />} />
            <Route path="/summer-class" element={<SummerClassEnquiry />} />
            <Route path="/summer-qr" element={<SummerClassQR />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/booking" element={<Booking />} />
            <Route path="/booking/confirmation" element={<BookingConfirmation />} />
            <Route path="/booking/cancel" element={<BookingCancel />} />
            <Route path="/birthday" element={<BirthdayBooking />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
