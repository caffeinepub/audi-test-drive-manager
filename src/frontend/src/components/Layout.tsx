import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Bell,
  CalendarDays,
  Car,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useAppContext } from "../App";
import { useBookings, useUserProfile } from "../hooks/useData";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { BookingStatus, type Page, UserRole } from "../types";

const AudiRings = () => (
  <svg
    width="40"
    height="20"
    viewBox="0 0 160 60"
    fill="none"
    role="img"
    aria-label="Audi four rings logo"
  >
    <title>Audi four rings logo</title>
    <circle cx="20" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle cx="53" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle cx="86" cy="30" r="18" stroke="white" strokeWidth="4" fill="none" />
    <circle
      cx="119"
      cy="30"
      r="18"
      stroke="white"
      strokeWidth="4"
      fill="none"
    />
  </svg>
);

function getUpcomingAlertCount(
  bookings: { bookingDate: string; timeSlot: string; status: string }[],
) {
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  return bookings.filter((b) => {
    if (b.status !== BookingStatus.booked) return false;
    if (b.bookingDate !== today) return false;
    const [start] = b.timeSlot.split("-");
    const [h, m] = start.trim().split(":").map(Number);
    const slotTime = new Date(now);
    slotTime.setHours(h, m, 0, 0);
    const diff = (slotTime.getTime() - now.getTime()) / 60000;
    return diff >= 0 && diff <= 30;
  }).length;
}

interface NavItem {
  id: Page;
  label: string;
  icon: React.ReactNode;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
  { id: "bookings", label: "Bookings", icon: <CalendarDays size={18} /> },
  {
    id: "vehicles",
    label: "Vehicles",
    icon: <Car size={18} />,
    adminOnly: true,
  },
  {
    id: "dealers",
    label: "Dealers",
    icon: <MapPin size={18} />,
    adminOnly: true,
  },
  { id: "users", label: "Users", icon: <Users size={18} />, adminOnly: true },
];

interface LayoutProps {
  children: React.ReactNode;
}

export default function Layout({ children }: LayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { currentPage, setCurrentPage, role } = useAppContext();
  const { clear } = useInternetIdentity();
  const { data: profile } = useUserProfile();
  const today = new Date().toISOString().split("T")[0];
  const { data: bookings = [] } = useBookings(today);
  const alertCount = getUpcomingAlertCount(bookings);

  const isAdmin =
    role === UserRole.admin || role === ("superadmin" as UserRole);
  const visibleNav = navItems.filter((n) => !n.adminOnly || isAdmin);

  const pageTitle: Record<Page, string> = {
    dashboard: "Dashboard",
    bookings: "Booking Grid",
    vehicles: "Vehicle Lineup",
    dealers: "Dealer Locations",
    users: "User Management",
    profile: "My Profile",
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center gap-3 px-5 py-6 border-b border-sidebar-border">
        <AudiRings />
        <div>
          <div className="text-white font-bold tracking-[0.3em] text-sm">
            AUDI
          </div>
          <div className="text-muted-foreground text-xs tracking-widest">
            TEST DRIVE
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Main navigation">
        {visibleNav.map((item) => (
          <button
            type="button"
            key={item.id}
            data-ocid={`nav.${item.id}.link`}
            onClick={() => {
              setCurrentPage(item.id);
              setSidebarOpen(false);
            }}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-150",
              currentPage === item.id
                ? "bg-audi-red text-white"
                : "text-muted-foreground hover:text-white hover:bg-white/5",
            )}
          >
            {item.icon}
            <span className="flex-1 text-left">{item.label}</span>
            {currentPage === item.id && <ChevronRight size={14} />}
          </button>
        ))}
      </nav>

      {/* User area */}
      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-full bg-audi-red flex items-center justify-center text-white text-xs font-bold">
            {profile?.name?.[0]?.toUpperCase() ?? "U"}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-white text-sm font-medium truncate">
              {profile?.name ?? "User"}
            </div>
            <div className="text-muted-foreground text-xs capitalize">
              {role}
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="sm"
          data-ocid="nav.logout.button"
          onClick={() => clear()}
          className="w-full text-muted-foreground hover:text-white hover:bg-white/5 justify-start gap-2"
        >
          <LogOut size={14} />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 bg-sidebar border-r border-sidebar-border flex-shrink-0">
        <SidebarContent />
      </aside>

      {/* Mobile sidebar overlay */}
      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ type: "tween", duration: 0.25 }}
              className="fixed left-0 top-0 bottom-0 w-60 bg-sidebar border-r border-sidebar-border z-50 lg:hidden"
            >
              <button
                type="button"
                className="absolute top-4 right-4 text-muted-foreground hover:text-white"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <div className="flex flex-col flex-1 overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-4 lg:px-6 py-4 border-b border-border bg-audi-panel flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="lg:hidden text-muted-foreground hover:text-white"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              data-ocid="nav.menu.button"
            >
              <Menu size={22} />
            </button>
            <h1 className="text-white font-semibold text-lg">
              {pageTitle[currentPage]}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="relative text-muted-foreground hover:text-white transition-colors"
              aria-label="Notifications"
              data-ocid="nav.notifications.button"
            >
              <Bell size={20} />
              {alertCount > 0 && (
                <Badge className="absolute -top-2 -right-2 h-4 w-4 p-0 flex items-center justify-center bg-audi-red text-white text-[10px] animate-pulse-red">
                  {alertCount}
                </Badge>
              )}
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-4 lg:p-6">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        </main>

        {/* Footer */}
        <footer className="px-6 py-3 border-t border-border text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()}. Built with love using{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-audi-red hover:underline"
          >
            caffeine.ai
          </a>
        </footer>
      </div>
    </div>
  );
}
