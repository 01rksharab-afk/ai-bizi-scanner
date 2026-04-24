import List "mo:core/List";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import AccessControl "mo:caffeineai-authorization/access-control";
import MixinAuthorization "mo:caffeineai-authorization/MixinAuthorization";
import ContactTypes "types/contacts";
import UserTypes "types/users";
import ContactsApi "mixins/contacts-api";
import UsersApi "mixins/users-api";
import DuplicatesApi "mixins/duplicates-api";
import Migration "migration";

(with migration = Migration.run)
actor {
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  // ── User profiles / OTP ───────────────────────────────────────────────────
  // Declared first so profiles is available when ContactsApi is included
  // (B8 fix: ContactsApi needs profiles to resolve caller email for sharing).
  let otpRecords     = Map.empty<Text, UserTypes.OTPRecord>();
  let profiles       = Map.empty<Principal, UserTypes.UserProfile>();
  let verifiedPhones = Map.empty<Principal, Text>();

  include UsersApi(
    otpRecords,
    profiles,
    verifiedPhones,
  );

  // ── Contacts / tags / shares ──────────────────────────────────────────────
  let contacts = List.empty<ContactTypes.Contact>();
  let tags     = List.empty<ContactTypes.Tag>();
  let shares   = List.empty<ContactTypes.SharedContact>();

  include ContactsApi(
    accessControlState,
    contacts,
    tags,
    shares,
    profiles,
  );

  // ── Duplicate detection ───────────────────────────────────────────────────
  let duplicateGroups = List.empty<UserTypes.DuplicateGroup>();

  include DuplicatesApi(
    contacts,
    duplicateGroups,
  );
};
