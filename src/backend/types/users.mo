module {
  // Subscription tier variant
  public type SubscriptionTier = {
    #free;
    #starter;
    #pro;
    #enterprise;
  };

  // OTP delivery method
  public type OTPMethod = {
    #sms;
    #email;
  };

  // OTP record stored by phone number key
  public type OTPRecord = {
    phone    : Text;
    otpCode  : Text;
    expiresAt : Int;
    method   : OTPMethod;
  };

  // Internal user profile (mutable fields for updates)
  public type UserProfile = {
    id       : Principal;
    phone    : Text;
    var email      : ?Text;
    var fullName   : Text;
    var company    : ?Text;
    var jobTitle   : ?Text;
    var bio        : ?Text;
    var photoUrl   : ?Text;
    var subscriptionTier : SubscriptionTier;
    var scanCount  : Nat;
    createdAt : Int;
    var updatedAt : Int;
  };

  // Shared view for API boundary (no mutable fields, no var)
  public type UserProfileView = {
    id       : Principal;
    phone    : Text;
    email    : ?Text;
    fullName : Text;
    company  : ?Text;
    jobTitle : ?Text;
    bio      : ?Text;
    photoUrl : ?Text;
    subscriptionTier : SubscriptionTier;
    scanCount : Nat;
    createdAt : Int;
    updatedAt : Int;
  };

  // Input for profile creation/update
  public type UserProfileInput = {
    email    : ?Text;
    fullName : Text;
    company  : ?Text;
    jobTitle : ?Text;
    bio      : ?Text;
    photoUrl : ?Text;
  };

  // Scan quota info
  public type ScanQuota = {
    used  : Nat;
    limit : Nat;
    tier  : SubscriptionTier;
  };

  // Duplicate detection status
  public type DuplicateStatus = {
    #pending;
    #merged;
    #saved;
    #deleted;
  };

  // Duplicate group: one primary contact with a list of duplicates
  public type DuplicateGroup = {
    primaryId       : Text;
    duplicateIds    : [Text];
    similarityScore : Float;
    var status      : DuplicateStatus;
    var folderId    : ?Text;  // B6 fix: folder the duplicate was saved into, if any
  };

  // Shared view of DuplicateGroup
  public type DuplicateGroupView = {
    primaryId       : Text;
    duplicateIds    : [Text];
    similarityScore : Float;
    status          : DuplicateStatus;
    folderId        : ?Text;
  };

  // Duplicate folder (for saved copies)
  public type DuplicateFolder = {
    id    : Text;
    name  : Text;
    count : Nat;
  };
};
