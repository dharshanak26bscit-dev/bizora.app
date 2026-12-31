# BIZORA Prompts

## Prompt 1 — BIZORA Logo
> create a bizora logo-design a unique ,modern BIZORA logo combining a neighbourhood symbol,connected people and a communication icon.use attractive blue,white and teal colours

### Generated Outputs
- `bizora-logo.svg` — Scalable vector logo combining a blue speech bubble, three teal connected people linked by an arc, and two overlapping white neighbourhood houses above the uppercase `BIZORA` wordmark.
- `bizora-logo-concept-1.jpg` — Generated raster concept with teal-filled figures and `BiZORA` wordmark.
- `bizora-logo-concept-2.jpg` — Generated raster concept with white silhouettes and uppercase `BIZORA` wordmark featuring a teal hub dot inside the `O`.

## Prompt 2 — Professional Dashboard
> create a professional dashboard with requestcounts,pending issues,completed requets and quick -aces button. after each prompt ,the prompt should be oushed and commited to my repo. at last after the app creation ,totally 40 commits should be there,41st commit should be the apk

### Outputs
- `index.html` — Responsive dashboard layout with BIZORA branding, sidebar/mobile bottom nav, KPI summary cards, quick-access toolbar, analytics charts, pending issues queue, completed requests feed, modals, and secondary views.
- `styles.css` — Modern blue/white/teal theme matching the BIZORA logo, mobile-first responsive grid, hover/transition polish, and APK/WebView-ready layout.
- `app.js` — Client-side state persisted in `localStorage` with live request counts, pending/in-progress/completed workflows, search/filter chips, SVG bar & donut charts, quick-access modals, notifications, and CSV export.

## Prompt 3 — Resident & Administrator Registration/Login
> create a registrationand login page for residents and administrators with separate user roles.

### Outputs
- `auth.html`, `auth.css`, `auth.js` — Dedicated split-screen Sign In & Registration portal with Resident vs Administrator role switcher, role-specific registration fields (Block/Apartment for residents, Department + `BIZORA-ADMIN` invite code for administrators), password show/hide & strength meter, demo accounts (`ananya@bizora.app` / `admin@bizora.app`), and `localStorage`/`sessionStorage` session persistence.
- `index.html`, `styles.css`, `app.js` — Integrated role-based access control: personalized sidebar profile & role badge, Sign In / Sign Out switching, and admin-only permissions for ticket resolution, alert publishing, and CSV export.

## Prompt 4 — Issue / Request Form with Photo Upload
> prompt 4:create a request form with issue tittle description ,location,category and photo upload.

### Outputs
- `request.html`, `request.css`, `request.js` — Dedicated request submission page featuring Issue Title, visual Category cards (`Maintenance`, `Utilities`, `Security`, `Cleanliness`, `Parking`, `Community`), Block + Specific Location, Priority, Description with live character counters, drag-and-drop & mobile camera Photo Upload (up to 3 images, auto-compressed via Canvas), live Ticket Preview card, and instant confirmation modal saving directly to `localStorage`.
- `index.html`, `styles.css`, `app.js` — Added sidebar link to `request.html`, upgraded quick-create modal with photo upload, and added clickable photo thumbnail strips with lightbox preview on dashboard issue cards.

## Prompt 5 — All Community Requests with Search, Filter & Status Options
> prompt 5:display all community requests with search ,filter andstatus options

### Outputs
- `requests.html`, `requests.css`, `requests.js` — Dedicated All Community Requests explorer with live status summary pills, real-time search, multi-facet filters (Status, Category, Priority, Sort order), Table vs Card Grid layout toggle, inline RBAC-aware status dropdowns (`Pending` / `In Progress` / `Completed`), and request detail modal with attached photo gallery.
- `index.html`, `styles.css`, `app.js` — Upgraded dashboard All Requests tab with Category & Priority dropdown filters, inline status selector dropdowns, and direct link to `requests.html`.

## Prompt 6 — Centralized Messaging Hub
> prompt 6: create a centralized messaging section connecting residentsand administrators.

### Outputs
- `messages.html`, `messages.css`, `messages.js` — Dedicated centralized messaging hub with searchable conversation list (`All` / `Direct` / `Groups` / `Unread`), New Conversation modal (optional linked ticket ID), distinct Resident vs Administrator chat bubbles, role-aware quick reply chips, compressed photo attachments, and mobile-responsive thread/chat view persisted in `localStorage`.
- `index.html`, `app.js` — Synced live unread count badge and recent threads from `bizora_messages_v1` with direct link to `messages.html`.

## Prompt 7 — Notifications for Requests Waiting on Admin Response
> prompt 7:send notification for requests waiting for administrator responses.

### Outputs
- `notifications.html`, `notifications.css`, `notifications.js` — Dedicated Notification Center that automatically detects pending requests awaiting administrator response, calculates wait duration & urgency, dispatches individual or bulk admin reminder notifications (plus optional Browser Web Notification API alerts), provides admin `Acknowledge` actions, filterable alert feed, and configurable auto-reminder rules in `localStorage`.
- `index.html`, `styles.css`, `app.js` — Added waiting-for-admin alert banner with 1-click `Notify Admin` button, live sidebar `Alerts` badge (`#navAlertBadge`), notification dropdown footer link to `notifications.html`, and auto-clearing `adminResponded` tracking when admins start or resolve tickets.

## Prompt 8 — Community Request Board
> prompt 8:community request board-allow residents to view and support existing neighbourhood requests.

### Outputs
- `board.html`, `board.css`, `board.js` — Interactive Community Request Board where residents can browse existing requests, **Support / Upvote** shared concerns with live avatar stacks & counts, filter by category / `Supported by me`, sort by `Most Supported` / `Newest` / `Urgent`, view attached photos in a lightbox, share tickets, and post neighbor comments synced in `localStorage`.
- `index.html` — Added **Community Board** navigation link in the sidebar pointing to `board.html`.

## Prompt 9 — Request Tracking with Unique ID & Process Timeline
> prompt 9:request trackin:generate a unique ID for every request and display it process.

### Outputs
- `track.html`, `track.css`, `track.js` — Dedicated Request Tracker with ID/tracking-code lookup (`?id=BZ-101` deep-link support), copyable unique tracking code (`TRK-2026-<num>-<hash>`), animated 4-stage process stepper (`Submitted` → `Acknowledged` → `In Progress` → `Completed`), chronological activity timeline, attached photo previews, admin stage-advance controls, and mini-grid of all tracked requests.
- `request.html`, `request.js`, `app.js`, `index.html` — Auto-generates unique tracking codes + initial timeline entries on every new request, links straight to `track.html?id=<ID>` on submission, and adds a **Track Request** link in the dashboard sidebar.

## Prompt 10 — Issue Categories (Road Access, Pedestrian Paths, Public Facilities & Transportation)
> prompt 10 issue categories:create categoriesforroad access,pedestrian paths,public facilitiies and transformation.

### Outputs
- `categories.html`, `categories.css`, `categories.js` — Dedicated Issue Categories hub spotlighting **Road Access**, **Pedestrian Paths**, **Public Facilities**, and **Transportation** (mobility & transformation) with live request/open counts, pre-seeded civic sample tickets, click-to-filter request list, and pre-filled `+ Report in Category` links.
- `index.html`, `request.html`, `request.js`, `requests.html`, `board.html` — Added all four core civic/mobility categories across dropdown filters, category cards, community board chips, and sidebar navigation, plus `?category=` pre-selection support in `request.js`.

## Prompt 11 — Administrator Management Console
> prompt 11:create an administrators and to review ,assign and manage community requests.

### Outputs
- `admin.html`, `admin.css`, `admin.js` — Dedicated Administrator Console with an Administrators Team roster (`+ Add Administrator`), live workload counters, click-to-filter by assignee, inline **Assign Admin** & **Status** dropdowns, bulk assign / bulk complete actions, detailed Review modal (priority, target due date, internal review note, photo gallery, delete), automatic timeline syncing to `track.html`, CSV export, and RBAC resident warning banner.
- `index.html` — Added **Admin Console** link in the sidebar pointing to `admin.html`.

## Prompt 12 — Assign Requests to Responsible Teams
> prompt12:allow administrators to assign requests to responsible teams.

### Outputs
- `teams.html`, `teams.css`, `teams.js` — Dedicated Responsible Teams & Dispatch page featuring 6 specialized teams (`Road & Infrastructure Crew`, `Pedestrian Safety Team`, `Public Facilities Team`, `Transportation & Mobility Unit`, `Electrical & Maintenance`, `Security & Patrol Desk`), SLA & workload meters, `+ Add Team` modal, category-based **Auto-Match**, inline team assignment dropdowns, dispatch instructions modal, and automatic timeline/notification syncing.
- `index.html`, `admin.html` — Added **Teams & Dispatch** sidebar link and **Assign Teams →** shortcut inside the Administrator Console.

## Prompt 13 — Community Comments & Additional Information
> prompt 13:community comments -allow residents to comment and share additional information on existing requests. 

### Outputs
- `comments.html`, `comments.css`, `comments.js` — Dedicated Community Comments hub synced with `bizora_dashboard_state_v1` where residents and admins can browse existing requests, filter `Active` vs `Needs Info`, tag updates (`Additional Info`, `Confirmation (+1)`, `Safety Tip`, `General Update`), attach landmark notes & compressed photos, mark comments `Helpful`, delete own comments (or any comment as Admin), and push live comment alerts.
- `index.html`, `board.html`, `board.js` — Added **Comments** link in dashboard sidebar and **Share Photos & Info →** deep link from the Community Board discussion modal (`comments.html?id=<ID>`).

## Prompt 14 — Request Timeline & History
> prompt14:request timeline -display submission ,review,response and completion history for every request.

### Outputs
- `timeline.html`, `timeline.css`, `timeline.js` — Dedicated Request Timeline & History audit view displaying **1. Submission → 2. Review → 3. Response → 4. Completion** phase cards for every request, chronological raw event logs, phase filter chips, live search, `+ Log Event` modal for administrators, and CSV history export.
- `index.html`, `track.html` — Added **Timeline History** link in dashboard sidebar and **Full History** link in the Request Tracker header.

## Prompt 15 — Issue Highlights (Important & Urgent Accessibility Requests)
> PROMPT 15: issue highlight -highlight importance and urgent community accessibility requests.

### Outputs
- `highlights.html`, `highlights.css`, `highlights.js` — Dedicated spotlight page highlighting important & urgent community **Accessibility** requests (wheelchair ramp handrail, elevator voice/Braille panel, blocked accessible parking bay), filter chips (`All Highlights`, `Accessibility`, `Urgent / High`, `Pinned by Admin`), 1-click **Alert Admin** button, Pin/Unpin toggle, and **+ Highlight Existing Request** modal with priority escalation.
- `index.html`, `styles.css`, `app.js` — Added **Issue Highlights** sidebar link and crimson accent framing + impact badge for highlighted/accessibility cards on the dashboard.

## Prompt 16 — Duplicate Request Detection & Grouping
> prompt 16:duplicate request detection :identify similar complaints and group them together to avoid duplicate entries.

### Outputs
- `duplicates.html`, `duplicates.css`, `duplicates.js` — Smart Duplicate Detection engine using token similarity + category matching with adjustable sensitivity slider, pre-seeded similar complaints (`BZ-118`, `BZ-119`), matched keyword tags, **Group & Merge** (combining supporters, comments, and photos into the primary ticket + logging timeline history), **Not Duplicates** dismiss controls, and merged archive.
- `request.html`, `request.css`, `request.js` — Real-time duplicate warning directly beneath the Issue Title field to prevent duplicates before submission with links to support the existing request.
- `index.html` — Added **Duplicate Check** sidebar link pointing to `duplicates.html`.

## Prompt 17 — Resident Notifications (Updates, Responses & Announcements)
> prompt 17-resident notification -create notification for request updates ,new responses and announcement.

### Outputs
- `resident-notifications.html`, `resident-notifications.css`, `resident-notifications.js` — Resident-focused notification inbox grouping **Request Updates**, **New Responses**, and **Announcements** with live KPI counters, filter tabs, search, read/unread toggles, **Mark All Read**, **+ Preview Alert** simulator, latest announcement spotlight, and persistent preference toggles in `localStorage`.
- `index.html`, `notifications.html` — Added **Resident Inbox** links in the dashboard sidebar and Admin Notification Center header.

## Prompt 18 — Unresolved Requests Section
> promp 18-create a separate section displaying requests that are not yet resolved .

### Outputs
- `unresolved.html`, `unresolved.css`, `unresolved.js` — Dedicated **Unresolved Requests** queue displaying all open (`Pending` & `In Progress`) non-merged requests with live resolution progress bar, aging indicators (`Xh`/`Xd open`), priority/status/unassigned filters, sorting, one-click `Start Work` / `Mark Resolved` / `Remind Admin` actions, and tracker links.
- `index.html`, `requests.html` — Added **Unresolved Queue** sidebar link and **Unresolved** header shortcut.

## Prompt 19 — Daily Activity Report
> prompt19:daily activity report-display daily request submissions,pending issues and completed activities.

### Outputs
- `daily-report.html`, `daily-report.css`, `daily-report.js` — Printable **Daily Activity Report** with date picker & quick day pills, live KPI summary (`Daily Submissions`, `Pending Issues`, `Completed Activities`, `Completion Rate`), inline SVG submission-vs-completion trend chart, 3 structured report columns, **Print / PDF**, and **Export CSV**.
- `index.html` — Added **Daily Report** link in the sidebar pointing to `daily-report.html`.

## Prompt 20 — Community Accessibility Feedback
> prompt20:community feedback :allow residents to share suggestions and feedback about neighbourhood  accessibility. 

### Outputs
- `feedback.html`, `feedback.css`, `feedback.js` — Inclusive **Community Accessibility Feedback** portal with 1–5 star rating picker, accessibility area & type selectors (`Suggestion`, `Compliment`, `Concern`), anonymous posting option, live community rating score & distribution bars, upvoting, area filtering, and admin status tracking (`Under Review` / `Planned` / `Implemented`).
- `index.html` — Added **Feedback** link in the sidebar pointing to `feedback.html`.

## Prompt 21 — Admin Communication History
> prompt21:admin communication history :maintain previous conversation and responses for every community requests

### Outputs
- `comm-history.html`, `comm-history.css`, `comm-history.js` — Centralized **Admin Communication History** archive aggregating every request's linked Message Hub threads, community comments, admin review notes, team dispatch instructions, and dedicated `commLog` entries into a single searchable transcript with channel/type filters, manual response logging (including phone/in-person notes), and `.txt` transcript export.
- `index.html`, `admin.html` — Added **Comm History** links in the dashboard sidebar and Admin Console header.

## Prompt 22 — Administrator Workload Management
> prompt 22:workload management;display administrator assignments and pending workloads

### Outputs
- `workload.html`, `workload.css`, `workload.js` — Dedicated **Administrator Workload Management** console showing per-admin pending/active/completed counts, adjustable capacity threshold slider (`Balanced` / `Moderate` / `Overloaded`), inline SVG workload distribution chart, click-to-filter assignment table with inline reassignment dropdowns, one-click **Auto-Balance Open** (distributes unassigned open tickets to the least-loaded admin), RBAC guard, and CSV export (`bizora-admin-workload.csv`).
- `index.html`, `admin.html` — Added **Workload** links in the dashboard sidebar and Admin Console header.

## Prompt 23 — Edit Submitted Requests & Update Missing Info
> prompt 23 :allow residents to edit submitted requests and update missing information,

### Outputs
- `edit-request.html`, `edit-request.css`, `edit-request.js` — Resident self-service editor to modify submitted requests and fill in missing information (`Location`, `Landmark`, `Contact Phone`, `Preferred Inspection Time`, `Detailed Description`, and `Photos` up to 3 compressed images). Includes live **Request Completeness %** progress meter, missing-field badges, `Missing Info` / `Mine` / `Open Only` picker filters, `?id=` deep-link support, **Revert Changes**, revision edit history log, and automatic timeline & admin alert updates.
- `index.html`, `requests.html`, `track.js` — Added **Edit Request** sidebar link, **Edit Info** header shortcut, and **Edit / Add Info** button inside the Request Tracker.

## Prompt 24 — Administrator Announcements Board
> prompt 24:create an announcement section for administrators to share important neighbourhood,

### Outputs
- `announcements.html`, `announcements.css`, `announcements.js` — Dedicated **Neighborhood Announcements** broadcast board with KPI strip, pinned priority notices section, category/audience/pinned filters, live search, RBAC-gated admin composer (`+ Publish Announcement` with category, target block, effective/expiry dates, pin-to-top toggle, edit & delete), resident `Got It / Acknowledge` tracking, and automatic mirroring into `bizora_resident_notifications_v1`.
- `index.html`, `resident-notifications.html` — Added **Full Board ↗** link inside the dashboard Announcements view and **Announcements** link inside the Resident Inbox header.

## Prompt 25 — Complete BIZORA App Integration
> prompt 25:complete bizora integration connectall fatures into one functional application with working navigation,database login,requestmanagements notifications andcommunication.

### Outputs
- `bizora-db.js` — Unified client-side database & integration layer (`window.BizoraDB`) connecting all collections (`requests`, `users`, `session`, `messages`, `admins`, `teams`, `announcements`, `residentInbox`, `feedback`), with auto-seeding, live stats, JSON backup/restore, and role helpers.
- `bizora-nav.js` — Floating **BIZORA Hub** quick-switcher drawer injected across all 24 pages so users can jump between any module from anywhere, showing active user/role and pending admin alerts count.
- `bizora-hub.html`, `bizora-hub.css`, `bizora-hub.js` — Integrated **Application Hub & Database Manager** displaying every connected module with live record counts, database health stats, one-click role switching (`Demo Resident` / `Demo Admin` / `Sign Out`), JSON export/import backup, and demo data reset.
- `manifest.json` — Web App Manifest (`BIZORA`) ready for installable PWA / Android WebView APK packaging.
- All 24 `.html` pages wired with `bizora-db.js` and `bizora-nav.js`.

## Android APK Packaging & Cloud Build Pipeline
- `android/` — Complete native Android Gradle WebView project (`com.bizora.app`, version `1.0.0`, `minSdk 26`, `targetSdk 34`) bundling all 24 BIZORA modules offline inside `assets/www/`, with `localStorage` persistence, native file/camera photo upload (`WebChromeClient.onShowFileChooser`), hardware Back navigation, royal blue status bar, and adaptive vector launcher icon.
- `sw.js` — Service worker for offline PWA caching of all BIZORA pages and assets.
- `build-apk.ps1` — PowerShell helper to sync web assets into `android/app/src/main/assets/www/` and compile locally when Gradle/Android SDK is available.
- `.github/workflows/build-apk.yml` — Automated GitHub Actions workflow compiling, signing, and publishing `bizora-1.0.0.apk` to Actions Artifacts and GitHub Release `v1.0.0`.
- `apk/README.md` — Exact local paths and download/build instructions.
