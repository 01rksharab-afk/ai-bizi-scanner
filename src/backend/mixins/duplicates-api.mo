import List "mo:core/List";
import ContactTypes "../types/contacts";
import UserTypes "../types/users";
import UsersLib "../lib/users";

mixin (
  contacts        : List.List<ContactTypes.Contact>,
  duplicateGroups : List.List<UserTypes.DuplicateGroup>,
) {
  var dupIdCounter : Nat = 0;

  // ── Detect duplicates for the calling user ────────────────────────────────

  public shared ({ caller }) func detectDuplicates() : async { #ok : [UserTypes.DuplicateGroupView]; #err : Text } {
    let mine = contacts.filter(func(c) { c.ownerId == caller }).toArray();
    let n = mine.size();
    if (n < 2) { return #ok([]) };

    // Clear old pending groups for this user — remove groups whose primaryId
    // belongs to a contact owned by caller
    let myIds = mine.map(func(c : ContactTypes.Contact) : Text { c.id });
    let kept = duplicateGroups.filter(func(g) {
      switch (myIds.find(func(id) { id == g.primaryId })) {
        case null { true }; // not owned by caller — keep
        case (?_) { false }; // owned by caller — discard (will re-detect)
      };
    });
    duplicateGroups.clear();
    duplicateGroups.append(kept);

    // Compare all pairs and group by primary (first seen)
    let processedPrimaries = List.empty<Text>();
    let newGroups = List.empty<UserTypes.DuplicateGroup>();

    var i = 0;
    while (i < n) {
      let a = mine[i];
      if (processedPrimaries.find(func(id) { id == a.id }) == null) {
        let dupIds = List.empty<Text>();
        var maxScore : Float = 0.0;
        var j = i + 1;
        while (j < n) {
          let b = mine[j];
          let score = UsersLib.similarity(
            a.name, a.phones, a.emails,
            b.name, b.phones, b.emails,
          );
          if (score >= 0.7) {
            dupIds.add(b.id);
            processedPrimaries.add(b.id);
            if (score > maxScore) { maxScore := score };
          };
          j += 1;
        };
        if (dupIds.size() > 0) {
          dupIdCounter += 1;
          let group : UserTypes.DuplicateGroup = {
            primaryId       = a.id;
            duplicateIds    = dupIds.toArray();
            similarityScore = maxScore;
            var status      = #pending;
            var folderId    = null;
          };
          newGroups.add(group);
          duplicateGroups.add(group);
        };
      };
      i += 1;
    };

    #ok(newGroups.map<UserTypes.DuplicateGroup, UserTypes.DuplicateGroupView>(func(g) {
      UsersLib.dupToView(g)
    }).toArray());
  };

  // ── Save a duplicate as a copy (optionally into a named folder) ───────────
  // B6 fix: _folderId is now stored on the duplicate group record so it can
  // be retrieved later (e.g., to display saved copies organised by folder).

  public shared ({ caller }) func saveDuplicateCopy(
    duplicateId : Text,
    folderId    : ?Text,
  ) : async { #ok : (); #err : Text } {
    // Find a group containing this duplicateId and owned by caller
    let group = duplicateGroups.find(func(g) {
      switch (contacts.find(func(c) { c.id == g.primaryId and c.ownerId == caller })) {
        case null { false };
        case (?_) {
          g.duplicateIds.find(func(id) { id == duplicateId }) != null;
        };
      };
    });
    switch (group) {
      case null { #err("Duplicate not found or access denied") };
      case (?g) {
        g.status   := #saved;
        g.folderId := folderId;  // store the folder reference
        #ok(());
      };
    };
  };

  // ── Delete a duplicate contact ────────────────────────────────────────────

  public shared ({ caller }) func deleteDuplicate(
    duplicateId : Text,
  ) : async { #ok : (); #err : Text } {
    // Verify caller owns a contact in the group
    let group = duplicateGroups.find(func(g) {
      switch (contacts.find(func(c) { c.id == g.primaryId and c.ownerId == caller })) {
        case null { false };
        case (?_) {
          g.duplicateIds.find(func(id) { id == duplicateId }) != null;
        };
      };
    });
    switch (group) {
      case null { #err("Duplicate not found or access denied") };
      case (?g) {
        // Remove the contact from contacts list
        let before = contacts.size();
        let kept = contacts.filter(func(c) {
          not (c.id == duplicateId and c.ownerId == caller)
        });
        contacts.clear();
        contacts.append(kept);
        if (contacts.size() < before) {
          g.status := #deleted;
          #ok(());
        } else {
          #err("Contact not found");
        };
      };
    };
  };

  // ── List duplicate folders ────────────────────────────────────────────────

  public query ({ caller }) func getDuplicateFolders() : async { #ok : [UserTypes.DuplicateFolder]; #err : Text } {
    // Return one synthetic folder per duplicate status group for this user
    var savedCount : Nat = 0;
    var pendingCount : Nat = 0;

    duplicateGroups.forEach(func(g) {
      switch (contacts.find(func(c) { c.id == g.primaryId and c.ownerId == caller })) {
        case null { /* not owned by caller */ };
        case (?_) {
          switch (g.status) {
            case (#saved)   { savedCount += 1 };
            case (#pending) { pendingCount += 1 };
            case (_)        { /* merged/deleted — skip */ };
          };
        };
      };
    });

    let folders = List.empty<UserTypes.DuplicateFolder>();
    if (pendingCount > 0) {
      folders.add({ id = "pending"; name = "Pending Review"; count = pendingCount });
    };
    if (savedCount > 0) {
      folders.add({ id = "saved"; name = "Saved Copies"; count = savedCount });
    };
    #ok(folders.toArray());
  };
};
