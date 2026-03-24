import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CalendarDays,
  Car,
  CheckCircle,
  Clock,
  Plus,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import BookingModal from "../components/BookingModal";
import { useBookings, useDealers, useVehicles } from "../hooks/useData";
import { BookingStatus } from "../types";

const TIME_SLOTS = [
  "09:00-11:00",
  "11:00-13:00",
  "13:00-15:00",
  "15:00-17:00",
  "17:00-19:00",
];

function getCurrentSlot(): string {
  const now = new Date();
  const hhmm = now.getHours() * 60 + now.getMinutes();
  for (const slot of TIME_SLOTS) {
    const [start, end] = slot.split("-");
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    if (hhmm >= sh * 60 + sm && hhmm < eh * 60 + em) return slot;
  }
  return "";
}

function isWithin30Min(bookingDate: string, timeSlot: string): boolean {
  const today = new Date().toISOString().split("T")[0];
  if (bookingDate !== today) return false;
  const now = new Date();
  const [start] = timeSlot.split("-");
  const [h, m] = start.trim().split(":").map(Number);
  const slotTime = new Date(now);
  slotTime.setHours(h, m, 0, 0);
  const diff = (slotTime.getTime() - now.getTime()) / 60000;
  return diff >= 0 && diff <= 30;
}

function StatusBadge({ status }: { status: BookingStatus }) {
  const map: Record<BookingStatus, { label: string; className: string }> = {
    [BookingStatus.booked]: {
      label: "Booked",
      className: "bg-audi-red/20 text-red-300 border-audi-red/40",
    },
    [BookingStatus.completed]: {
      label: "Completed",
      className: "bg-status-completed/30 text-gray-300 border-gray-600",
    },
    [BookingStatus.cancelled]: {
      label: "Cancelled",
      className: "bg-status-cancelled/30 text-gray-500 border-gray-700",
    },
  };
  const s = map[status] ?? map[BookingStatus.booked];
  return (
    <Badge variant="outline" className={cn("text-xs font-medium", s.className)}>
      {s.label}
    </Badge>
  );
}

export default function Dashboard() {
  const [modalOpen, setModalOpen] = useState(false);
  const today = new Date().toISOString().split("T")[0];
  const { data: bookings = [], isLoading } = useBookings(today);
  const { data: dealers = [] } = useDealers();
  const { data: vehicles = [] } = useVehicles();

  const totalBookings = bookings.length;
  const totalPossibleSlots =
    vehicles.filter((v) => v.isActive).length * TIME_SLOTS.length;
  const bookedSlots = bookings.filter(
    (b) => b.status === BookingStatus.booked,
  ).length;
  const availableSlots = Math.max(0, totalPossibleSlots - bookedSlots);
  const currentSlot = getCurrentSlot();
  const activeNow = bookings.filter(
    (b) => b.timeSlot === currentSlot && b.status === BookingStatus.booked,
  ).length;
  const completedCount = bookings.filter(
    (b) => b.status === BookingStatus.completed,
  ).length;
  const completionRate =
    totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0;

  const upcomingAlerts = bookings.filter(
    (b) =>
      b.status === BookingStatus.booked &&
      isWithin30Min(b.bookingDate, b.timeSlot),
  );

  const dateLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const stats = [
    {
      label: "Total Bookings Today",
      value: totalBookings,
      icon: <CalendarDays size={20} />,
      color: "text-audi-red",
    },
    {
      label: "Available Slots",
      value: availableSlots,
      icon: <Car size={20} />,
      color: "text-status-available",
    },
    {
      label: "Active Right Now",
      value: activeNow,
      icon: <Clock size={20} />,
      color: "text-yellow-400",
    },
    {
      label: "Completion Rate",
      value: `${completionRate}%`,
      icon: <CheckCircle size={20} />,
      color: "text-green-400",
    },
  ];

  return (
    <div className="space-y-6" data-ocid="dashboard.page">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-sm">{dateLabel}</p>
          <h2 className="text-white text-2xl font-bold mt-0.5">
            Today&apos;s Overview
          </h2>
          <p className="text-muted-foreground text-sm mt-1">
            {dealers.length} dealer location{dealers.length !== 1 ? "s" : ""}{" "}
            &nbsp;·&nbsp;
            {vehicles.filter((v) => v.isActive).length} active vehicles
          </p>
        </div>
        <Button
          data-ocid="dashboard.new_booking.button"
          onClick={() => setModalOpen(true)}
          className="bg-audi-red hover:bg-audi-red/90 text-white gap-2"
        >
          <Plus size={16} />
          New Booking
        </Button>
      </div>

      {/* Alert banner */}
      {upcomingAlerts.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          data-ocid="dashboard.alert.panel"
          className="flex items-start gap-3 bg-audi-red/15 border border-audi-red/40 rounded-md px-4 py-3"
        >
          <AlertCircle
            size={18}
            className="text-audi-red mt-0.5 flex-shrink-0"
          />
          <div>
            <p className="text-white text-sm font-medium">
              {upcomingAlerts.length} booking
              {upcomingAlerts.length > 1 ? "s" : ""} starting within 30 minutes
            </p>
            <p className="text-muted-foreground text-xs mt-0.5">
              {upcomingAlerts
                .map((b) => `${b.customerName} (${b.timeSlot})`)
                .join(" · ")}
            </p>
          </div>
        </motion.div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-card border border-border rounded-md p-4"
          >
            <div className={cn("mb-2", stat.color)}>{stat.icon}</div>
            <div className="text-white text-2xl font-bold font-mono">
              {isLoading ? (
                <Skeleton className="h-8 w-12 bg-white/10" />
              ) : (
                stat.value
              )}
            </div>
            <div className="text-muted-foreground text-xs mt-1">
              {stat.label}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Today's bookings table */}
      <div className="bg-card border border-border rounded-md overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <h3 className="text-white font-medium text-sm">
            Today&apos;s Bookings
          </h3>
          <span className="text-muted-foreground text-xs">
            {totalBookings} total
          </span>
        </div>

        {isLoading ? (
          <div data-ocid="dashboard.loading_state" className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 w-full bg-white/5" />
            ))}
          </div>
        ) : bookings.length === 0 ? (
          <div
            data-ocid="dashboard.empty_state"
            className="text-center py-12 text-muted-foreground"
          >
            <CalendarDays size={32} className="mx-auto mb-2 opacity-40" />
            <p className="text-sm">No bookings scheduled for today</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  {["Time", "Vehicle", "Customer", "Consultant", "Status"].map(
                    (h) => (
                      <th
                        key={h}
                        className="text-left text-xs text-muted-foreground uppercase tracking-wider px-4 py-2.5 font-medium"
                      >
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {bookings.map((b, idx) => {
                  const vehicle = vehicles.find((v) => v.id === b.vehicleId);
                  const isActive =
                    b.timeSlot === currentSlot &&
                    b.status === BookingStatus.booked;
                  return (
                    <tr
                      key={b.id}
                      data-ocid={`dashboard.booking.item.${idx + 1}`}
                      className={cn(
                        "border-b border-border/50 transition-colors",
                        isActive ? "bg-audi-red/10" : "hover:bg-white/3",
                      )}
                    >
                      <td className="px-4 py-3 font-mono text-xs text-muted-foreground whitespace-nowrap">
                        {isActive && (
                          <span className="inline-block w-2 h-2 bg-audi-red rounded-full mr-2 animate-pulse" />
                        )}
                        {b.timeSlot}
                      </td>
                      <td className="px-4 py-3 text-white">
                        {vehicle?.modelName ?? "—"}
                      </td>
                      <td className="px-4 py-3 text-white">{b.customerName}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {b.salesConsultant}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={b.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <BookingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        existingBookings={bookings}
      />
    </div>
  );
}
