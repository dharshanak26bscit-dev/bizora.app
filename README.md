# BIZORA — Neighbourhood & Community Hub

A modern, unified, offline-ready community and neighborhood management web + Android app built with blue, white, and teal branding.

## Quick Start Paths
- **Main Dashboard**: `index.html`
- **Integrated App Hub & Database Manager**: `bizora-hub.html`
- **Login & Registration (Resident / Admin)**: `auth.html`
- **Android Studio / Gradle Project**: `android/`
- **APK Output Folder & Build Guide**: `apk/README.md`

## Android APK (`bizora-1.0.0.apk`)
Push to `main` automatically compiles, signs, and publishes the real Android APK via **GitHub Actions** (`.github/workflows/build-apk.yml`):
- **Download Release APK**: https://github.com/dharshanak26bscit-dev/bizora.app/releases/tag/v1.0.0
- **Build Logs & Artifacts**: https://github.com/dharshanak26bscit-dev/bizora.app/actions

To build locally once Android Studio / Gradle is installed:
```powershell
powershell -ExecutionPolicy Bypass -File .\build-apk.ps1
```

## Included Modules (24 Connected Pages)
- **Core & Auth**: Dashboard (`index.html`), Login/Register (`auth.html`), Integrated App Hub & Backup (`bizora-hub.html`)
- **Requests & Tracking**: Submit Request with Photo (`request.html`), Edit Request & Missing Info (`edit-request.html`), All Requests Explorer (`requests.html`), Community Request Board (`board.html`), Issue Categories (`categories.html` — Road Access, Pedestrian Paths, Public Facilities, Transportation), Unresolved Queue (`unresolved.html`), Accessibility Highlights (`highlights.html`), Duplicate Detection & Merge (`duplicates.html`), Unique ID Tracker (`track.html`), Request Lifecycle Timeline (`timeline.html`)
- **Administration**: Admin Console (`admin.html`), Teams & Dispatch (`teams.html`), Workload Manager (`workload.html`), Daily Activity Report (`daily-report.html`), Admin Communication History (`comm-history.html`)
- **Communication & Alerts**: Centralized Message Hub (`messages.html`), Community Comments (`comments.html`), Admin Response Alerts (`notifications.html`), Resident Notifications Inbox (`resident-notifications.html`), Announcements Board (`announcements.html`), Accessibility Feedback (`feedback.html`)

## Demo Credentials
- **Resident**: `ananya@bizora.app` / `resident123`
- **Administrator**: `admin@bizora.app` / `admin123`
- **Admin Registration Invite Code**: `BIZORA-ADMIN`
