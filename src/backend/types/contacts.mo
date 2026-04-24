module {
  // Address sub-record
  public type Address = {
    street : Text;
    city : Text;
    state : Text;
    zip : Text;
    country : Text;
  };

  // Social media sub-record
  public type SocialMedia = {
    linkedin : Text;
    twitter : Text;
    facebook : Text;
    instagram : Text;
    other : Text;
  };

  // Full contact record (internal, with mutable fields for updates)
  public type Contact = {
    id : Text;
    ownerId : Principal;
    var name : Text;
    var jobTitle : Text;
    var companyName : Text;
    var emails : [Text];
    var phones : [Text];
    var fax : Text;
    var website : Text;
    var address : Address;
    var socialMedia : SocialMedia;
    var tags : [Text];
    var customFields : [(Text, Text)];
    var notes : Text;
    var cardImageUrl : Text;
    createdAt : Int;
    var updatedAt : Int;
    var extractedConfidence : Nat;
  };

  // Shared (immutable) contact for API boundary
  public type ContactView = {
    id : Text;
    ownerId : Principal;
    name : Text;
    jobTitle : Text;
    companyName : Text;
    emails : [Text];
    phones : [Text];
    fax : Text;
    website : Text;
    address : Address;
    socialMedia : SocialMedia;
    tags : [Text];
    customFields : [(Text, Text)];
    notes : Text;
    cardImageUrl : Text;
    createdAt : Int;
    updatedAt : Int;
    extractedConfidence : Nat;
  };

  // Input type for create/update operations
  // tags: array of tag IDs (Text) — must match Tag.id values owned by the caller
  // customFields: arbitrary key-value pairs for additional data
  // notes: free-text notes attached to the contact
  public type ContactInput = {
    name : Text;
    jobTitle : Text;
    companyName : Text;
    emails : [Text];
    phones : [Text];
    fax : Text;
    website : Text;
    address : Address;
    socialMedia : SocialMedia;
    tags : [Text];
    customFields : [(Text, Text)];
    notes : Text;
    cardImageUrl : Text;
    extractedConfidence : Nat;
  };

  // Tag record
  public type Tag = {
    id : Text;
    ownerId : Principal;
    var name : Text;
    var color : Text;
  };

  // Tag view for API boundary
  public type TagView = {
    id : Text;
    ownerId : Principal;
    name : Text;
    color : Text;
  };

  // Share status variant
  public type ShareStatus = {
    #pending;
    #accepted;
    #declined;
  };

  // SharedContact record (internal)
  public type SharedContact = {
    id : Text;
    contactId : Text;
    sharedBy : Principal;
    var sharedWithEmail : Text;
    var status : ShareStatus;
    sharedAt : Int;
    permission : Text;
  };

  // SharedContactView for API boundary
  public type SharedContactView = {
    id : Text;
    contactId : Text;
    sharedBy : Principal;
    sharedWithEmail : Text;
    status : ShareStatus;
    sharedAt : Int;
    permission : Text;
    contact : ?ContactView;
  };

  // Extracted contact from OCR
  public type ExtractedContact = {
    name : Text;
    jobTitle : Text;
    companyName : Text;
    emails : [Text];
    phones : [Text];
    fax : Text;
    website : Text;
    address : Address;
    socialMedia : SocialMedia;
    customFields : [(Text, Text)];
    confidence : Nat;
    rawText : Text;
  };
};
