import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface Dealer {
    id: string;
    name: string;
    createdAt: bigint;
    createdBy: string;
    location: string;
}
export interface UserEntry {
    principal: string;
    role: UserRole;
}
export interface BookingInput {
    customerName: string;
    customerContact: string;
    colorOfVehicle: string;
    salesConsultant: string;
    bookingDate: string;
    location: string;
    timeSlot: string;
    vehicleId: string;
    dealerId: string;
}
export interface Booking {
    id: string;
    customerName: string;
    status: BookingStatus;
    customerContact: string;
    colorOfVehicle: string;
    salesConsultant: string;
    createdAt: bigint;
    createdBy: string;
    updatedAt: bigint;
    updatedBy: string;
    bookingDate: string;
    location: string;
    timeSlot: string;
    vehicleId: string;
    dealerId: string;
}
export interface Vehicle {
    id: string;
    createdAt: bigint;
    createdBy: string;
    color: string;
    isActive: boolean;
    modelName: string;
    dealerId: string;
}
export interface UserProfile {
    userId: string;
    name: string;
    email: string;
    phone: string;
}
export interface BookingUpdateInput {
    id: string;
    customerName: string;
    status: BookingStatus;
    customerContact: string;
    colorOfVehicle: string;
    salesConsultant: string;
    bookingDate: string;
    location: string;
    timeSlot: string;
    vehicleId: string;
    dealerId: string;
}
export enum BookingStatus {
    cancelled = "cancelled",
    completed = "completed",
    booked = "booked"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export interface backendInterface {
    addUserByPrincipal(user: Principal, role: UserRole): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    cancelBooking(bookingId: string): Promise<void>;
    createBooking(input: BookingInput): Promise<string>;
    createDealer(name: string, location: string): Promise<string>;
    createVehicle(modelName: string, color: string, dealerId: string): Promise<string>;
    deleteDealer(dealerId: string): Promise<void>;
    deleteVehicle(vehicleId: string): Promise<void>;
    getAllBookings(): Promise<Array<Booking>>;
    getAllDealers(): Promise<Array<Dealer>>;
    getAllVehicles(): Promise<Array<Vehicle>>;
    getAvailableTimeSlots(vehicleId: string, date: string): Promise<Array<string>>;
    getBooking(bookingId: string): Promise<Booking>;
    getBookingsByCustomer(customerContact: string): Promise<Array<Booking>>;
    getBookingsByDate(date: string): Promise<Array<Booking>>;
    getBookingsByDealer(dealerId: string): Promise<Array<Booking>>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getDealer(dealerId: string): Promise<Dealer>;
    getTimeSlots(): Promise<Array<string>>;
    getUserIdForPrincipal(user: Principal): Promise<string>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    getVehicle(vehicleId: string): Promise<Vehicle>;
    isCallerAdmin(): Promise<boolean>;
    listRegisteredUsers(): Promise<Array<UserEntry>>;
    removeUser(user: Principal): Promise<void>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setUserIdForPrincipal(user: Principal, userId: string): Promise<void>;
    updateBooking(input: BookingUpdateInput): Promise<void>;
    updateDealer(dealer: Dealer): Promise<void>;
    updateVehicle(vehicle: Vehicle): Promise<void>;
}
