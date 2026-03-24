import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Plus,
  Search,
} from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import BookingModal from "../components/BookingModal";
import { useActor } from "../hooks/useActor";
import { useBookings, useDealers, useVehicles } from "../hooks/useData";
import { type Booking, BookingStatus } from "../types";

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

function getStatusLabel(status: BookingStatus): string {
  if (status === BookingStatus.booked) return "Booked";
  if (status === BookingStatus.completed) return "Completed";
  if (status === BookingStatus.cancelled) return "Cancelled";
  return String(status);
}

interface CellPrefill {
  vehicleId: string;
  dealerId: string;
  date: string;
  timeSlot: string;
}

export default function BookingGrid() {
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [selectedDealer, setSelectedDealer] = useState("all");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editBooking, setEditBooking] = useState<Booking | null>(null);
  const [prefill, setPrefill] = useState<CellPrefill | undefined>();
  const [exporting, setExporting] = useState(false);

  const { data: bookings = [], isLoading: loadingBookings } =
    useBookings(selectedDate);
  const { data: dealers = [] } = useDealers();
  const { data: vehicles = [] } = useVehicles();
  const { actor } = useActor();

  const currentSlot = getCurrentSlot();

  const filteredVehicles = useMemo(() => {
    return vehicles.filter((v) => {
      const dealerMatch =
        selectedDealer === "all" || v.dealerId === selectedDealer;
      const searchMatch =
        !vehicleSearch ||
        v.modelName.toLowerCase().includes(vehicleSearch.toLowerCase());
      return dealerMatch && searchMatch && v.isActive;
    });
  }, [vehicles, selectedDealer, vehicleSearch]);

  const getBookingForCell = (
    vehicleId: string,
    slot: string,
  ): Booking | undefined => {
    return bookings.find(
      (b) =>
        b.vehicleId === vehicleId &&
        b.timeSlot === slot &&
        b.status !== BookingStatus.cancelled,
    );
  };

  const handleCellClick = (vehicleId: string, slot: string) => {
    const existing = getBookingForCell(vehicleId, slot);
    if (existing) {
      setEditBooking(existing);
      setPrefill(undefined);
    } else {
      const vehicle = vehicles.find((v) => v.id === vehicleId);
      setPrefill({
        vehicleId,
        dealerId: vehicle?.dealerId ?? "",
        date: selectedDate,
        timeSlot: slot,
      });
      setEditBooking(null);
    }
    setModalOpen(true);
  };

  const changeDate = (days: number) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split("T")[0]);
  };

  const formattedDate = new Date(`${selectedDate}T12:00:00`).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
    },
  );

  const handleExportCSV = async () => {
    if (!actor) return;
    setExporting(true);
    try {
      const allBookings = await actor.getAllBookings();
      const dealerMap = new Map(dealers.map((d) => [d.id, d.name]));
      const vehicleMap = new Map(
        vehicles.map((v) => [v.id, `${v.modelName} - ${v.color}`]),
      );

      const headers = [
        "Booking ID",
        "Customer Name",
        "Customer Contact",
        "Dealer",
        "Vehicle",
        "Color",
        "Sales Consultant",
        "Booking Date",
        "Time Slot",
        "Location",
        "Status",
        "Created By",
        "Created At",
        "Updated At",
      ];

      const rows = allBookings.map((b) => [
        b.id,
        b.customerName,
        b.customerContact,
        dealerMap.get(b.dealerId) ?? b.dealerId,
        vehicleMap.get(b.vehicleId) ?? b.vehicleId,
        b.colorOfVehicle,
        b.salesConsultant,
        b.bookingDate,
        b.timeSlot,
        b.location,
        getStatusLabel(b.status as BookingStatus),
        b.createdBy,
        new Date(Number(b.createdAt) / 1_000_000).toLocaleString(),
        new Date(Number(b.updatedAt) / 1_000_000).toLocaleString(),
      ]);

      const escapeCSV = (v: string) => `"${String(v).replace(/"/g, '""')}"`;

      const csv = [
        headers.map(escapeCSV).join(","),
        ...rows.map((r) => r.map(escapeCSV).join(",")),
      ].join("\n");

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `audi-bookings-${new Date().toISOString().split("T")[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4" data-ocid="booking_grid.page">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Date nav */}
        <div className="flex items-center gap-1 bg-card border border-border rounded-md">
          <Button
            variant="ghost"
            size="icon"
            data-ocid="booking_grid.pagination_prev"
            onClick={() => changeDate(-1)}
            className="h-9 w-9 text-muted-foreground hover:text-white"
          >
            <ChevronLeft size={16} />
          </Button>
          <div className="flex items-center gap-2 px-2">
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              data-ocid="booking_grid.date.input"
              className="bg-transparent text-white text-sm border-0 outline-none w-[130px]"
            />
          </div>
          <Button
            variant="ghost"
            size="icon"
            data-ocid="booking_grid.pagination_next"
            onClick={() => changeDate(1)}
            className="h-9 w-9 text-muted-foreground hover:text-white"
          >
            <ChevronRight size={16} />
          </Button>
        </div>

        <div className="text-muted-foreground text-sm">{formattedDate}</div>

        <Select value={selectedDealer} onValueChange={setSelectedDealer}>
          <SelectTrigger
            data-ocid="booking_grid.dealer.select"
            className="bg-card border-border text-white w-48"
          >
            <SelectValue placeholder="All Dealers" />
          </SelectTrigger>
          <SelectContent className="bg-audi-panel border-border">
            <SelectItem value="all" className="text-white focus:bg-white/10">
              All Dealers
            </SelectItem>
            {dealers.map((d) => (
              <SelectItem
                key={d.id}
                value={d.id}
                className="text-white focus:bg-white/10"
              >
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            data-ocid="booking_grid.search_input"
            value={vehicleSearch}
            onChange={(e) => setVehicleSearch(e.target.value)}
            placeholder="Search vehicles..."
            className="pl-9 bg-card border-border text-white placeholder:text-muted-foreground w-48"
          />
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Button
            data-ocid="booking_grid.export_csv.button"
            variant="outline"
            onClick={handleExportCSV}
            disabled={exporting}
            className="border-border text-muted-foreground hover:text-white hover:bg-white/5 gap-2"
          >
            {exporting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              <Download size={14} />
            )}
            Export CSV
          </Button>
          <Button
            data-ocid="booking_grid.new_booking.button"
            onClick={() => {
              setPrefill({
                vehicleId: "",
                dealerId: "",
                date: selectedDate,
                timeSlot: "",
              });
              setEditBooking(null);
              setModalOpen(true);
            }}
            className="bg-audi-red hover:bg-audi-red/90 text-white gap-2"
          >
            <Plus size={15} />
            New Booking
          </Button>
        </div>
      </div>

      {/* Grid */}
      <div className="bg-card border border-border rounded-md overflow-auto">
        {loadingBookings ? (
          <div data-ocid="booking_grid.loading_state" className="p-6 space-y-3">
            {TIME_SLOTS.map((s) => (
              <Skeleton key={s} className="h-14 w-full bg-white/5" />
            ))}
          </div>
        ) : filteredVehicles.length === 0 ? (
          <div
            data-ocid="booking_grid.empty_state"
            className="text-center py-16 text-muted-foreground"
          >
            <p className="text-sm">
              No vehicles found. Add vehicles in the Vehicle Lineup page.
            </p>
          </div>
        ) : (
          <div className="min-w-max">
            {/* Header row */}
            <div
              className="grid border-b border-border"
              style={{
                gridTemplateColumns: `140px repeat(${filteredVehicles.length}, minmax(140px, 1fr))`,
              }}
            >
              <div className="px-3 py-2.5 text-xs text-muted-foreground uppercase tracking-wider font-medium border-r border-border">
                Time Slot
              </div>
              {filteredVehicles.map((v) => (
                <div
                  key={v.id}
                  className="px-3 py-2.5 text-center border-r border-border last:border-r-0"
                >
                  <div className="text-white text-xs font-medium truncate">
                    {v.modelName}
                  </div>
                  <div className="text-muted-foreground text-[10px] truncate">
                    {v.color}
                  </div>
                </div>
              ))}
            </div>

            {/* Slot rows */}
            {TIME_SLOTS.map((slot, slotIdx) => {
              const isCurrentSlot = slot === currentSlot;
              return (
                <motion.div
                  key={slot}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: slotIdx * 0.05 }}
                  className={cn(
                    "grid border-b border-border/50 last:border-b-0",
                    isCurrentSlot &&
                      "bg-audi-red/5 border-l-2 border-l-audi-red",
                  )}
                  style={{
                    gridTemplateColumns: `140px repeat(${filteredVehicles.length}, minmax(140px, 1fr))`,
                  }}
                >
                  {/* Time label */}
                  <div className="flex items-center gap-2 px-3 py-3 border-r border-border">
                    {isCurrentSlot && (
                      <span className="w-2 h-2 bg-audi-red rounded-full animate-pulse flex-shrink-0" />
                    )}
                    <span
                      className={cn(
                        "text-xs font-mono whitespace-nowrap",
                        isCurrentSlot
                          ? "text-audi-red font-semibold"
                          : "text-muted-foreground",
                      )}
                    >
                      {slot}
                    </span>
                  </div>

                  {/* Cells */}
                  {filteredVehicles.map((vehicle, vIdx) => {
                    const booking = getBookingForCell(vehicle.id, slot);
                    const cellIndex =
                      slotIdx * filteredVehicles.length + vIdx + 1;
                    return (
                      <button
                        type="button"
                        key={vehicle.id}
                        data-ocid={`booking_grid.cell.item.${cellIndex}`}
                        onClick={() => handleCellClick(vehicle.id, slot)}
                        className={cn(
                          "px-3 py-3 border-r border-border/50 last:border-r-0 text-xs text-left transition-all duration-150 min-h-[60px] group",
                          !booking && "hover:bg-status-available/20",
                          booking?.status === BookingStatus.booked &&
                            "bg-audi-red/20 hover:bg-audi-red/30",
                          booking?.status === BookingStatus.completed &&
                            "bg-status-completed/20 hover:bg-status-completed/30",
                          booking?.status === BookingStatus.cancelled &&
                            "bg-status-cancelled/20 hover:bg-status-cancelled/30",
                        )}
                      >
                        {!booking ? (
                          <div className="flex flex-col gap-0.5">
                            <span className="text-status-available font-medium">
                              Available
                            </span>
                            <span className="text-muted-foreground text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">
                              Click to book
                            </span>
                          </div>
                        ) : booking.status === BookingStatus.booked ? (
                          <div>
                            <div className="text-white font-medium truncate">
                              {booking.customerName}
                            </div>
                            <div className="text-muted-foreground text-[10px] mt-0.5 truncate">
                              {booking.salesConsultant}
                            </div>
                          </div>
                        ) : booking.status === BookingStatus.completed ? (
                          <div>
                            <div className="text-muted-foreground">
                              Completed
                            </div>
                            <div className="text-muted-foreground text-[10px] mt-0.5 truncate">
                              {booking.customerName}
                            </div>
                          </div>
                        ) : (
                          <div>
                            <div className="text-muted-foreground line-through">
                              Cancelled
                            </div>
                            <div className="text-muted-foreground text-[10px] mt-0.5 truncate">
                              {booking.customerName}
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
        {[
          { color: "bg-status-available", label: "Available" },
          { color: "bg-audi-red", label: "Booked" },
          { color: "bg-status-completed", label: "Completed" },
          { color: "bg-status-cancelled", label: "Cancelled" },
        ].map((l) => (
          <div key={l.label} className="flex items-center gap-1.5">
            <span className={cn("w-3 h-3 rounded-sm", l.color)} />
            {l.label}
          </div>
        ))}
      </div>

      <BookingModal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditBooking(null);
        }}
        prefill={prefill}
        booking={editBooking}
        existingBookings={bookings}
      />
    </div>
  );
}
