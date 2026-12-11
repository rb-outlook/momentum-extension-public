# Setup

Do this once if you want live Microsoft 365 data. Demo mode (`newtab.html?demo`) does not need any of it.

## 1. Register an app in Entra

1. Open [portal.azure.com](https://portal.azure.com), then **Microsoft Entra ID**, then **App registrations**, then **New registration**.
2. Name it anything, for example "Momentum new tab".
3. Supported account types: your tenant only, or any organizational directory if you want to use the tenant value `common`.
4. Register. Copy the **Application (client) ID**.

## 2. Redirect URI

1. Load the extension in Edge (see the README) and copy the ID on the extension card.
2. In the app registration, open **Authentication**.
3. Under **Single-page application**, add this URI, including the trailing slash:

```
https://<extension-id>.chromiumapp.org/
```

It must be a Single-page application redirect, not Web or Mobile.

## 3. Permissions

Add these Microsoft Graph **delegated** permissions, then grant admin consent if your tenant requires it:

- `User.Read`
- `Tasks.ReadWrite`
- `Calendars.Read`
- `MailboxSettings.Read`
- `Presence.ReadWrite` (focus timer sets Teams to Do Not Disturb)

`openid`, `profile`, and `offline_access` are requested as well.

## 4. Sign in

1. Open a new tab and choose **Open settings**.
2. Paste the Application (client) ID and your tenant ID.
3. Click **Sign in**.

## 5. Optional photo

1. Create a free app at [unsplash.com/developers](https://unsplash.com/developers).
2. Copy the **Access Key** (not the secret) into Settings.

The extension asks Unsplash about once a day.

## Troubleshooting

| You see | Fix |
| --- | --- |
| `AADSTS50011` (redirect URI mismatch) | The URI must match exactly, under Single-page application |
| `AADSTS65001` or a consent prompt you cannot approve | Grant admin consent for the permissions above |
| Teams status did not change | `Presence.ReadWrite` is missing or not consented |
| Session expired | Click Sign in. This sign-in type lasts about 24 hours; the extension renews it when your Microsoft session allows |
| Weather or photo missing | Check the network, or the Unsplash key. Everything else keeps working |
