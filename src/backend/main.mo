import Text "mo:core/Text";
import Time "mo:core/Time";
import Set "mo:core/Set";
import Order "mo:core/Order";
import Array "mo:core/Array";
import Map "mo:core/Map";
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Runtime "mo:core/Runtime";
import Principal "mo:core/Principal";
import MixinAuthorization "authorization/MixinAuthorization";
import AccessControl "authorization/access-control";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();

  // Seed the hardcoded Super Admin principal
  do {
    let superAdmin = Principal.fromText("7vwjo-wznbe-lyo2a-z62gm-di5wb-7eaqn-37pqf-dfvbq-bnsbi-ai5ol-rqe");
    accessControlState.userRoles.add(superAdmin, #admin);
    accessControlState.adminAssigned := true;
  };

  include MixinAuthorization(accessControlState);

  // USER PROFILE TYPE
  public type UserProfile = {
    name : Text;
    email : Text;
    phone : Text;
    userId : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  // USER PROFILE FUNCTIONS
  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can access profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Set custom userId for a principal (admin only)
  public shared ({ caller }) func setUserIdForPrincipal(user : Principal, userId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set user IDs");
    };
    switch (userProfiles.get(user)) {
      case (null) {
        Runtime.trap("User profile not found");
      };
      case (?profile) {
        let updatedProfile : UserProfile = {
          name = profile.name;
          email = profile.email;
          phone = profile.phone;
          userId;
        };
        userProfiles.add(user, updatedProfile);
      };
    };
  };

  // Get custom userId for a principal (admin only)
  public query ({ caller }) func getUserIdForPrincipal(user : Principal) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can get user IDs");
    };
    switch (userProfiles.get(user)) {
      case (null) {
        Runtime.trap("User profile not found");
      };
      case (?profile) { profile.userId };
    };
  };

  // VARIANTS
  public type BookingStatus = {
    #booked;
    #completed;
    #cancelled;
  };

  // TYPES
  public type Dealer = {
    id : Text;
    name : Text;
    location : Text;
    createdAt : Int;
    createdBy : Text;
  };

  public type Vehicle = {
    id : Text;
    modelName : Text;
    color : Text;
    dealerId : Text;
    isActive : Bool;
    createdAt : Int;
    createdBy : Text;
  };

  public type Booking = {
    id : Text;
    dealerId : Text;
    vehicleId : Text;
    salesConsultant : Text;
    customerName : Text;
    customerContact : Text;
    bookingDate : Text;
    timeSlot : Text;
    location : Text;
    status : BookingStatus;
    colorOfVehicle : Text;
    createdBy : Text;
    updatedBy : Text;
    createdAt : Int;
    updatedAt : Int;
  };

  // BOOKING INPUTS
  public type BookingInput = {
    dealerId : Text;
    vehicleId : Text;
    salesConsultant : Text;
    customerName : Text;
    customerContact : Text;
    bookingDate : Text;
    timeSlot : Text;
    location : Text;
    colorOfVehicle : Text;
  };

  public type BookingUpdateInput = {
    id : Text;
    dealerId : Text;
    vehicleId : Text;
    salesConsultant : Text;
    customerName : Text;
    customerContact : Text;
    bookingDate : Text;
    timeSlot : Text;
    location : Text;
    colorOfVehicle : Text;
    status : BookingStatus;
  };

  // COMPARISON FUNCTIONS
  module Dealer {
    public func compare(dealer1 : Dealer, dealer2 : Dealer) : Order.Order {
      Text.compare(dealer1.id, dealer2.id);
    };
  };

  module Vehicle {
    public func compare(vehicle1 : Vehicle, vehicle2 : Vehicle) : Order.Order {
      Text.compare(vehicle1.id, vehicle2.id);
    };
  };

  module Booking {
    public func compare(booking1 : Booking, booking2 : Booking) : Order.Order {
      Text.compare(booking1.id, booking2.id);
    };

    public func compareByDate(booking1 : Booking, booking2 : Booking) : Order.Order {
      switch (Text.compare(booking1.bookingDate, booking2.bookingDate)) {
        case (#equal) { Text.compare(booking1.timeSlot, booking2.timeSlot) };
        case (order) { order };
      };
    };
  };

  // DATA STORAGE
  let dealers = Map.empty<Text, Dealer>();
  let vehicles = Map.empty<Text, Vehicle>();
  let bookings = Map.empty<Text, Booking>();

  var bookingCounter = 0;

  let timeSlots = [
    "09:00-11:00",
    "11:00-13:00",
    "13:00-15:00",
    "15:00-17:00",
    "17:00-19:00",
  ];

  public query ({ caller = _ }) func getTimeSlots() : async [Text] {
    timeSlots;
  };

  // DEALER FUNCTIONS
  public shared ({ caller }) func createDealer(name : Text, location : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can create dealers");
    };
    let dealerId = "DLR-" # name # "-" # location;
    let dealer : Dealer = {
      id = dealerId;
      name;
      location;
      createdAt = Time.now();
      createdBy = caller.toText();
    };
    dealers.add(dealerId, dealer);
    dealerId;
  };

  public shared ({ caller }) func updateDealer(dealer : Dealer) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update dealers");
    };
    dealers.add(dealer.id, dealer);
  };

  public shared ({ caller }) func deleteDealer(dealerId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can delete dealers");
    };
    dealers.remove(dealerId);
  };

  public query ({ caller }) func getDealer(dealerId : Text) : async Dealer {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view dealers");
    };
    switch (dealers.get(dealerId)) {
      case (null) { Runtime.trap("Dealer not found") };
      case (?dealer) { dealer };
    };
  };

  public query ({ caller }) func getAllDealers() : async [Dealer] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view dealers");
    };
    dealers.values().toArray().sort();
  };

  // VEHICLE FUNCTIONS
  public shared ({ caller }) func createVehicle(modelName : Text, color : Text, dealerId : Text) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can create vehicles");
    };
    let vehicleId = "VHC-" # modelName # "-" # color;
    let vehicle : Vehicle = {
      id = vehicleId;
      modelName;
      color;
      dealerId;
      isActive = true;
      createdAt = Time.now();
      createdBy = caller.toText();
    };
    vehicles.add(vehicleId, vehicle);
    vehicleId;
  };

  public shared ({ caller }) func updateVehicle(vehicle : Vehicle) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can update vehicles");
    };
    vehicles.add(vehicle.id, vehicle);
  };

  public shared ({ caller }) func deleteVehicle(vehicleId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can delete vehicles");
    };
    vehicles.remove(vehicleId);
  };

  public query ({ caller }) func getVehicle(vehicleId : Text) : async Vehicle {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view vehicles");
    };
    switch (vehicles.get(vehicleId)) {
      case (null) { Runtime.trap("Vehicle not found") };
      case (?vehicle) { vehicle };
    };
  };

  public query ({ caller }) func getAllVehicles() : async [Vehicle] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view vehicles");
    };
    vehicles.values().toArray().sort();
  };

  // BOOKING FUNCTIONS
  func generateBookingId() : Text {
    bookingCounter += 1;
    (
      "BK-" # (Time.now() / 1_000_000_000).toText() # "-" # bookingCounter.toText()
    );
  };

  func isDoubleBooked(vehicleId : Text, bookingDate : Text, timeSlot : Text) : Bool {
    bookings.values().any(
      func(booking) {
        booking.vehicleId == vehicleId and booking.bookingDate == bookingDate and booking.timeSlot == timeSlot and booking.status == #booked
      }
    );
  };

  public query ({ caller }) func getBooking(bookingId : Text) : async Booking {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view bookings");
    };
    switch (bookings.get(bookingId)) {
      case (null) { Runtime.trap("Booking not found") };
      case (?booking) {
        let isOwner = booking.createdBy == caller.toText();
        if (
          not isOwner and not AccessControl.isAdmin(
            accessControlState,
            caller,
          )
        ) {
          Runtime.trap("Unauthorized: Can only view your own bookings");
        };
        booking;
      };
    };
  };

  public shared ({ caller }) func createBooking(input : BookingInput) : async Text {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can create bookings");
    };
    if (isDoubleBooked(input.vehicleId, input.bookingDate, input.timeSlot)) {
      Runtime.trap("This vehicle is already booked for the selected time slot");
    };

    let bookingId = generateBookingId();
    let booking : Booking = {
      id = bookingId;
      dealerId = input.dealerId;
      vehicleId = input.vehicleId;
      salesConsultant = input.salesConsultant;
      customerName = input.customerName;
      customerContact = input.customerContact;
      bookingDate = input.bookingDate;
      timeSlot = input.timeSlot;
      location = input.location;
      status = #booked;
      colorOfVehicle = input.colorOfVehicle;
      createdBy = caller.toText();
      updatedBy = caller.toText();
      createdAt = Time.now();
      updatedAt = Time.now();
    };
    bookings.add(bookingId, booking);
    bookingId;
  };

  public shared ({ caller }) func updateBooking(input : BookingUpdateInput) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can update bookings");
    };
    switch (bookings.get(input.id)) {
      case (null) { Runtime.trap("Booking not found") };
      case (?existingBooking) {
        // Check ownership: user must be the creator or an admin
        let isOwner = existingBooking.createdBy == caller.toText();
        if (
          not isOwner and not AccessControl.isAdmin(
            accessControlState,
            caller,
          )
        ) {
          Runtime.trap("Unauthorized: Can only update your own bookings");
        };

        let updatedBooking : Booking = {
          id = input.id;
          dealerId = input.dealerId;
          vehicleId = input.vehicleId;
          salesConsultant = input.salesConsultant;
          customerName = input.customerName;
          customerContact = input.customerContact;
          bookingDate = input.bookingDate;
          timeSlot = input.timeSlot;
          location = input.location;
          status = input.status;
          colorOfVehicle = input.colorOfVehicle;
          createdBy = existingBooking.createdBy;
          updatedBy = caller.toText();
          createdAt = existingBooking.createdAt;
          updatedAt = Time.now();
        };
        bookings.add(input.id, updatedBooking);
      };
    };
  };

  public shared ({ caller }) func cancelBooking(bookingId : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can cancel bookings");
    };
    switch (bookings.get(bookingId)) {
      case (null) { Runtime.trap("Booking not found") };
      case (?booking) {
        // Check ownership: user must be the creator or an admin
        let isOwner = booking.createdBy == caller.toText();
        if (
          not isOwner and not AccessControl.isAdmin(
            accessControlState,
            caller,
          )
        ) {
          Runtime.trap("Unauthorized: Can only cancel your own bookings");
        };

        let cancelledBooking : Booking = {
          id = booking.id;
          dealerId = booking.dealerId;
          vehicleId = booking.vehicleId;
          salesConsultant = booking.salesConsultant;
          customerName = booking.customerName;
          customerContact = booking.customerContact;
          bookingDate = booking.bookingDate;
          timeSlot = booking.timeSlot;
          location = booking.location;
          status = #cancelled;
          colorOfVehicle = booking.colorOfVehicle;
          createdBy = booking.createdBy;
          updatedBy = caller.toText();
          createdAt = booking.createdAt;
          updatedAt = Time.now();
        };
        bookings.add(bookingId, cancelledBooking);
      };
    };
  };

  public query ({ caller }) func getBookingsByDate(date : Text) : async [Booking] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view bookings");
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    let callerPrincipal = caller.toText();
    bookings.values().toArray().filter(
      func(b) {
        b.bookingDate == date and (isAdmin or b.createdBy == callerPrincipal);
      }
    ).sort(Booking.compareByDate);
  };

  public query ({ caller }) func getBookingsByDealer(dealerId : Text) : async [Booking] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view bookings");
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    let callerPrincipal = caller.toText();
    bookings.values().toArray().filter(
      func(b) {
        b.dealerId == dealerId and (isAdmin or b.createdBy == callerPrincipal);
      }
    ).sort(Booking.compareByDate);
  };

  public query ({ caller }) func getAvailableTimeSlots(vehicleId : Text, date : Text) : async [Text] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view available time slots");
    };
    let bookedSlots = Set.empty<Text>();
    for (booking in bookings.values()) {
      if (booking.vehicleId == vehicleId and booking.bookingDate == date and booking.status == #booked) {
        bookedSlots.add(booking.timeSlot);
      };
    };
    timeSlots.filter(func(slot) { not bookedSlots.contains(slot) });
  };

  public query ({ caller }) func getAllBookings() : async [Booking] {
    // Export function - admin only
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can export all bookings");
    };
    bookings.values().toArray().sort();
  };

  public query ({ caller }) func getBookingsByCustomer(customerContact : Text) : async [Booking] {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only authenticated users can view bookings");
    };
    let isAdmin = AccessControl.isAdmin(accessControlState, caller);
    let callerPrincipal = caller.toText();
    bookings.values().toArray().filter(
      func(b) {
        b.customerContact == customerContact and (isAdmin or b.createdBy == callerPrincipal);
      }
    ).sort(Booking.compareByDate);
  };
  // USER MANAGEMENT
  public type UserEntry = {
    principal : Text;
    role : AccessControl.UserRole;
  };

  public query ({ caller }) func listRegisteredUsers() : async [UserEntry] {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can list users");
    };
    accessControlState.userRoles.entries().toArray().map(
      func((p, r) : (Principal, AccessControl.UserRole)) : UserEntry {
        { principal = p.toText(); role = r };
      }
    );
  };

  public shared ({ caller }) func addUserByPrincipal(user : Principal, role : AccessControl.UserRole) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can manage users");
    };
    accessControlState.userRoles.add(user, role);
  };

  public shared ({ caller }) func removeUser(user : Principal) : async () {
    if (not (AccessControl.isAdmin(accessControlState, caller))) {
      Runtime.trap("Unauthorized: Only admins can remove users");
    };
    accessControlState.userRoles.remove(user);
  };
};
