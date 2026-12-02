# Changelog

All notable changes to X Bookmark Resurfacer will be documented in this file.

## [1.1.9] - 2026-12-02

### Fixed
- **Sync and resurfacing broken by X's new web client** - X moved Bookmarks under the History tab (`/i/history`) and rebuilt its web app (Relay). The extension now handles both old and new clients:
  - Interceptor recognizes the renamed `BookmarkTimeline` query on `api.x.com/graphql/<id>/BookmarkTimeline` (old `x.com/i/api/graphql/<id>/Bookmarks` still matched).
  - Response parser accepts the new shape (`entry_id`, `content.content.tweet_results`, `__typename`) alongside the old one (`entryId`, `content.itemContent`, `type`).
  - Auto-fetch calls the new endpoint, replaying the variables captured from X's own request; new persisted query ID added to fallbacks.
  - Resurfaced card is inserted above X's new virtualized feed list (`<ul>` of `<li data-index>` rows) when the old `cellInnerDiv` markup is absent.
  - Bookmarks page detection, popup/welcome links and the service-worker tab filter use `/i/history`.
  - The new client server-renders the bookmarks page (first page of results is streamed in the HTML, no browser request to intercept). Opening the bookmarks page now always runs a direct sync, and auto-fetch no longer requires a previously intercepted query ID. Default Relay provided variables are sent until real ones are captured.
  - In-app navigation to the bookmarks page (sidebar "History") now triggers a sync too.
  - Post text, date and counts read from the new tweet shape (`details.full_text`, `details.note_tweet`, `details.created_at_ms`, `counts.*`) — fixes "No text available" and "0s" on resurfaced cards.
- **Discovered query ID now actually reused** - it was saved without `queryIdTimestamp`, so the fetcher ignored it.

### Added
- **Mid-feed resurfacing (new X client)** - Automatic resurfaces now appear inside the feed, attached to the first regular post just below the viewport (ads skipped). The card is appended inside that post's `<li>` row, so X's virtual list (ResizeObserver per row) re-measures it and shifts the rows below — no overlap. If X unmounts the row while scrolling, the card is re-attached when the post's row mounts again. Manual "Resurface Now" and pending bookmarks still go to the top; no suitable row → top.
- **Automatic resurfaces count only when seen** - Stats (cooldown, resurface count, retirement) are recorded once at least half the card is on screen (IntersectionObserver), not at injection. If "Show N posts" clears an unseen card, the same bookmark is placed again below the refreshed view. Deep in the feed with nothing loaded below the viewport, the card attaches to the lowest loaded post instead of the far-away top.
- **"Show N posts" detection on the new client** - Click handler no longer depends on `cellInnerDiv`; also matches "N publicações".

### Changed
- **Resurfaced card action bar matches X's 2026 UI** - New icon set (reply, repost, heart, bar chart, filled bookmark, iOS share) taken from X's SVG sprites. Layout follows X's engagement buttons: reply/repost/like/views in equal flex cells, bookmark + share adjacent on the right, 36px pills with 10px padding and 18.75px icons, count 4px after the icon, hover tints the whole pill.
- **Long posts resurface collapsed** - Text over 280 characters shows X's short version (cut at a word boundary + "…") with a "Show more" link that expands the full text in place.
- **Media in resurfaced posts** - Photos, videos and GIFs render like X's feed (1 = own aspect ratio capped at 510px, 2 side by side, 3 = one tall + two stacked, 4 = 2x2; videos/GIFs show the poster with a play/GIF badge). Media read from `media_entities2` (new client) or `extended_entities` (old). The trailing t.co media link is removed from the text via `display_text_range`. Media-only posts no longer show "No text available". Debug helper `resurfaceMedia()` in the service worker console.
- **Welcome page redesign** - X-style white feed column with full-height hairlines instead of the gradient background and floating card. Content block vertically centered; blue chip, black primary button, very soft gradient only in the header (Welcome) or top of the column (Ready). Step 1 copy points to History → Bookmarks.

### Removed
- Unused `getTweetCells`, `getTweetCellsBroad`, `getResurfacedPositions` from `post-injector.js`.

## [1.1.8] - 2026-05-11

### Fixed
- **Resurfaced post font** - Injected post cards were rendering in Times serif because they relied on inheriting `font-family` from X's DOM, which broke after a recent X markup change. Both injection paths in `post-injector.js` now declare the X font stack (`TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif`) explicitly on the cell so all child elements inherit it.

## [1.1.7] - 2026-04-28

### Added
- **Dismiss button on resurfaced posts** - A close (×) button in the top-right corner of each resurfaced card. Clicking it animates the card away and quarantines that bookmark for 72 hours so it won't be reselected during that window.
- **Quarantine eligibility filter** - `getRandomBookmarks()` and `getBookmarkAvailability()` now skip bookmarks whose `quarantined_until` is in the future. Availability stats include a new `quarantinedCount` field.

### Technical
- New `DISMISS_BOOKMARK` message type and service-worker handler that calls `storageManager.quarantineBookmark(id, hours)`.
- `INJECTION_CONFIG.QUARANTINE_DURATION_HOURS` (default: 72) controls how long a dismissed bookmark stays out of rotation.
- `saveBookmarks()` preserves `quarantined_until` and `dismissed_count` across re-syncs (same get-then-put pattern as the existing stats).

## [1.1.5] - 2026-02-09

### Fixed
- **Critical: Bookmark stats preserved on re-sync** - `saveBookmarks()` now uses get-then-put to preserve `resurfaced_count`, `last_resurfaced_at`, and `bookmark_added_at` when bookmarks are re-synced. Previously, every sync reset all cooldowns and retirement counters to zero.
- **Grace alarm always recreates main alarm** - Grace period handler now recreates the main resurface alarm regardless of `pendingResurface` state, preventing resurfacing from stopping permanently
- **Session cap no longer blocks manual resurface** - "Resurface Now" bypasses the 5-post session limit so it always works when clicked
- **Duplicate toast prevention** - `showSyncToast` (injected via scripting API) now checks for existing content-script toasts, and `showReloadToast` removes leftover sync toasts
- **Pending bookmark race condition** - Added lock to prevent two tabs from consuming the same pending bookmark simultaneously
- **Biased shuffle replaced** - `getRandomBookmarks()` now uses Fisher-Yates shuffle instead of `sort(() => Math.random() - 0.5)`
- **IndexedDB connection recovery** - Added `db.onclose` handler that resets connection; `ensureReady()` re-initializes on next operation
- **Alarm creation verification** - Alarms are verified after creation with automatic retry on failure
- **Service worker initialization reentrancy** - `ensureInitialized()` uses a shared promise to prevent duplicate initialization from concurrent events
- **Interval cleanup guard** - `setupPersistenceObserver` clears existing URL-check interval before creating a new one
- **Reload uses `window.location.reload()`** - Replaced `window.location.href = window.location.href` with standard reload API
- **Future timestamp handling** - `formatRelativeTime()` returns `'0s'` for negative values instead of displaying negative numbers

### Security
- **postMessage validation** - Content script now validates message structure: type must be a string, `queryId` must match `[a-zA-Z0-9_-]+`, and `data` must be a non-null object
- **STORE_BOOKMARKS input validation** - Service worker rejects bookmark arrays containing items without valid `id` fields
- **Removed spoofable `data-testid`** - Injected elements no longer set `data-testid="cellInnerDiv"` which could confuse X's own code or other extensions

### Removed
- Dead `RESET_SESSION` message handler (was never sent by any component)
- Duplicate query-ID listener in `bookmark-fetcher.js` (already handled by content script)
- Incorrect CSS dark mode rules (`@media prefers-color-scheme`, `[data-theme]`, `[data-color-mode]`) — all theme styling is applied inline via JavaScript

## [1.1.4] - 2026-01-27

### Added
- **Pending Bookmark for Alarm-Based Resurfaces** - When alarm fires but user is on a post page (not home feed), bookmark is stored as pending and injected automatically when user navigates to home feed (1.5s after load)

### Technical
- Extended `pendingResurfaceBookmark` logic to alarm-based resurfaces (previously only worked for manual "Resurface Now")
- Added new return reason `pending_for_home_feed` for silent pending bookmark storage

## [1.1.3] - 2026-01-26

### Fixed
- Fixed persistent resurfaced post reappearing on every page load (`pendingResurfaceBookmark` not cleared after injection)
- Fixed reload button on sync toast not triggering page reload (`.finally()` pattern ensures reload fires)
- Fixed bookmarks page scroll not loading more bookmarks (changed from single 25000px scroll to incremental 4 × 3000px scrolls with 1.5s delays)

### Technical
- `INJECT_PENDING_BOOKMARK` handler now clears `pendingResurfaceBookmark` from storage after retrieval
- Bookmarks page scroll uses incremental approach (4 × 3000px with 1.5s delays) for reliable lazy-load triggering

## [1.1.2] - 2026-01-22

### Added
- **Sync Notification Toast** - Other X tabs now show a "Bookmarks synced! Reload to start resurfacing." toast when bookmarks are synced from the bookmarks page
- **Multi-Tab Resurface** - "Resurface Now" button now injects different bookmarks into ALL open X home feed tabs simultaneously
- **Background Tab Toast Support** - All toasts (sync, resurface, go-to-home) queue for background tabs and appear when user switches to them
- **"Go to Home" Toast** - When clicking "Resurface Now" from a post-dedicated page, shows "Bookmark resurfaced in your home feed" toast with "Go to Home" button
- **Pending Bookmark Storage** - Bookmarks are stored for deferred injection when navigating to home feed from post-dedicated pages
- **"Scroll for more" Toast** - On bookmarks page, shows synced count with button to scroll down and load more bookmarks
- **Cross-Tab Sync via Scripting API** - Sync notifications work even with stale content scripts after extension reload
- **Quick Resurface on Interval Change** - Changing interval triggers a 3-minute resurface before new interval applies
- **CLAUDE.md Documentation** - Project documentation for Claude Code
- **SCENARIOS.md Documentation** - Comprehensive use cases and edge cases documentation

### Changed
- "Resurface Now" behavior improved: injects into all home feed tabs instead of just one
- Toast notifications are now visibility-aware and won't be missed on background tabs
- Toast duration increased from 5s/8s to 10 seconds for better visibility
- Pending bookmark injection delay reduced from 3s to 1.5s for faster UX
- Popup button shows "Waiting in Home" when bookmark is queued for home feed
- **Unified Toast UI** - All toasts now use consistent blue background (#1d9bf0) with white pill-shaped buttons and hover effects
- Sync toast only appears on tabs that were open during sync (not new tabs opened after)
- **Bookmark count shows total** - Sync toast now shows total bookmarks in database, not just batch count
- **Three-theme support** - Resurfaced post UI (gradient, chip) now adapts to X's Light, Dim (#15202b), and Dark (#000000) themes with distinct styling per mode

### Fixed
- Fixed duplicate toast appearing after clicking "Reload" on sync toast
- Fixed sync toast appearing on new tabs opened after sync completed
- Fixed bookmark count showing batch size (20) instead of total synced count

### Removed
- Removed unused "Too soon" error message (dead code)
- Removed unused `previousUrl` variable (code cleanup)

### Technical
- Added `scripting` permission for cross-tab toast injection via `chrome.scripting.executeScript`
- Added `NOTIFY_SYNC`, `SYNC_COMPLETE`, `NOTIFY_NO_HOME_FEED`, and `INJECT_PENDING_BOOKMARK` message types
- Added visibility change listener to handle background tab notifications
- Service worker now broadcasts sync events to all open X tabs via scripting API
- Service worker notifies non-home-feed tabs when manual resurface occurs
- `resurfaceBookmarks()` now fetches multiple bookmarks when needed for multi-tab injection
- Added `pendingResurfaceToast` and `pendingGoToHomeToast` flags for deferred toast display
- Added `isHomeFeed()` helper method for URL detection
- Added `checkAndInjectPendingBookmark()` for deferred bookmark injection
- Added `showGoToHomeToast()` and `showScrollForMoreToast()` methods in PostInjector
- Added `syncToastAcknowledgedAt` storage key to prevent duplicate toasts after reload
- Added `scriptInitTime` tracking to prevent toasts on tabs opened after sync
- Self-contained `showSyncToast()` function injected into tabs for stale script compatibility
- `saveBookmarks()` now returns total database count instead of batch count
- Interval change triggers 3-minute alarm before applying new interval
- Added `getThemeMode()` function detecting Light/Dim/Dark via `getComputedStyle(document.body).backgroundColor`

## [1.1.1] - 2026-01-17

### Added
- **"No Bookmarks Found" Screen** - New screen for users who synced but have zero bookmarks saved on X
- **"Fully Resurfaced" Screen** - New screen when all bookmarks have been resurfaced 10+ times
- **Toast Notification** - X-style toast with "View" button when manually resurfacing while scrolled down
- **Specific Error Messages** - Replaced vague "Not this time" with clear messages like "Session limit reached", "Feed not found", etc.

### Changed
- Improved screen flow logic to distinguish between "never synced" and "synced but empty"
- Error states now transition to appropriate screens (e.g., "All in cooldown" → Cooldown screen)
- Settings back button now correctly handles All Retired state

### Fixed
- First-time users with no bookmarks no longer get stuck in a confusing loop
- Button error messages now provide actionable feedback

## [1.1.0] - 2026-01-16

### Added
- **Settings Panel** - New settings screen accessible via gear icon
- **Customizable Resurface Interval** - Choose from 10min, 20min, 30min, 1hr, or 2hr presets
- **"Resurface Now" Button** - Manually trigger a resurface with 3-minute cooldown countdown
- **"Open X" Button** - Quick access to X when no tabs are open, auto-triggers resurface
- **Cooldown Screen** - New "All Caught Up!" state when all bookmarks are cooling down
- **Live Countdown Timer** - Shows time until next bookmark becomes available
- **Bookmark Count Display** - Shows total synced bookmarks on success screen
- **Graceful Failure Handling** - "Not this time" message with automatic retry countdown
- **Tab Detection** - Smart detection of open X tabs with empty state guidance
- **Grace Period Logic** - Queues resurface when no X tab, triggers on tab open

### Changed
- Default resurface interval changed from 5 minutes to 20 minutes
- First resurface still triggers at 5 minutes after sync
- Improved popup UI with multiple screen states (setup, success, empty, cooldown, settings)
- Enhanced message passing with injection result tracking

### Technical
- Added `GET_BOOKMARK_AVAILABILITY` message type for cooldown state queries
- Added `CHECK_X_TABS` message type for tab detection
- Added `SET_RESURFACE_INTERVAL` and `GET_RESURFACE_INTERVAL` for settings
- `resurfaceBookmarks()` now returns `{ injected, reason }` result object
- Content script tracks injection success/failure through full message chain
- Storage manager calculates eligible, cooldown, and retired bookmark counts

## [1.0.0] - 2026-01-09

### Added
- Initial release
- Automatic bookmark capture via API interception
- Smart resurfacing with configurable intervals
- Native X/Twitter post styling with "Resurfaced" chip
- Blue left border indicator for resurfaced posts
- Subtle gradient background effect
- Dark mode support (automatic detection)
- Session limits (max 5 resurfaced posts per session)
- Per-bookmark cooldown (1 hour between resurfaces)
- Minimum 3 minutes between any resurfaced posts
- Welcome/onboarding page on first install
- Popup with setup and success screens
- Red notification dot when refresh needed (24h threshold)
- Dynamic icon overlay for notification dot
- "Show XX posts" detection - removes resurfaced post on click
- URL change detection - clears resurfaced posts on navigation
- Extension context validation with helpful error messages
- Service worker alarm system for reliable scheduling
- IndexedDB storage for bookmark persistence
- Debug commands (manualResurface, showStats, resetStats, checkAlarm)

### Technical
- Manifest V3 compliant
- Early script injection for API interception
- OffscreenCanvas for dynamic icon generation
- Robust alarm system with self-initialization
- Graceful error handling throughout
