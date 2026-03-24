import Map "mo:core/Map";
import Principal "mo:core/Principal";

module {
  // Old UserProfile type (without userId)
  type OldUserProfile = {
    name : Text;
    email : Text;
    phone : Text;
  };

  // Old Actor type
  type OldAccessControlState = {
    var adminAssigned : Bool;
    userRoles : Map.Map<Principal, { #admin; #user; #guest }>;
  };

  type OldActor = {
    var accessControlState : OldAccessControlState;
    userProfiles : Map.Map<Principal, OldUserProfile>;
  };

  // New UserProfile type (with userId)
  type NewUserProfile = {
    name : Text;
    email : Text;
    phone : Text;
    userId : Text;
  };

  // New Actor type
  type NewAccessControlState = {
    var adminAssigned : Bool;
    userRoles : Map.Map<Principal, { #admin; #user; #guest }>;
  };

  type NewActor = {
    var accessControlState : NewAccessControlState;
    userProfiles : Map.Map<Principal, NewUserProfile>;
  };

  public func run(old : OldActor) : NewActor {
    let newUserProfiles = old.userProfiles.map<Principal, OldUserProfile, NewUserProfile>(
      func(_principal, oldProfile) {
        {
          name = oldProfile.name;
          email = oldProfile.email;
          phone = oldProfile.phone;
          userId = ""; // Default to empty string
        };
      }
    );
    {
      var accessControlState = old.accessControlState;
      userProfiles = newUserProfiles;
    };
  };
};
