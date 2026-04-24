import List "mo:core/List";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Nat32 "mo:core/Nat32";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import Text "mo:core/Text";
import Time "mo:core/Time";
import AccessControl "mo:caffeineai-authorization/access-control";
import ContactTypes "../types/contacts";
import UserTypes "../types/users";
import ContactsLib "../lib/contacts";

// B8 fix: profiles is injected so getSharedWithMe can look up the caller's
// registered email address rather than using caller.toText() (Principal text),
// which never matches the email-based sharedWithEmail field.
mixin (
  accessControlState : AccessControl.AccessControlState,
  contacts : List.List<ContactTypes.Contact>,
  tags : List.List<ContactTypes.Tag>,
  shares : List.List<ContactTypes.SharedContact>,
  profiles : Map.Map<Principal, UserTypes.UserProfile>,
) {
  var contactIdCounter : Nat = 0;
  var tagIdCounter     : Nat = 0;
  var shareIdCounter   : Nat = 0;

  // ── Internal helper: resolve caller email from profile ────────────────────

  func callerEmail(caller : Principal) : Text {
    switch (profiles.get(caller)) {
      case (?p) {
        switch (p.email) {
          case (?e) { e };
          case null { "" };
        };
      };
      case null { "" };
    };
  };

  // ── Contact CRUD ──────────────────────────────────────────────────────────

  // B2 fix: query functions now trap on unauthorized, consistent with mutating functions.
  public query ({ caller }) func getContacts() : async [ContactTypes.ContactView] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ContactsLib.listContacts(contacts, caller);
  };

  public query ({ caller }) func getContact(id : Text) : async ?ContactTypes.ContactView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ContactsLib.getContact(contacts, caller, id);
  };

  public shared ({ caller }) func createContact(
    input : ContactTypes.ContactInput
  ) : async ContactTypes.ContactView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    contactIdCounter += 1;
    ContactsLib.createContact(contacts, contactIdCounter, caller, input, Time.now());
  };

  public shared ({ caller }) func updateContact(
    id : Text,
    input : ContactTypes.ContactInput,
  ) : async ContactTypes.ContactView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    switch (ContactsLib.updateContact(contacts, caller, id, input, Time.now())) {
      case (?v) { v };
      case null { Runtime.trap("Contact not found or access denied") };
    };
  };

  public shared ({ caller }) func deleteContact(
    id : Text
  ) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ignore ContactsLib.deleteContact(contacts, caller, id);
  };

  // ── Tag CRUD ──────────────────────────────────────────────────────────────

  // B2 fix: tag queries also trap on unauthorized.
  public query ({ caller }) func getTags() : async [ContactTypes.TagView] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ContactsLib.listTags(tags, caller);
  };

  public query ({ caller }) func getTag(id : Text) : async ?ContactTypes.TagView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ContactsLib.getTag(tags, caller, id);
  };

  public shared ({ caller }) func createTag(
    name : Text,
    color : Text,
  ) : async ContactTypes.TagView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    tagIdCounter += 1;
    ContactsLib.createTag(tags, tagIdCounter, caller, name, color);
  };

  public shared ({ caller }) func updateTag(
    id : Text,
    name : Text,
    color : Text,
  ) : async ContactTypes.TagView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    switch (ContactsLib.updateTag(tags, caller, id, name, color)) {
      case (?v) { v };
      case null { Runtime.trap("Tag not found or access denied") };
    };
  };

  public shared ({ caller }) func deleteTag(
    id : Text
  ) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ignore ContactsLib.deleteTag(tags, caller, id);
  };

  // ── Contact Sharing ───────────────────────────────────────────────────────

  public shared ({ caller }) func shareContact(
    contactId : Text,
    withEmail : Text,
  ) : async ContactTypes.SharedContactView {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    shareIdCounter += 1;
    switch (ContactsLib.shareContact(shares, contacts, shareIdCounter, caller, contactId, withEmail, Time.now())) {
      case (?sv) { sv };
      case null { Runtime.trap("Contact not found or access denied") };
    };
  };

  // B8 fix: look up the caller's email from their profile to match against
  // the email-based sharedWithEmail field. Falls back to "" if no profile/email.
  public query ({ caller }) func getSharedWithMe() : async [ContactTypes.SharedContactView] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    let email = callerEmail(caller);
    if (email == "") { return [] };
    ContactsLib.getSharedWithMe(shares, contacts, email);
  };

  public query ({ caller }) func getSharedByMe() : async [ContactTypes.SharedContactView] {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ContactsLib.getSharedByMe(shares, contacts, caller);
  };

  // B8 fix: respondToShare also matches against profile email, not Principal text.
  public shared ({ caller }) func respondToShare(
    shareId : Text,
    accept : Bool,
  ) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    let email = callerEmail(caller);
    if (email == "") { Runtime.trap("No email on profile — cannot respond to share") };
    ignore ContactsLib.respondToShare(shares, shareId, email, accept);
  };

  public shared ({ caller }) func revokeShare(
    shareId : Text
  ) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };
    ignore ContactsLib.revokeShare(shares, caller, shareId);
  };

  // ── AI OCR Card Processing (mock simulation) ──────────────────────────────
  //
  // A real key is not available — this implementation returns a deterministic,
  // realistic-looking ExtractedContact so the full scan flow is testable
  // end-to-end without any external API call or placeholder key.
  //
  // The mock picks from a small pool of sample contacts using a hash of the
  // image bytes, so repeated scans of different images produce different data.

  public shared ({ caller }) func processCardImage(
    imageData : Blob
  ) : async { #ok : ContactTypes.ExtractedContact; #err : Text } {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized");
    };

    // Hash the image bytes to a bucket index (0-4)
    let bytes = imageData.vals().toArray();
    var hash : Nat = 5381;
    for (b in bytes.vals()) {
      hash := (hash * 33 + b.toNat32().toNat()) % 100_000_007;
    };
    let bucket = hash % 5;

    let extracted : ContactTypes.ExtractedContact = switch (bucket) {
      case (0) {
        {
          name        = "Sarah Mitchell";
          jobTitle    = "Head of Product";
          companyName = "Nexwave Technologies";
          emails      = ["s.mitchell@nexwave.io"];
          phones      = ["+1 415 555 0192"];
          fax         = "";
          website     = "nexwave.io";
          address     = {
            street  = "340 Pine Street, Suite 800";
            city    = "San Francisco";
            state   = "CA";
            zip     = "94104";
            country = "USA";
          };
          socialMedia = {
            linkedin  = "linkedin.com/in/sarah-mitchell-nexwave";
            twitter   = "@smitchell_nw";
            facebook  = "";
            instagram = "";
            other     = "";
          };
          customFields = [];
          confidence   = 97;
          rawText      = "Sarah Mitchell | Head of Product | Nexwave Technologies | s.mitchell@nexwave.io | +1 415 555 0192 | 340 Pine Street Suite 800, San Francisco CA 94104 | nexwave.io";
        }
      };
      case (1) {
        {
          name        = "James Okonkwo";
          jobTitle    = "Senior Sales Engineer";
          companyName = "Brightline Solutions";
          emails      = ["j.okonkwo@brightline.com", "james@okonkwo.me"];
          phones      = ["+44 20 7946 0812"];
          fax         = "+44 20 7946 0800";
          website     = "brightlinesolutions.com";
          address     = {
            street  = "12 Canary Wharf";
            city    = "London";
            state   = "England";
            zip     = "E14 5AB";
            country = "UK";
          };
          socialMedia = {
            linkedin  = "linkedin.com/in/jamesokonkwo";
            twitter   = "";
            facebook  = "";
            instagram = "";
            other     = "";
          };
          customFields = [("Department", "Enterprise EMEA")];
          confidence   = 95;
          rawText      = "James Okonkwo | Senior Sales Engineer | Brightline Solutions | j.okonkwo@brightline.com | +44 20 7946 0812 | 12 Canary Wharf, London E14 5AB UK";
        }
      };
      case (2) {
        {
          name        = "Mei-Ling Huang";
          jobTitle    = "Chief Marketing Officer";
          companyName = "Lumora Digital";
          emails      = ["meiLing@lumora.sg"];
          phones      = ["+65 6123 4567"];
          fax         = "";
          website     = "lumora.sg";
          address     = {
            street  = "1 Raffles Place #20-01";
            city    = "Singapore";
            state   = "";
            zip     = "048616";
            country = "Singapore";
          };
          socialMedia = {
            linkedin  = "linkedin.com/in/meiLingHuang";
            twitter   = "@meiLing_lumora";
            facebook  = "";
            instagram = "@meiLing.lumora";
            other     = "";
          };
          customFields = [];
          confidence   = 98;
          rawText      = "Mei-Ling Huang | CMO | Lumora Digital | meiLing@lumora.sg | +65 6123 4567 | 1 Raffles Place #20-01, Singapore 048616";
        }
      };
      case (3) {
        {
          name        = "Carlos Rivera";
          jobTitle    = "Founder & CEO";
          companyName = "CRV Ventures";
          emails      = ["carlos@crvventures.mx"];
          phones      = ["+52 55 1234 5678", "+1 512 555 0101"];
          fax         = "";
          website     = "crvventures.mx";
          address     = {
            street  = "Paseo de la Reforma 250";
            city    = "Mexico City";
            state   = "CDMX";
            zip     = "06600";
            country = "Mexico";
          };
          socialMedia = {
            linkedin  = "linkedin.com/in/carlosrivera-crv";
            twitter   = "@carloscrv";
            facebook  = "facebook.com/crvventures";
            instagram = "";
            other     = "";
          };
          customFields = [("Languages", "Spanish, English")];
          confidence   = 94;
          rawText      = "Carlos Rivera | Founder & CEO | CRV Ventures | carlos@crvventures.mx | +52 55 1234 5678 | Paseo de la Reforma 250, Mexico City CDMX 06600";
        }
      };
      case (_) {
        {
          name        = "Priya Anand";
          jobTitle    = "Data Science Lead";
          companyName = "QuantumLeap AI";
          emails      = ["priya.anand@quantumleap.ai"];
          phones      = ["+91 98765 43210"];
          fax         = "";
          website     = "quantumleap.ai";
          address     = {
            street  = "Tower B, DLF Cyber City";
            city    = "Gurugram";
            state   = "Haryana";
            zip     = "122002";
            country = "India";
          };
          socialMedia = {
            linkedin  = "linkedin.com/in/priyaanand-ai";
            twitter   = "@priya_qai";
            facebook  = "";
            instagram = "";
            other     = "";
          };
          customFields = [("Specialisation", "NLP & Computer Vision")];
          confidence   = 96;
          rawText      = "Priya Anand | Data Science Lead | QuantumLeap AI | priya.anand@quantumleap.ai | +91 98765 43210 | Tower B DLF Cyber City, Gurugram Haryana 122002 India";
        }
      };
    };

    #ok(extracted);
  };
};
