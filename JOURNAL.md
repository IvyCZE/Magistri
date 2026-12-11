# Development Journal

Contributors record changes and validation here. Insert new entries directly
under the Entries heading with a date and short title.

## Entries

### [2026-12-11] Prepared Magistři v1.9.0

- The home timetable heading shows the day's test and homework counts after the date (only the non-zero ones). A new "Tests and homework" Android widget shows the counts for one school day: today while lessons run, then the next school day, with arrows for up to ten school days. The timetable widget marks lessons with homework due that day, using the same rule as the app (the first held lesson of the subject). Native homework now keeps its subject id for that match.
- In narrow timetable cells the test, change and homework icons are smaller and stacked, so the subject stays readable. The marks subject list no longer shows a dot before the mark count.
- Dependencies updated (React 19.3, Vite 8 with plugin-react 6, TypeScript 7, Capacitor 8.6.3, CI actions); `npm audit` is clean again with overrides for `tar` and `css-select`.
- Android source changed, so the version is the minor bump `1.9.0` (version code 10900).
- The public-file, license and audit checks, build, 252 web tests (one skipped), 16 proxy tests and 147 Android unit tests passed. The signed APK has the existing v2 signer, application ID `yt.ivy.vistaria` and version 1.9.0 / 10900, and its web assets match the build.
### [2026-12-10] Prepared Magistři v1.8.0

- Notifications gained an after-school summary of the next school day's tests and homework (own setting, on by default, sent once a day after the last lesson). Signing in on Android now shows a one-time screen that explains the notifications and offers to enable them or continue without them. It is skipped when notifications are already on and for the demo account.
- The timetable marks lessons that have homework due that day in emerald, in the lesson card and in the lesson details sheet. Room changes and added lessons use the same amber as substitutions. The timetable widget no longer cuts off its lesson list.
- Android source changed, so the version is the minor bump `1.8.0` (version code 10800).
- The public-file and license checks, build, 245 web tests (one skipped) and 16 proxy tests, and 140 Android unit tests passed. `npm audit` reports advisories in `cross-spawn`, `dompurify`, `tar`, `terser`, `minimatch` and `@capacitor/assets`; the DOMPurify one concerns `SAFE_FOR_TEMPLATES`, which the app does not use. The signed APK has the existing v2 signer, application ID `yt.ivy.vistaria` and version 1.8.0 / 10800, and its web assets match the build.

### [2026-11-23] Prepared Magistři v1.7.0

- The web and Android clients request a wider homework date range. The homework page groups active, overdue, and closed tasks by week. Badges and widgets count active tasks, and Android initializes the expanded notification history silently.
- Komens displays attachment counts on the message list and places downloads at the top of each message. Image previews use a centered Material morphing loader and only display supported raster images. The message list remembers its selected tab.
- Active navigation labels stay readable with wallpaper-derived colors in the bar, dock, and rail.
- The build, public-file scan, license and palette checks, npm audit, 205 web and proxy tests, and 129 Android unit tests passed. One optional capture test was skipped. Chromium verified homework tabs and grouping, message tab restoration, downloads, preview alignment and dismissal, and contrast with a simulated wallpaper palette.

### [2026-11-23] Added the README screenshot gallery

- Updated the opening description and added six cropped demo screenshots above the features and architecture section. The gallery uses two centered rows of three. The PNGs exclude the device notification bars and embedded metadata.
- Validated the gallery structure and image paths, public-file and notice checks, web build, and release APK checksum. All 72 built web files matched the signed APK.

### [2026-11-23] Prepared Magistři v1.6.2 for public release

- Added setup, contributor, Android, and deployment documentation. Documented the Android third-party licenses and provided the upstream desugaring source and license links.
- Used synthetic fixtures and examples for shared tests. The publication check rejects staged school-derived captures, API probe scripts, and common credential and signing files.
- The clean dependency install, npm audit, public-file and license notice checks, and web build passed. The web and proxy suite passed with 198 passing and one skipped. Android passed all 128 unit tests and assembled a debug APK.
- The signed APK passed signature and checksum verification. All 72 built web files matched the signed APK byte for byte.
