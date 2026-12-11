// Defaults for every setting. Saved settings (chrome.storage.sync) are merged over these.
// Nothing here is secret: the Client ID is public by design for browser apps, and real
// protection is the Entra redirect URI + "Assignment required" on the enterprise app.

export const DEFAULT_SETTINGS = {
  clientId: "",                  // Entra Application (client) ID. Paste yours in Settings.
  tenantId: "",                  // Tenant ID or domain, or "common" for a multi-tenant app.
  unsplashKey: "",               // Unsplash access key (free developer app). Optional.
  photoQuery: "landscape nature",
  displayName: "",               // overrides the first name from Microsoft 365
  clock24: false,
  balanceMode: true,             // hide work widgets outside Outlook working hours
  taskListIds: [],               // empty = your default To Do list
  tasksShown: 3,                 // tasks on the "Top tasks" card
  masterListUrl: "",             // optional: link "+N more" to another task page
  focusMinutes: 25,
  teamsDnd: true,                // set Teams to Do Not Disturb while the focus timer runs
  location: { name: "Sample City", lat: 40.0, lon: -100.0, tz: "America/Chicago" },
  worldClocks: [
    { name: "New York", tz: "America/New_York" },
    { name: "London", tz: "Europe/London" },
  ],
};

export const DEFAULT_LINKS = [
  { name: "Outlook", url: "https://outlook.office.com/mail/" },
  { name: "Calendar", url: "https://outlook.office.com/calendar/" },
  { name: "Teams", url: "https://teams.microsoft.com/" },
  { name: "To Do", url: "https://to-do.office.com/tasks/" },
  { name: "OneDrive", url: "https://www.office.com/launch/onedrive" },
];

// Delegated Microsoft Graph permissions. Every one must be added to the app registration
// and admin-consented (see SETUP.md).
export const SCOPES = [
  "openid", "profile", "offline_access",
  "User.Read",
  "Tasks.ReadWrite",
  "Calendars.Read",
  "MailboxSettings.Read",
  "Presence.ReadWrite",
];

export const GRAPH = "https://graph.microsoft.com/v1.0";

// How long cached data is considered fresh before a background refresh.
export const TTL = {
  profile: 24 * 3600e3,
  tasks: 3 * 60e3,
  lists: 3600e3,
  calendar: 5 * 60e3,
  workingHours: 24 * 3600e3,
  weather: 30 * 60e3,
};
