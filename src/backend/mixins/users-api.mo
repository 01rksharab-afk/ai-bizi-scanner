import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";
import UserTypes "../types/users";
import UsersLib "../lib/users";

// B1 note — session consistency:
// registerUser is intentionally callable by anonymous and authenticated principals.
// verifyOTP stores the verified phone keyed by the caller's Principal — so it MUST
// be called in the same authenticated session as the subsequent completeProfile call.
// The frontend must use the same identity (same agent/session) across all three steps:
//   registerUser → verifyOTP → completeProfile
// If the session changes between steps, the phone-to-principal mapping will be lost
// and completeProfile will return "Phone not verified".
mixin (
  otpRecords     : Map.Map<Text, UserTypes.OTPRecord>,
  profiles       : Map.Map<Principal, UserTypes.UserProfile>,
  verifiedPhones : Map.Map<Principal, Text>,
) {
  // OTP validity window: 10 minutes in nanoseconds
  let otpTtlNs : Int = 10 * 60 * 1_000_000_000;

  // ── Step 1: Register — create OTP and return code (for testing) ───────────
  // Callable by any principal including anonymous — intentional, this is the
  // unauthenticated entry point for new users.

  public shared ({ caller }) func registerUser(
    phone     : Text,
    otpMethod : UserTypes.OTPMethod,
  ) : async { #ok : Text; #err : Text } {
    // Guard: reject empty phone
    if (phone.size() == 0) {
      return #err("Phone number is required");
    };
    let now = Time.now();
    let code = UsersLib.generateOTP(phone, now);
    let record : UserTypes.OTPRecord = {
      phone     = phone;
      otpCode   = code;
      expiresAt = now + otpTtlNs;
      method    = otpMethod;
    };
    otpRecords.add(phone, record);
    // Return the OTP in the response for testing (no SMS/email wired yet)
    #ok(code);
  };

  // ── Step 2: Verify OTP ────────────────────────────────────────────────────
  // B1 fix: callers must use the same authenticated session throughout the flow.
  // We guard against the anonymous principal to prevent accidental verification
  // calls that would map the phone to the anonymous principal, blocking real users.

  public shared ({ caller }) func verifyOTP(
    phone : Text,
    code  : Text,
  ) : async { #ok : Bool; #err : Text } {
    // Guard: reject empty inputs
    if (phone.size() == 0) {
      return #err("Phone number is required");
    };
    if (code.size() == 0) {
      return #err("OTP code is required");
    };
    // Guard: anonymous principal cannot verify OTP (would corrupt verifiedPhones map)
    if (caller.isAnonymous()) {
      return #err("Session not established. Please re-open the app and try again.");
    };
    let now = Time.now();
    switch (otpRecords.get(phone)) {
      case null { #err("No OTP found for this phone number") };
      case (?record) {
        if (UsersLib.isOTPExpired(record, now)) {
          otpRecords.remove(phone);
          return #err("OTP has expired. Please request a new one.");
        };
        if (record.otpCode != code) {
          return #err("Invalid OTP code");
        };
        // Mark this principal as verified for this phone
        otpRecords.remove(phone);
        verifiedPhones.add(caller, phone);
        #ok(true);
      };
    };
  };

  // ── Step 3: Complete profile after verification ───────────────────────────

  public shared ({ caller }) func completeProfile(
    input : UserTypes.UserProfileInput,
  ) : async { #ok : (); #err : Text } {
    switch (verifiedPhones.get(caller)) {
      case null { #err("Phone not verified. Please verify OTP first.") };
      case (?phone) {
        let now = Time.now();
        switch (profiles.get(caller)) {
          case (?_existing) {
            // Profile already exists — just update it
            ignore UsersLib.updateProfile(profiles, caller, input, now);
          };
          case null {
            // New profile
            ignore UsersLib.createProfile(profiles, caller, phone, input, now);
          };
        };
        #ok(());
      };
    };
  };

  // ── Get own profile ───────────────────────────────────────────────────────

  public query ({ caller }) func getUserProfile() : async { #ok : UserTypes.UserProfileView; #err : Text } {
    switch (UsersLib.getProfile(profiles, caller)) {
      case null { #err("Profile not found") };
      case (?v)  { #ok(v) };
    };
  };

  // ── Update own profile ────────────────────────────────────────────────────

  public shared ({ caller }) func updateUserProfile(
    input : UserTypes.UserProfileInput,
  ) : async { #ok : (); #err : Text } {
    let now = Time.now();
    if (UsersLib.updateProfile(profiles, caller, input, now)) {
      #ok(());
    } else {
      #err("Profile not found. Please complete registration first.");
    };
  };

  // ── Scan quota ────────────────────────────────────────────────────────────

  public query ({ caller }) func getScanQuota() : async { #ok : UserTypes.ScanQuota; #err : Text } {
    switch (UsersLib.getScanQuota(profiles, caller)) {
      case null { #err("Profile not found") };
      case (?q) { #ok(q) };
    };
  };

  public shared ({ caller }) func incrementScanCount() : async { #ok : (); #err : Text } {
    if (UsersLib.incrementScanCount(profiles, caller)) {
      #ok(());
    } else {
      let quota = UsersLib.getScanQuota(profiles, caller);
      switch quota {
        case null { #err("Profile not found") };
        case (?q) {
          #err("Scan limit reached. You have used " # q.used.toText() # " of " # q.limit.toText() # " scans on the " # tierToText(q.tier) # " plan.");
        };
      };
    };
  };

  // ── Private helper ────────────────────────────────────────────────────────

  func tierToText(tier : UserTypes.SubscriptionTier) : Text {
    switch (tier) {
      case (#free)       { "Free" };
      case (#starter)    { "Starter" };
      case (#pro)        { "Pro" };
      case (#enterprise) { "Enterprise" };
    };
  };
};
