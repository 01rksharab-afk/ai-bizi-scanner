import List "mo:core/List";
import Types "../types/contacts";

module {
  // ── Projection helpers ────────────────────────────────────────────────────

  public func toView(c : Types.Contact) : Types.ContactView {
    {
      id               = c.id;
      ownerId          = c.ownerId;
      name             = c.name;
      jobTitle         = c.jobTitle;
      companyName      = c.companyName;
      emails           = c.emails;
      phones           = c.phones;
      fax              = c.fax;
      website          = c.website;
      address          = c.address;
      socialMedia      = c.socialMedia;
      tags             = c.tags;
      customFields     = c.customFields;
      notes            = c.notes;
      cardImageUrl     = c.cardImageUrl;
      createdAt        = c.createdAt;
      updatedAt        = c.updatedAt;
      extractedConfidence = c.extractedConfidence;
    };
  };

  public func tagToView(t : Types.Tag) : Types.TagView {
    { id = t.id; ownerId = t.ownerId; name = t.name; color = t.color };
  };

  public func shareToView(
    s : Types.SharedContact,
    contact : ?Types.ContactView,
  ) : Types.SharedContactView {
    {
      id              = s.id;
      contactId       = s.contactId;
      sharedBy        = s.sharedBy;
      sharedWithEmail = s.sharedWithEmail;
      status          = s.status;
      sharedAt        = s.sharedAt;
      permission      = s.permission;
      contact         = contact;
    };
  };

  // ── Contact CRUD ──────────────────────────────────────────────────────────

  public func listContacts(
    contacts : List.List<Types.Contact>,
    owner : Principal,
  ) : [Types.ContactView] {
    contacts
      .filter(func(c) { c.ownerId == owner })
      .map<Types.Contact, Types.ContactView>(func(c) { toView(c) })
      .toArray();
  };

  public func getContact(
    contacts : List.List<Types.Contact>,
    owner : Principal,
    id : Text,
  ) : ?Types.ContactView {
    switch (contacts.find(func(c) { c.id == id and c.ownerId == owner })) {
      case (?c) { ?toView(c) };
      case null { null };
    };
  };

  public func createContact(
    contacts : List.List<Types.Contact>,
    idCounter : Nat,
    owner : Principal,
    input : Types.ContactInput,
    now : Int,
  ) : Types.ContactView {
    let contact : Types.Contact = {
      id               = idCounter.toText();
      ownerId          = owner;
      var name         = input.name;
      var jobTitle     = input.jobTitle;
      var companyName  = input.companyName;
      var emails       = input.emails;
      var phones       = input.phones;
      var fax          = input.fax;
      var website      = input.website;
      var address      = input.address;
      var socialMedia  = input.socialMedia;
      var tags         = input.tags;
      var customFields = input.customFields;
      var notes        = input.notes;
      var cardImageUrl = input.cardImageUrl;
      createdAt        = now;
      var updatedAt    = now;
      var extractedConfidence = input.extractedConfidence;
    };
    contacts.add(contact);
    toView(contact);
  };

  public func updateContact(
    contacts : List.List<Types.Contact>,
    owner : Principal,
    id : Text,
    input : Types.ContactInput,
    now : Int,
  ) : ?Types.ContactView {
    switch (contacts.find(func(c) { c.id == id and c.ownerId == owner })) {
      case (?c) {
        c.name              := input.name;
        c.jobTitle          := input.jobTitle;
        c.companyName       := input.companyName;
        c.emails            := input.emails;
        c.phones            := input.phones;
        c.fax               := input.fax;
        c.website           := input.website;
        c.address           := input.address;
        c.socialMedia       := input.socialMedia;
        c.tags              := input.tags;
        c.customFields      := input.customFields;
        c.notes             := input.notes;
        c.cardImageUrl      := input.cardImageUrl;
        c.updatedAt         := now;
        c.extractedConfidence := input.extractedConfidence;
        ?toView(c);
      };
      case null { null };
    };
  };

  public func deleteContact(
    contacts : List.List<Types.Contact>,
    owner : Principal,
    id : Text,
  ) : Bool {
    let before = contacts.size();
    let kept = contacts.filter(func(c) { not (c.id == id and c.ownerId == owner) });
    contacts.clear();
    contacts.append(kept);
    contacts.size() < before;
  };

  // ── Tag CRUD ──────────────────────────────────────────────────────────────

  public func listTags(
    tags : List.List<Types.Tag>,
    owner : Principal,
  ) : [Types.TagView] {
    tags
      .filter(func(t) { t.ownerId == owner })
      .map<Types.Tag, Types.TagView>(func(t) { tagToView(t) })
      .toArray();
  };

  public func createTag(
    tags : List.List<Types.Tag>,
    idCounter : Nat,
    owner : Principal,
    name : Text,
    color : Text,
  ) : Types.TagView {
    let tag : Types.Tag = {
      id           = idCounter.toText();
      ownerId      = owner;
      var name     = name;
      var color    = color;
    };
    tags.add(tag);
    tagToView(tag);
  };

  public func getTag(
    tags : List.List<Types.Tag>,
    owner : Principal,
    id : Text,
  ) : ?Types.TagView {
    switch (tags.find(func(t) { t.id == id and t.ownerId == owner })) {
      case (?t) { ?tagToView(t) };
      case null { null };
    };
  };

  public func updateTag(
    tags : List.List<Types.Tag>,
    owner : Principal,
    id : Text,
    name : Text,
    color : Text,
  ) : ?Types.TagView {
    switch (tags.find(func(t) { t.id == id and t.ownerId == owner })) {
      case null { null };
      case (?t) {
        t.name  := name;
        t.color := color;
        ?tagToView(t);
      };
    };
  };

  public func deleteTag(
    tags : List.List<Types.Tag>,
    owner : Principal,
    id : Text,
  ) : Bool {
    let before = tags.size();
    let kept = tags.filter(func(t) { not (t.id == id and t.ownerId == owner) });
    tags.clear();
    tags.append(kept);
    tags.size() < before;
  };

  // ── Sharing ───────────────────────────────────────────────────────────────

  public func shareContact(
    shares : List.List<Types.SharedContact>,
    contacts : List.List<Types.Contact>,
    idCounter : Nat,
    caller : Principal,
    contactId : Text,
    withEmail : Text,
    now : Int,
  ) : ?Types.SharedContactView {
    // Verify caller owns the contact
    switch (contacts.find(func(c) { c.id == contactId and c.ownerId == caller })) {
      case null { null };
      case (?c) {
        let share : Types.SharedContact = {
          id                  = idCounter.toText();
          contactId           = contactId;
          sharedBy            = caller;
          var sharedWithEmail = withEmail;
          var status          = #pending;
          sharedAt            = now;
          permission          = "view";
        };
        shares.add(share);
        ?shareToView(share, ?toView(c));
      };
    };
  };

  public func getSharedWithMe(
    shares : List.List<Types.SharedContact>,
    contacts : List.List<Types.Contact>,
    callerEmail : Text,
  ) : [Types.SharedContactView] {
    shares
      .filter(func(s) { s.sharedWithEmail == callerEmail })
      .map<Types.SharedContact, Types.SharedContactView>(func(s) {
        let contact = switch (contacts.find(func(c) { c.id == s.contactId })) {
          case (?c) { ?toView(c) };
          case null { null };
        };
        shareToView(s, contact);
      })
      .toArray();
  };

  public func getSharedByMe(
    shares : List.List<Types.SharedContact>,
    contacts : List.List<Types.Contact>,
    caller : Principal,
  ) : [Types.SharedContactView] {
    shares
      .filter(func(s) { s.sharedBy == caller })
      .map<Types.SharedContact, Types.SharedContactView>(func(s) {
        let contact = switch (contacts.find(func(c) { c.id == s.contactId })) {
          case (?c) { ?toView(c) };
          case null { null };
        };
        shareToView(s, contact);
      })
      .toArray();
  };

  public func respondToShare(
    shares : List.List<Types.SharedContact>,
    shareId : Text,
    callerEmail : Text,
    accept : Bool,
  ) : Bool {
    switch (shares.find(func(s) { s.id == shareId and s.sharedWithEmail == callerEmail })) {
      case null { false };
      case (?s) {
        s.status := if (accept) #accepted else #declined;
        true;
      };
    };
  };

  public func revokeShare(
    shares : List.List<Types.SharedContact>,
    caller : Principal,
    shareId : Text,
  ) : Bool {
    let before = shares.size();
    let kept = shares.filter(func(s) { not (s.id == shareId and s.sharedBy == caller) });
    shares.clear();
    shares.append(kept);
    shares.size() < before;
  };
};
