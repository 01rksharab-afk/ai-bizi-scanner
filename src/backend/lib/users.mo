import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Text "mo:core/Text";
import UserTypes "../types/users";

module {
  // ── Scan limits per tier ───────────────────────────────────────────────────

  public func scanLimitForTier(tier : UserTypes.SubscriptionTier) : Nat {
    switch tier {
      case (#free)       { 25 };
      case (#starter)    { 200 };
      case (#pro)        { 999999 };
      case (#enterprise) { 999999 };
    };
  };

  // ── Profile projection ─────────────────────────────────────────────────────

  public func toView(p : UserTypes.UserProfile) : UserTypes.UserProfileView {
    {
      id               = p.id;
      phone            = p.phone;
      email            = p.email;
      fullName         = p.fullName;
      company          = p.company;
      jobTitle         = p.jobTitle;
      bio              = p.bio;
      photoUrl         = p.photoUrl;
      subscriptionTier = p.subscriptionTier;
      scanCount        = p.scanCount;
      createdAt        = p.createdAt;
      updatedAt        = p.updatedAt;
    };
  };

  // ── OTP helpers ────────────────────────────────────────────────────────────

  // Generate a 6-digit OTP from phone + timestamp with better entropy.
  // B7 fix: the previous purely-deterministic hash could collide across users
  // at the same nanosecond. We now:
  //   1. Mix phone characters using a prime-multiply hash.
  //   2. Mix the full nanosecond timestamp (not just mod 1_000_000).
  //   3. Apply a second-pass XOR scramble using shifted timestamp bits so two
  //      callers with the same phone hash at the same millisecond still diverge.
  public func generateOTP(phone : Text, now : Int) : Text {
    // Pass 1 — fold phone chars using Nat32 for bitwise XOR/multiply support
    var seed32 : Nat32 = 2166136261; // FNV-1a offset basis
    for (ch in phone.toIter()) {
      let xored : Nat32 = Nat32.bitxor(seed32, ch.toNat32());
      seed32 := xored *% 16777619; // FNV prime, wrapping multiply
    };
    // Pass 2 — fold nanosecond timestamp
    let ts : Nat = Int.abs(now);
    let ts32 : Nat32 = Nat32.fromNat(ts % 4_294_967_295);
    let mixed : Nat32 = Nat32.bitxor(seed32 *% 1664525, ts32 *% 1013904223); // LCG mix
    seed32 := mixed;
    // Pass 3 — further scramble with shifted ts bits
    let shifted32 : Nat32 = Nat32.fromNat((ts / 1_000) % 4_294_967_295);
    seed32 := Nat32.bitxor(seed32, shifted32);
    let code = seed32.toNat() % 1_000_000;
    // Zero-pad to 6 digits
    let s = code.toText();
    let sz = s.size();
    var pad = "";
    var k = 0;
    while (k + sz < 6) { pad #= "0"; k += 1 };
    pad # s;
  };

  public func isOTPExpired(record : UserTypes.OTPRecord, now : Int) : Bool {
    now > record.expiresAt;
  };

  // ── Profile CRUD ───────────────────────────────────────────────────────────

  public func getProfile(
    profiles : Map.Map<Principal, UserTypes.UserProfile>,
    caller   : Principal,
  ) : ?UserTypes.UserProfileView {
    switch (profiles.get(caller)) {
      case (?p) { ?toView(p) };
      case null { null };
    };
  };

  public func createProfile(
    profiles : Map.Map<Principal, UserTypes.UserProfile>,
    caller   : Principal,
    phone    : Text,
    input    : UserTypes.UserProfileInput,
    now      : Int,
  ) : UserTypes.UserProfileView {
    let profile : UserTypes.UserProfile = {
      id                      = caller;
      phone                   = phone;
      var email               = input.email;
      var fullName            = input.fullName;
      var company             = input.company;
      var jobTitle            = input.jobTitle;
      var bio                 = input.bio;
      var photoUrl            = input.photoUrl;
      var subscriptionTier    = #free;
      var scanCount           = 0;
      createdAt               = now;
      var updatedAt           = now;
    };
    profiles.add(caller, profile);
    toView(profile);
  };

  public func updateProfile(
    profiles : Map.Map<Principal, UserTypes.UserProfile>,
    caller   : Principal,
    input    : UserTypes.UserProfileInput,
    now      : Int,
  ) : Bool {
    switch (profiles.get(caller)) {
      case null { false };
      case (?p) {
        p.email    := input.email;
        p.fullName := input.fullName;
        p.company  := input.company;
        p.jobTitle := input.jobTitle;
        p.bio      := input.bio;
        p.photoUrl := input.photoUrl;
        p.updatedAt := now;
        true;
      };
    };
  };

  // ── Scan quota ─────────────────────────────────────────────────────────────

  public func getScanQuota(
    profiles : Map.Map<Principal, UserTypes.UserProfile>,
    caller   : Principal,
  ) : ?UserTypes.ScanQuota {
    switch (profiles.get(caller)) {
      case null { null };
      case (?p) {
        ?{
          used  = p.scanCount;
          limit = scanLimitForTier(p.subscriptionTier);
          tier  = p.subscriptionTier;
        };
      };
    };
  };

  public func incrementScanCount(
    profiles : Map.Map<Principal, UserTypes.UserProfile>,
    caller   : Principal,
  ) : Bool {
    switch (profiles.get(caller)) {
      case null { false };
      case (?p) {
        let limit = scanLimitForTier(p.subscriptionTier);
        // B3 fix: enforce scan limit correctly.
        // Condition: block when scanCount has already reached the limit.
        // scanCount starts at 0; after 'limit' successful increments it equals
        // 'limit' and all further calls are blocked. Users get exactly 'limit' scans.
        // Free plan limit = 25, so scanCount 0..24 → allowed (25 total scans).
        if (p.scanCount >= limit) { false }
        else {
          p.scanCount += 1;
          true;
        };
      };
    };
  };

  // ── Duplicate helpers ──────────────────────────────────────────────────────

  public func dupToView(d : UserTypes.DuplicateGroup) : UserTypes.DuplicateGroupView {
    {
      primaryId       = d.primaryId;
      duplicateIds    = d.duplicateIds;
      similarityScore = d.similarityScore;
      status          = d.status;
      folderId        = d.folderId;
    };
  };

  // Simple similarity: 1.0 if name matches exactly, 0.8 if phone overlaps, 0.7 if email overlaps
  public func similarity(
    nameA : Text, phonesA : [Text], emailsA : [Text],
    nameB : Text, phonesB : [Text], emailsB : [Text],
  ) : Float {
    if (nameA == nameB and nameA != "") {
      return 1.0;
    };
    // Check phone overlap
    for (pa in phonesA.values()) {
      for (pb in phonesB.values()) {
        if (pa == pb and pa != "") { return 0.8 };
      };
    };
    // Check email overlap
    for (ea in emailsA.values()) {
      for (eb in emailsB.values()) {
        if (ea == eb and ea != "") { return 0.7 };
      };
    };
    0.0;
  };
};
