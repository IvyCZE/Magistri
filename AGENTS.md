# Agent Guidelines

Welcome to the project repository. Any AI agent working on this codebase must adhere to the following workflow instructions and conventions.

## Mandatory Workflow Rules

### 1. Before Starting Work
- **Always read `JOURNAL.md` first.**
- Review the recent entries to understand the latest project context, recent changes, decisions, and ongoing work.

### 2. After Completing Work
- **Always add a new entry to `JOURNAL.md` before concluding the session.**
- The journal entry should:
  - Be placed under the `## Entries` section in reverse chronological order (newest entry at the top).
  - Include the current date (`YYYY-MM-DD`) and a clear header.
  - Briefly but clearly describe everything that was done (what changed, which files were affected, bugs fixed, or features added).
  - Include validation steps performed (e.g. build or test results).

### 3. Versioning
- `package.json` `version` is the single source of truth (`MAJOR.MINOR.PATCH`); Android `versionName` and `versionCode` are derived from it.
- Only the minor (`Y`) or the patch (`Z`) of `x.y.z` may be bumped. Never bump the major.
- **Minor (`Y`) bump:** required for any change in `android/` or any new native Capacitor plugin. It resets `Z` to 0. After a `Y` bump, do **not** bump anything again (neither `Y` nor `Z`) until that version has been released on GitHub. Further work before the release stays in the same unreleased version.
- **Patch (`Z`) bump:** for a user-visible change that will be deployed to web only. After a `Z` bump you may still bump `Y` later (and set `Z` to 0) if a change needs it.
- Check whether the current version is already released on GitHub (published tag or release) before bumping. When unsure, ask the owner. Android release bumps are normally done by the owner.
- Keep minor and patch at or below 99.

### 4. Asking the Owner Questions
- The `AskUser` tool does not work in Paseo, the environment the owner uses. Ask clarifying questions as plain text in the chat instead, list the options in the message, and wait for the answer.

### 5. GitHub Releases
- Releases are published on the public repository `IvyCZE/Magistri`. Tag `vX.Y.Z`, title `Magistři vX.Y.Z`, target `main`, published (not a draft or pre-release).
- Assets: `magistri-X.Y.Z-release.apk` (signed with the existing release key, built from the published source) and `magistri-X.Y.Z-release.apk.sha256` (plain `sha256sum` output for that file name).
- The notes are written in Czech and always have this structure:
  1. `## Co je nového`
  2. One bullet per user-visible area, starting with the area in bold (for example **Zprávy**, **Rozvrh**, **Oznámení**), followed by short plain sentences about what the user sees. Cover every user-visible change since the previous release (use `JOURNAL.md`). Leave out tests, refactors and other internal work.
  3. `Pro Android stáhněte \`magistri-X.Y.Z-release.apk\`. Kontrolní součet ověříte příkazem \`sha256sum -c magistri-X.Y.Z-release.apk.sha256\`.`
  4. `[Zdrojový kód vX.Y.Z](https://github.com/IvyCZE/Magistri/archive/refs/tags/vX.Y.Z.tar.gz) · [Licence závislostí](https://github.com/IvyCZE/Magistri/blob/vX.Y.Z/THIRD_PARTY_NOTICES.md)`

---

## Project Overview & Conventions

- **Tech Stack:** React 19, TypeScript, Tailwind CSS, Vite, Zustand, Capacitor.
- **Build / Typecheck:** Run `npm run build` (`tsc -b && vite build`) to verify there are no TypeScript or compilation errors after making changes.
- **Code Style:** Follow existing patterns, Material 3 Expressive styling, and keep changes clean and well-scoped.
- **STRICT UI RULE - NO OUTLINES / BORDERS:**
  - **Never add any outlines or borders** (`outline`, `border`, `border-t`, `border-b`, `border-m3-outline-variant`, etc.) to navigation bars, bars, floating docks, rails, cards, or other UI containers.
  - Rely exclusively on Material 3 tonal elevation (`bg-m3-surface-container*`), soft shadows (`shadow-xs`, `shadow-md`, `shadow-2xl`), and backdrop blur (`backdrop-blur-*`), never visible borders or outlines.
- **STRICT DATA RULE - NO HARDCODING DATES OR HOLIDAYS:**
  - **Never hardcode specific calendar dates, holidays, vacations, school breaks, or schedule calendars in code.**
  - Always infer and resolve holiday/break status dynamically from the Bakaláři API payload (`DayType`, `DayDescription`, `atoms`, etc.). Hardcoded dates become stale, cause wrong timetable fallbacks, and break across school years and institutions.
