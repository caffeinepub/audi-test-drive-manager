import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type {
  BookingInput,
  BookingUpdateInput,
  Dealer,
  UserProfile,
  Vehicle,
} from "../types";
import { UserRole } from "../types";
import { useActor } from "./useActor";

export function useDealers() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["dealers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllDealers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useVehicles() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllVehicles();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useBookings(date?: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["bookings", date],
    queryFn: async () => {
      if (!actor) return [];
      if (date) return actor.getBookingsByDate(date);
      return actor.getAllBookings();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useTimeSlots() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["timeSlots"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getTimeSlots();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAvailableTimeSlots(vehicleId: string, date: string) {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["availableSlots", vehicleId, date],
    queryFn: async () => {
      if (!actor || !vehicleId || !date) return [];
      return actor.getAvailableTimeSlots(vehicleId, date);
    },
    enabled: !!actor && !isFetching && !!vehicleId && !!date,
  });
}

export function useUserRole() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["userRole"],
    queryFn: async () => {
      if (!actor) return UserRole.user;
      return actor.getCallerUserRole();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUserProfile() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["userProfile"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getCallerUserProfile();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useRegisteredUsers() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["registeredUsers"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.listRegisteredUsers();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAddUserByPrincipal() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      principalStr,
      role,
    }: {
      principalStr: string;
      role: UserRole;
    }) => {
      if (!actor) throw new Error("Not connected");
      const { Principal } = await import("@icp-sdk/core/principal");
      const p = Principal.fromText(principalStr);
      return actor.addUserByPrincipal(p, role);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["registeredUsers"] });
      toast.success("User access granted");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to add user"),
  });
}

export function useRemoveUser() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (principalStr: string) => {
      if (!actor) throw new Error("Not connected");
      const { Principal } = await import("@icp-sdk/core/principal");
      const p = Principal.fromText(principalStr);
      return actor.removeUser(p);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["registeredUsers"] });
      toast.success("User access removed");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to remove user"),
  });
}

export function useSetUserIdForPrincipal() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      principalStr,
      userId,
    }: {
      principalStr: string;
      userId: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      const { Principal } = await import("@icp-sdk/core/principal");
      const p = Principal.fromText(principalStr);
      return actor.setUserIdForPrincipal(p, userId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["registeredUsers"] });
      qc.invalidateQueries({ queryKey: ["userProfile"] });
      toast.success("User ID assigned");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to assign user ID"),
  });
}

export function useCreateBooking() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: BookingInput) => {
      if (!actor) throw new Error("Not connected");
      return actor.createBooking(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking created successfully");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create booking"),
  });
}

export function useUpdateBooking() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: BookingUpdateInput) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateBooking(input);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking updated successfully");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update booking"),
  });
}

export function useCancelBooking() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (bookingId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.cancelBooking(bookingId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      toast.success("Booking cancelled");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to cancel booking"),
  });
}

export function useCreateDealer() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      location,
    }: { name: string; location: string }) => {
      if (!actor) throw new Error("Not connected");
      return actor.createDealer(name, location);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer created");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create dealer"),
  });
}

export function useUpdateDealer() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dealer: Dealer) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateDealer(dealer);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer updated");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update dealer"),
  });
}

export function useDeleteDealer() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dealerId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteDealer(dealerId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer deleted");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to delete dealer"),
  });
}

export function useCreateVehicle() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      modelName,
      color,
      dealerId,
    }: {
      modelName: string;
      color: string;
      dealerId: string;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.createVehicle(modelName, color, dealerId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Vehicle created");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to create vehicle"),
  });
}

export function useUpdateVehicle() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vehicle: Vehicle) => {
      if (!actor) throw new Error("Not connected");
      return actor.updateVehicle(vehicle);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Vehicle updated");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to update vehicle"),
  });
}

export function useDeleteVehicle() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (vehicleId: string) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteVehicle(vehicleId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["vehicles"] });
      toast.success("Vehicle deleted");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to delete vehicle"),
  });
}

export function useSaveProfile() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (profile: UserProfile) => {
      if (!actor) throw new Error("Not connected");
      return actor.saveCallerUserProfile(profile);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["userProfile"] });
      toast.success("Profile saved");
    },
    onError: (e: Error) => toast.error(e.message || "Failed to save profile"),
  });
}
