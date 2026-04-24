// migration.mo — upgrades from the previous canister version.
//
// Changes:
//   Contact      — added `var notes : Text` (default "")
//   DuplicateGroup — added `var folderId : ?Text` (default null)
//
// Old types are defined inline (NOT imported from .old/) per migration conventions.

import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import NewContactTypes "types/contacts";
import NewUserTypes "types/users";

module {
  // ── Inline old types ───────────────────────────────────────────────────────

  type OldAddress = {
    street : Text;
    city : Text;
    state : Text;
    zip : Text;
    country : Text;
  };

  type OldSocialMedia = {
    linkedin : Text;
    twitter : Text;
    facebook : Text;
    instagram : Text;
    other : Text;
  };

  // Old Contact — no `notes` field
  type OldContact = {
    id : Text;
    ownerId : Principal;
    var name : Text;
    var jobTitle : Text;
    var companyName : Text;
    var emails : [Text];
    var phones : [Text];
    var fax : Text;
    var website : Text;
    var address : OldAddress;
    var socialMedia : OldSocialMedia;
    var tags : [Text];
    var customFields : [(Text, Text)];
    var cardImageUrl : Text;
    createdAt : Int;
    var updatedAt : Int;
    var extractedConfidence : Nat;
  };

  type OldDuplicateStatus = {
    #pending;
    #merged;
    #saved;
    #deleted;
  };

  // Old DuplicateGroup — no `folderId` field
  type OldDuplicateGroup = {
    primaryId : Text;
    duplicateIds : [Text];
    similarityScore : Float;
    var status : OldDuplicateStatus;
  };

  type OldOTPMethod = { #sms; #email };

  type OldOTPRecord = {
    phone : Text;
    otpCode : Text;
    expiresAt : Int;
    method : OldOTPMethod;
  };

  type OldSubscriptionTier = { #free; #starter; #pro; #enterprise };

  type OldUserProfile = {
    id : Principal;
    phone : Text;
    var email : ?Text;
    var fullName : Text;
    var company : ?Text;
    var jobTitle : ?Text;
    var bio : ?Text;
    var photoUrl : ?Text;
    var subscriptionTier : OldSubscriptionTier;
    var scanCount : Nat;
    createdAt : Int;
    var updatedAt : Int;
  };

  type OldTag = {
    id : Text;
    ownerId : Principal;
    var name : Text;
    var color : Text;
  };

  type OldShareStatus = { #pending; #accepted; #declined };

  type OldSharedContact = {
    id : Text;
    contactId : Text;
    sharedBy : Principal;
    var sharedWithEmail : Text;
    var status : OldShareStatus;
    sharedAt : Int;
    permission : Text;
  };

  // ── Migration types ────────────────────────────────────────────────────────

  public type OldActor = {
    contacts : List.List<OldContact>;
    tags : List.List<OldTag>;
    shares : List.List<OldSharedContact>;
    duplicateGroups : List.List<OldDuplicateGroup>;
    otpRecords : Map.Map<Text, OldOTPRecord>;
    profiles : Map.Map<Principal, OldUserProfile>;
    verifiedPhones : Map.Map<Principal, Text>;
  };

  public type NewActor = {
    contacts : List.List<NewContactTypes.Contact>;
    tags : List.List<NewContactTypes.Tag>;
    shares : List.List<NewContactTypes.SharedContact>;
    duplicateGroups : List.List<NewUserTypes.DuplicateGroup>;
    otpRecords : Map.Map<Text, NewUserTypes.OTPRecord>;
    profiles : Map.Map<Principal, NewUserTypes.UserProfile>;
    verifiedPhones : Map.Map<Principal, Text>;
  };

  public func run(old : OldActor) : NewActor {
    // Migrate contacts: add default `notes = ""`
    let contacts = old.contacts.map<OldContact, NewContactTypes.Contact>(
      func(c) {
        {
          id = c.id;
          ownerId = c.ownerId;
          var name = c.name;
          var jobTitle = c.jobTitle;
          var companyName = c.companyName;
          var emails = c.emails;
          var phones = c.phones;
          var fax = c.fax;
          var website = c.website;
          var address = c.address;
          var socialMedia = c.socialMedia;
          var tags = c.tags;
          var customFields = c.customFields;
          var notes = "";
          var cardImageUrl = c.cardImageUrl;
          createdAt = c.createdAt;
          var updatedAt = c.updatedAt;
          var extractedConfidence = c.extractedConfidence;
        }
      }
    );

    // Migrate duplicateGroups: add default `folderId = null`
    let duplicateGroups = old.duplicateGroups.map<OldDuplicateGroup, NewUserTypes.DuplicateGroup>(
      func(dg) {
        {
          primaryId = dg.primaryId;
          duplicateIds = dg.duplicateIds;
          similarityScore = dg.similarityScore;
          var status = dg.status;
          var folderId = null;
        }
      }
    );

    {
      contacts;
      tags = old.tags;
      shares = old.shares;
      duplicateGroups;
      otpRecords = old.otpRecords;
      profiles = old.profiles;
      verifiedPhones = old.verifiedPhones;
    };
  };
};
