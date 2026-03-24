export type {
  Dealer,
  Vehicle,
  Booking,
  BookingInput,
  BookingUpdateInput,
  UserProfile,
} from "./backend.d";
export { BookingStatus, UserRole } from "./backend.d";

export type Page =
  | "dashboard"
  | "bookings"
  | "vehicles"
  | "dealers"
  | "users"
  | "profile";
