# MediPass ClearPass

A digital clinic pre-clearance and appointment system for campus (Progressive Web App).
Students upload their medical clearance documents, track verification, and book a clinic slot.
Clinic staff review documents that the automatic check cannot decide.

- **Live app (PWA):** https://srisss1.github.io/MediPass_Final/
- **Repository:** https://github.com/srisss1/MediPass_Final
- **Course:** Application Development & Emerging Technologies, Section BSIT 302-WMT
- **Version:** service worker cache `medipass-shell-v7` (December 2026)

## Features

| Feature | What it does |
|---|---|
| Login and roles | Auth0 login. Staff accounts have the `clinic_admin` role, checked by the backend on every admin request. |
| Document upload | Five required documents (medical certificate, vaccination card, blood test result, chest X-ray, dental certificate). Each is checked automatically. |
| Clearance tracking | Progress tracker with a clear status per document (approved, rejected with reason, under review). |
| Staff review queue | Staff approve or reject documents the automatic check could not confirm, with a reason. |
| Appointment booking | Unlocks after all documents are approved. Students book and cancel a clinic slot. |
| Voice input | "Speak" button on the health-notes card (Web Speech API). Clear messages for denied microphone, no speech, offline and unsupported browsers. |
| Campus health advisory | Live weather advisory (Open-Meteo, no key). Extra feature, not one of the two approved APIs. |
| Installable and offline | Web app manifest and service worker. The app shell opens offline. |

## APIs and access methods

| API | Use | Access method |
|---|---|---|
| Google Cloud Vision (OCR) | Reads uploaded documents and decides accepted, rejected or needs review | OAuth 2.0 with a service account. The backend signs a JWT and sends a bearer token. |
| Twilio Programmable SMS | Texts the student the verification result | HTTP Basic authentication (Account SID and Auth Token) |

The browser never calls these APIs directly and never holds their credentials. All secrets live in a Cloudflare Worker (`backend/worker.js`).

**Twilio status in this deployment:** the SMS code is implemented in the backend, but the Twilio account is not configured here, because Twilio trial accounts were not available in the Philippines. Uploads still return their verification result; the SMS step is skipped or fails without stopping the upload. See the technical documentation for details.

## Architecture

```
Browser (PWA on GitHub Pages)  ->  Cloudflare Worker  ->  Google Cloud Vision
        |                               |             ->  Twilio
        +--> Auth0 (PKCE login)         +--> Cloudflare KV (review queue: metadata only)
```

The Worker verifies every Auth0 access token (signature, issuer, audience, expiry). Uploaded files are never stored, only the document name, result, reason and the student's email.

## How to install the app

Open the live URL once while online so the app can cache itself.

**Windows or Mac (Chrome or Edge)**
1. Click the install icon at the right end of the address bar, then **Install**.
2. Or: Chrome menu, **Cast, save, and share**, **Install page as app**. Edge menu, **Apps**, **Install this site as an app**.
3. Expected result: MediPass opens in its own window and gets an icon in the Start menu or Dock.

**Android (Chrome)**
1. Menu (three dots), **Install app** (or **Add to Home screen**), **Install**.
2. Expected result: a MediPass icon appears on the home screen.

**iPhone or iPad (Safari)**
1. Tap **Share**, **Add to Home Screen**, **Add**.
2. Expected result: a MediPass icon on the home screen.

**If no install option appears:** you are in a private window, the app is already installed, you opened it inside another app's browser (open it in Chrome or Safari instead), or it is the first visit (reload once). Firefox on desktop may not offer installation.

## How to test: online

Test accounts (a student and a clinic-staff account) are listed in the submission PDF. Do not use real personal data.

1. Open the live URL and click **Log in**. Log in as the student.
2. On **Documents**, upload a clear JPG or PDF of a required document. Expected: a result (accepted, rejected with a reason, or under review).
3. Upload a wrong or blurry file. Expected: rejected with a reason, or sent to staff review.
4. Log out. Log in as the staff account (use a private window). Open the **Admin** tab and approve or reject a queued document with a reason.
5. Log back in as the student and tap **Check for updates**. Expected: the staff decision appears.
6. After all five documents are approved, open **Book** and book then cancel a slot.
7. On the dashboard, tap **Speak** and say a note. Allow the microphone when asked.

## How to test: offline

1. Complete the install steps (or at least visit the app once online).
2. Turn on airplane mode, or in DevTools open **Network** and set throttling to **Offline**.
3. Reload the app. Expected: it still opens, the status pill shows **Offline**, and a banner explains what is limited.
4. Browse the screens you already loaded. The cached app shell and your last saved data still work.
5. Try an upload or voice input. Expected: a clear message that these need the internet.
6. Turn the network back on. Expected: the pill returns to **Online**.

**Needs internet:** login, automatic document verification, the staff review queue, voice recognition, the weather advisory.
**Works offline:** opening the app, the app shell and screens, data already saved on the device.

## Security and privacy

- HTTPS only (GitHub Pages and Cloudflare Workers).
- Auth0 PKCE login, with no client secret in the browser.
- Admin role enforced on the server, not the browser (a student calling an admin endpoint gets 403).
- API secrets stored as Cloudflare secrets and never committed to the repository.
- Input validation on file type, file size, document type and phone number. Strict Content Security Policy.
- Uploaded files are not stored. "Delete all my data" removes the on-device data and the server records.

## Known limitations

- Staff see the document name and OCR result, not the uploaded file itself.
- Bookings and notes are stored on each device, not in a shared database.
- Twilio SMS is not active in this deployment (see above).
- Plain HTML/JavaScript and Cloudflare Worker stack instead of the React, Node and MySQL stack in the proposal.
- Key storage in Cloudflare KV is not a replacement for a production medical-records system.

## Repository structure

```
index.html, app.js, auth.js, config.js   Front end
sw.js, manifest.webmanifest, icons/      PWA files
backend/worker.js                        Cloudflare Worker (APIs, auth, review queue)
backend/README.md                        Backend deployment and secrets guide
```
