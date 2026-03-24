import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import {
  useCreateBooking,
  useDealers,
  useTimeSlots,
  useUpdateBooking,
  useVehicles,
} from "../hooks/useData";
import { type Booking, BookingStatus } from "../types";

interface BookingModalProps {
  open: boolean;
  onClose: () => void;
  prefill?: {
    vehicleId?: string;
    dealerId?: string;
    date?: string;
    timeSlot?: string;
  };
  booking?: Booking | null;
  existingBookings?: Booking[];
}

export default function BookingModal({
  open,
  onClose,
  prefill,
  booking,
  existingBookings = [],
}: BookingModalProps) {
  const isEdit = !!booking;
  const { data: dealers = [] } = useDealers();
  const { data: vehicles = [] } = useVehicles();
  const { data: timeSlots = [] } = useTimeSlots();
  const createBooking = useCreateBooking();
  const updateBooking = useUpdateBooking();

  const [dealerId, setDealerId] = useState("");
  const [vehicleId, setVehicleId] = useState("");
  const [colorOfVehicle, setColorOfVehicle] = useState("");
  const [salesConsultant, setSalesConsultant] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerContact, setCustomerContact] = useState("");
  const [bookingDate, setBookingDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [timeSlot, setTimeSlot] = useState("");
  const [location, setLocation] = useState("");
  const [status, setStatus] = useState<BookingStatus>(BookingStatus.booked);
  const [doubleBookError, setDoubleBookError] = useState("");

  // Populate form when booking/prefill changes
  useEffect(() => {
    if (booking) {
      setDealerId(booking.dealerId);
      setVehicleId(booking.vehicleId);
      setColorOfVehicle(booking.colorOfVehicle);
      setSalesConsultant(booking.salesConsultant);
      setCustomerName(booking.customerName);
      setCustomerContact(booking.customerContact);
      setBookingDate(booking.bookingDate);
      setTimeSlot(booking.timeSlot);
      setLocation(booking.location);
      setStatus(booking.status);
    } else {
      setDealerId(prefill?.dealerId ?? "");
      setVehicleId(prefill?.vehicleId ?? "");
      setBookingDate(prefill?.date ?? new Date().toISOString().split("T")[0]);
      setTimeSlot(prefill?.timeSlot ?? "");
      // Auto-fill color from prefilled vehicle
      const prefillVehicle = vehicles.find((v) => v.id === prefill?.vehicleId);
      setColorOfVehicle(prefillVehicle?.color ?? "");
      setSalesConsultant("");
      setCustomerName("");
      setCustomerContact("");
      setLocation("");
      setStatus(BookingStatus.booked);
    }
    setDoubleBookError("");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [booking, prefill, vehicles]);

  const filteredVehicles = vehicles.filter(
    (v) => !dealerId || v.dealerId === dealerId,
  );

  const checkDoubleBook = (vid: string, slot: string, date: string) => {
    const conflict = existingBookings.find(
      (b) =>
        b.vehicleId === vid &&
        b.timeSlot === slot &&
        b.bookingDate === date &&
        b.status === BookingStatus.booked &&
        (!isEdit || b.id !== booking?.id),
    );
    if (conflict) {
      setDoubleBookError(
        `${conflict.customerName} already booked this vehicle at this time.`,
      );
      return true;
    }
    setDoubleBookError("");
    return false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checkDoubleBook(vehicleId, timeSlot, bookingDate)) return;

    const input = {
      dealerId,
      vehicleId,
      colorOfVehicle,
      salesConsultant,
      customerName,
      customerContact,
      bookingDate,
      timeSlot,
      location,
    };

    if (isEdit && booking) {
      await updateBooking.mutateAsync({ ...input, id: booking.id, status });
    } else {
      await createBooking.mutateAsync(input);
    }
    onClose();
  };

  const isPending = createBooking.isPending || updateBooking.isPending;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          setDoubleBookError("");
          onClose();
        }
      }}
    >
      <DialogContent
        data-ocid="booking.modal"
        className="bg-audi-panel border-border text-white max-w-lg max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader>
          <DialogTitle className="text-white text-lg font-semibold">
            {isEdit ? "Edit Booking" : "New Booking"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {/* Dealer */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Dealer
            </Label>
            <Select value={dealerId} onValueChange={setDealerId} required>
              <SelectTrigger
                data-ocid="booking.dealer.select"
                className="bg-secondary border-border text-white"
              >
                <SelectValue placeholder="Select dealer..." />
              </SelectTrigger>
              <SelectContent className="bg-audi-panel border-border">
                {dealers.map((d) => (
                  <SelectItem
                    key={d.id}
                    value={d.id}
                    className="text-white focus:bg-white/10"
                  >
                    {d.name} — {d.location}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Vehicle - selected from saved vehicles */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Vehicle / Model
            </Label>
            <Select
              value={vehicleId}
              onValueChange={(v) => {
                setVehicleId(v);
                // Auto-fill color from vehicle record
                const selected = vehicles.find((veh) => veh.id === v);
                if (selected) setColorOfVehicle(selected.color);
                setDoubleBookError("");
              }}
              required
            >
              <SelectTrigger
                data-ocid="booking.vehicle.select"
                className="bg-secondary border-border text-white"
              >
                <SelectValue placeholder="Select model..." />
              </SelectTrigger>
              <SelectContent className="bg-audi-panel border-border">
                {filteredVehicles.map((v) => (
                  <SelectItem
                    key={v.id}
                    value={v.id}
                    className="text-white focus:bg-white/10"
                  >
                    {v.modelName} — {v.color}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Color - auto-filled from vehicle, read-only */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Color{" "}
              <span className="normal-case text-muted-foreground/60">
                (from vehicle record)
              </span>
            </Label>
            <Input
              data-ocid="booking.color.input"
              value={colorOfVehicle}
              readOnly
              placeholder="Auto-filled when vehicle is selected"
              className="bg-secondary border-border text-white placeholder:text-muted-foreground opacity-70 cursor-not-allowed"
            />
          </div>

          {/* Sales Consultant */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Sales Consultant
            </Label>
            <Input
              data-ocid="booking.consultant.input"
              value={salesConsultant}
              onChange={(e) => setSalesConsultant(e.target.value)}
              placeholder="Consultant name"
              required
              className="bg-secondary border-border text-white placeholder:text-muted-foreground"
            />
          </div>

          {/* Customer Name */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Customer Name
            </Label>
            <Input
              data-ocid="booking.customer_name.input"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer full name"
              required
              className="bg-secondary border-border text-white placeholder:text-muted-foreground"
            />
          </div>

          {/* Customer Contact */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Customer Contact
            </Label>
            <Input
              data-ocid="booking.customer_contact.input"
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              placeholder="Phone or email (optional)"
              className="bg-secondary border-border text-white placeholder:text-muted-foreground"
            />
          </div>

          {/* Date */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Date
            </Label>
            <Input
              data-ocid="booking.date.input"
              type="date"
              value={bookingDate}
              onChange={(e) => {
                setBookingDate(e.target.value);
                setDoubleBookError("");
              }}
              required
              className="bg-secondary border-border text-white"
            />
          </div>

          {/* Time Slot */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Time Slot
            </Label>
            <Select
              value={timeSlot}
              onValueChange={(v) => {
                setTimeSlot(v);
                setDoubleBookError("");
              }}
              required
            >
              <SelectTrigger
                data-ocid="booking.timeslot.select"
                className="bg-secondary border-border text-white"
              >
                <SelectValue placeholder="Select time slot..." />
              </SelectTrigger>
              <SelectContent className="bg-audi-panel border-border">
                {(timeSlots.length > 0
                  ? timeSlots
                  : [
                      "09:00-11:00",
                      "11:00-13:00",
                      "13:00-15:00",
                      "15:00-17:00",
                      "17:00-19:00",
                    ]
                ).map((slot) => (
                  <SelectItem
                    key={slot}
                    value={slot}
                    className="text-white focus:bg-white/10"
                  >
                    {slot}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Location */}
          <div className="space-y-1.5">
            <Label className="text-muted-foreground text-xs uppercase tracking-wider">
              Location
            </Label>
            <Input
              data-ocid="booking.location.input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Test drive route or location"
              required
              className="bg-secondary border-border text-white placeholder:text-muted-foreground"
            />
          </div>

          {/* Status (edit only) */}
          {isEdit && (
            <div className="space-y-1.5">
              <Label className="text-muted-foreground text-xs uppercase tracking-wider">
                Status
              </Label>
              <Select
                value={status}
                onValueChange={(v) => setStatus(v as BookingStatus)}
              >
                <SelectTrigger
                  data-ocid="booking.status.select"
                  className="bg-secondary border-border text-white"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-audi-panel border-border">
                  <SelectItem
                    value={BookingStatus.booked}
                    className="text-white focus:bg-white/10"
                  >
                    Booked
                  </SelectItem>
                  <SelectItem
                    value={BookingStatus.completed}
                    className="text-white focus:bg-white/10"
                  >
                    Completed
                  </SelectItem>
                  <SelectItem
                    value={BookingStatus.cancelled}
                    className="text-white focus:bg-white/10"
                  >
                    Cancelled
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {doubleBookError && (
            <div
              data-ocid="booking.error_state"
              className="bg-audi-red/20 border border-audi-red/50 rounded-md px-3 py-2 text-sm text-red-300"
            >
              ⚠️ {doubleBookError}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              data-ocid="booking.cancel_button"
              onClick={onClose}
              className="flex-1 border-border text-muted-foreground hover:text-white hover:bg-white/5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              data-ocid="booking.submit_button"
              disabled={isPending}
              className="flex-1 bg-audi-red hover:bg-audi-red/90 text-white"
            >
              {isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isEdit ? (
                "Save Changes"
              ) : (
                "Book Test Drive"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
