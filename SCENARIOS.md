# X Bookmark Resurfacer - Scenarios & Use Cases

This document covers all scenarios, use cases, and edge cases handled by the extension.

---

## 1. Bookmark Syncing

### 1.1 First-Time Sync
- **Scenario**: User opens History → Bookmarks (`/i/history`; old client `/i/bookmarks`) for the first time
- **Behavior**: Content script fetches up to 50 bookmarks directly from X's API (the new client server-renders this page, so there is no browser request to intercept on load), stores them in IndexedDB, shows "XX bookmarks synced" toast with "Scroll for more" button. Pages loaded while scrolling are also captured by the API interceptor.
- **In-app navigation**: Clicking History in X's sidebar (no page load) also triggers the sync
- **Toast**: Blue toast with **total** bookmark count (not batch count) and scroll button
- **Count**: Displays total bookmarks in database, updates as user scrolls and more are captured

### 1.2 Scroll for More Bookmarks
- **Scenario**: User clicks "Scroll for more" on bookmarks page
- **Behavior**: Page scrolls incrementally (4 × 3000px with 1.5s delays) to trigger X's lazy loading
- **Batch Size**: X returns ~20 bookmarks per API page
- **Toast**: Only shows once per page visit (first batch), displays total in database

### 1.3 Subsequent Syncs
- **Scenario**: User returns to bookmarks page after initial sync
- **Behavior**: New bookmarks are added, existing ones updated with fresh data, toast shows total count
- **Deduplication**: Bookmarks are stored by ID, no duplicates
- **Stats Preserved**: Resurface stats (`resurfaced_count`, `last_resurfaced_at`, `bookmark_added_at`) are preserved on re-sync — cooldowns and retirement counters are never reset

### 1.4 Auto-Fetch (Background Sync)
- **Scenario**: User visits any X page
- **Behavior**: If no bookmarks are stored or >1 hour since last fetch, auto-fetches up to 50 bookmarks silently
- **Query ID**: Uses the cached one if present, otherwise built-in fallbacks (current `BookmarkTimeline` ID first), so no prior bookmarks-page visit is required

---

## 2. Resurfacing

### 2.1 Automatic Resurfacing (Alarm-Based)
- **Scenario**: User is on X home feed, alarm fires
- **Behavior**: Random eligible bookmark placed mid-feed (see 2.7) with "Resurfaced" chip
- **Counting**: Stats (cooldown, resurface count) are recorded only once the card is seen (see 2.8)
- **Timing**: First at 5 minutes after sync, then every 20 minutes (configurable)

### 2.2 Manual Resurfacing ("Resurface Now" Button)
- **Scenario**: User clicks "Resurface Now" in popup
- **Behavior**: Immediately injects bookmark at the top of the feed, shows toast if scrolled down; counted immediately
- **Cooldown**: 3-minute cooldown between manual resurfaces

### 2.3 Multi-Tab Resurfacing
- **Scenario**: User has multiple X home feed tabs open, clicks "Resurface Now"
- **Behavior**: Different bookmarks injected into ALL home feed tabs simultaneously
- **Note**: Each tab gets a unique bookmark

### 2.4 Resurfacing While Scrolled Down
- **Scenario**: User triggers resurface while scrolled down in feed
- **Behavior**: Bookmark injected at top, "Bookmark resurfaced at top" toast with "View" button
- **View Button**: Smooth scrolls to top of page

### 2.5 No Home Feed Open (Manual)
- **Scenario**: User clicks "Resurface Now" but no home feed tab open
- **Behavior**: Bookmark stored as pending, "Go to Home" toast shown on current X tab
- **Deferred Injection**: When user navigates to home feed, pending bookmark injected (1.5s after load)

### 2.6 No Home Feed Open (Alarm-Based)
- **Scenario**: Alarm fires but user is on a post page (not home feed)
- **Behavior**: Bookmark stored as pending silently (no toast)
- **Deferred Injection**: When user navigates to home feed, pending bookmark injected automatically (1.5s after load)
- **Note**: Unlike manual resurface, no notification is shown to avoid being intrusive
- **Placement**: Pending bookmarks go to the top (the user just arrived on Home)

### 2.7 Mid-Feed Placement (Automatic, New X Client)
- **Where**: Inside the first regular post row (`li[data-index]`) whose top is below the viewport, relative to where the user currently is, so it's the next thing they scroll to
- **Skips**: Ad rows ("Ad"/"Promoted" label) and rows without a post link
- **Why inside a row**: X's virtual list positions rows absolutely and re-measures each row with a ResizeObserver; growing an existing row shifts the rows below it, while an extra row of our own would be overlapped
- **Deep scroll**: If no post is loaded below the viewport and the user is scrolled down, the card attaches to the lowest loaded post
- **Fallback**: Top of the feed if no suitable row exists near the top of the page
- **Virtualization**: When X unmounts the host row (scrolled far away) the card goes with it; it's re-attached when that post's row mounts again

### 2.8 Seen-Based Counting
- **Scenario**: Automatic card injected but the user never scrolls to it
- **Behavior**: Not counted until ≥50% of the card is on screen (IntersectionObserver; doesn't fire while the tab is hidden)
- **"Show N posts" before seen**: Card removed, then the same bookmark is placed again below the refreshed view ~2.5s later
- **Navigation before seen**: Card dropped, not counted; bookmark stays eligible

### 2.9 Card Content
- **Long posts**: Text over 280 characters shows X's preview (cut at a word boundary + "…") with "Show more", which expands in place
- **Media**: 1 item keeps its aspect ratio (max 510px tall), 2 side by side, 3 = one tall + two stacked, 4 = 2×2; videos/GIFs show the poster with a play/GIF badge; clicking opens the photo viewer or the post
- **Media-only posts**: No text placeholder
- **Action bar**: X's 2026 icons and engagement-pill layout
---

## 3. Toast Notifications

### 3.1 Toast Types
| Toast | Message | Button | Action |
|-------|---------|--------|--------|
| Sync (bookmarks page) | "XX bookmarks synced" | "Scroll for more" | Scrolls 4×3000px incrementally |
| Sync (other tabs) | "Bookmarks synced! Reload to start resurfacing." | "Reload" | Reloads page |
| Resurface | "Bookmark resurfaced at top" | "View" | Scrolls to top |
| Go to Home | "Bookmark resurfaced in your home feed" | "Go to Home" | Navigates to home |

### 3.2 Unified Toast UI
- **Style**: Blue background (#1d9bf0), white pill-shaped buttons
- **Animation**: Slide up from bottom
- **Duration**: 10 seconds auto-dismiss
- **Hover**: Button background changes to light blue (#e8f5fd)

### 3.3 Background Tab Toast Handling
- **Scenario**: Toast triggered while tab is in background
- **Behavior**: Toast waits for `visibilitychange` event, shows when tab becomes visible
- **Prevents**: Toasts disappearing before user sees them

### 3.4 Duplicate Toast Prevention
- **Scenario**: User clicks "Reload" on sync toast, page reloads
- **Behavior**: `syncToastAcknowledgedAt` stored, prevents showing same toast again
- **Prevents**: Duplicate "Bookmarks synced" toast after reload

### 3.6 Cross-System Toast Deduplication
- **Scenario**: Both scripting API (`showSyncToast`) and content script (`showReloadToast`) try to show a toast
- **Behavior**: Each system checks for the other's toast class (`.resurfacer-sync-toast` vs `.resurfacer-toast`) before showing
- **Prevents**: Two overlapping toasts from different injection mechanisms

### 3.5 New Tab Toast Prevention
- **Scenario**: User syncs bookmarks, then opens NEW X tab
- **Behavior**: New tab tracks `scriptInitTime`, skips toast if sync happened before tab opened
- **Prevents**: Toast showing on tabs that weren't open during sync

---

## 4. Multi-Tab Scenarios

### 4.1 Cross-Tab Sync Notification
- **Scenario**: User syncs on bookmarks page, has other X tabs open
- **Behavior**: All other X tabs show "Bookmarks synced! Reload..." toast
- **Method**: `chrome.scripting.executeScript` injects toast directly

### 4.2 Stale Content Scripts
- **Scenario**: Extension reloaded, user has old X tabs open
- **Behavior**: Scripting API bypasses stale content scripts, toast still works
- **Technical**: Self-contained `showSyncToast()` function injected

### 4.3 Tab Filtering for Sync Toast
- **Tabs that GET toast**: Any X tab (home, post pages, profile, etc.)
- **Tabs that DON'T get toast**: Bookmarks page (`/i/history` or `/i/bookmarks`, source of sync), discarded tabs, incomplete tabs

### 4.4 Pending Bookmark Across Tabs
- **Scenario**: User on post page, clicks "Resurface Now", no home feed open
- **Behavior**: Bookmark stored, user navigates to home feed in ANY tab, bookmark injected

---

## 5. Interval Settings

### 5.1 Available Intervals
- 10 minutes
- 20 minutes (default)
- 30 minutes
- 1 hour
- 2 hours

### 5.2 Interval Change Behavior
- **Scenario**: User changes interval from any value to any other value
- **Behavior**:
  1. New interval saved to storage
  2. Alarm reset to 3 minutes (quick resurface)
  3. After that resurface, new interval takes effect
- **Prevents**: User waiting remainder of old long interval

### 5.3 First Resurface Timing
- **Scenario**: Fresh sync, no resurface yet
- **Behavior**: First resurface at 5 minutes regardless of interval setting
- **Subsequent**: Uses configured interval

---

## 6. Cooldowns & Limits

### 6.1 Per-Bookmark Cooldown
- **Duration**: 1 hour between resurfaces of same bookmark
- **Purpose**: Prevents seeing same bookmark repeatedly

### 6.2 Session Limit
- **Limit**: 5 resurfaced posts per browser session
- **Reset**: On page navigation or browser restart
- **Bypass**: "Resurface Now" button always works regardless of session count
- **Purpose**: Prevents feed from being overwhelmed by automatic resurfaces

### 6.3 Minimum Time Between Resurfaces
- **Duration**: 3 minutes between any resurfaced posts
- **Bypass**: "Resurface Now" button bypasses this for manual triggers

### 6.4 Bookmark Retirement
- **Threshold**: 10 resurfaces per bookmark
- **Behavior**: Bookmark marked as "retired", no longer eligible
- **Screen**: "All Retired" popup screen when all bookmarks retired

### 6.5 All Bookmarks in Cooldown
- **Scenario**: All eligible bookmarks recently resurfaced
- **Behavior**: "All Caught Up!" screen with countdown to next available
- **Timer**: Shows live countdown to earliest cooldown expiry

---

## 7. Popup Screens

### 7.1 Setup Screen
- **When**: Never synced bookmarks
- **Shows**: Instructions to open History → Bookmarks on X

### 7.2 Success Screen
- **When**: Have synced bookmarks, X tab open
- **Shows**: Bookmark count, interval, "Resurface Now" button

### 7.3 Empty Screen (No X Tabs)
- **When**: Have bookmarks but no X tabs open
- **Shows**: "Open X" button

### 7.4 No Bookmarks Screen
- **When**: Synced but zero bookmarks on X
- **Shows**: Message explaining user has no bookmarks saved

### 7.5 Cooldown Screen
- **When**: All bookmarks in 1-hour cooldown
- **Shows**: "All Caught Up!" with countdown timer

### 7.6 All Retired Screen
- **When**: All bookmarks resurfaced 10+ times
- **Shows**: Message that all bookmarks fully resurfaced

### 7.7 Settings Screen
- **Access**: Gear icon from success screen
- **Shows**: Interval presets (10m, 20m, 30m, 1h, 2h)

---

## 8. Edge Cases

### 8.1 Extension Reload with Open Tabs
- **Problem**: Content scripts become stale, can't receive messages
- **Solution**: Scripting API injects toast directly, bypasses stale scripts

### 8.2 "Show XX posts" Button Click
- **Scenario**: User clicks "Show 33 posts" in feed
- **Behavior**: Resurfaced post removed (would be pushed down anyway); an unseen automatic card is placed again (see 2.8)
- **Detection**: Click on a button, `[role=button]` or feed row inside `main` (old client: `cellInnerDiv`) that isn't a post; text matches "Show/Mostrar/Ver" + number, or number + "posts/publicaciones/publicações"

### 8.3 URL Navigation (SPA)
- **Scenario**: User navigates within X (SPA navigation)
- **Behavior**: Resurfaced posts cleared, session counters reset
- **Prevents**: Stale resurfaced posts on wrong pages

### 8.4 Extension Context Invalidated
- **Scenario**: Extension updated/reloaded while X tab open
- **Behavior**: Graceful error handling, console message to refresh page

### 8.5 No Query ID Cached
- **Scenario**: No query ID intercepted yet
- **Behavior**: Fetcher tries built-in fallback queries (current `BookmarkTimeline` ID first) with default Relay variables

### 8.6 Query ID Expired
- **Duration**: 7-day cache expiry
- **Behavior**: Re-discovered from the next intercepted bookmarks request
- **Fallback**: Multiple hardcoded query IDs tried if cached one fails

### 8.7 Theme Detection (3 Themes)
- **Method**: Checks `getComputedStyle(document.body).backgroundColor` RGB values
- **Light**: RGB > 200 → white background
- **Dim**: RGB ~21,32,43 → dark blue (`#15202b`)
- **Dark**: RGB < 30 → true black (`#000000`)
- **Fallback**: Defaults to light mode if detection fails
- **Note**: CSS-based selectors (`prefers-color-scheme`, `data-theme`) do NOT work for X. All styling is applied inline via JavaScript.

### 8.8 Virtualized Timeline (X's DOM)
- **Challenge**: X uses virtual scrolling, DOM changes dynamically
- **New client (2026)**: Feed is `main ul > li[data-index]` (TanStack virtual list, no `data-testid`s). Top placement inserts above the `<ul>`; mid placement appends inside a row (see 2.7)
- **Old client**: Find `cellInnerDiv` cells, insert after "Show XX posts" if present, otherwise before the first tweet

### 8.9 Grace Period (No X Tab)
- **Scenario**: Alarm fires but no X tab open
- **Behavior**: 5-minute grace period, resurface queued
- **Resolution**: If X tab opened during grace, resurface happens; otherwise skipped
- **Recovery**: Main alarm is always recreated after grace period expires, regardless of whether resurface happened

### 8.10 Already Visible Resurfaced Post
- **Scenario**: Alarm fires but resurfaced post already on page
- **Behavior**: Skipped (unless force replace via "Resurface Now")
- **Prevents**: Multiple resurfaced posts stacking up

### 8.11 Bookmark Count Accuracy
- **Scenario**: User visits bookmarks page, API returns bookmarks in batches of ~20
- **Behavior**: Toast shows **total** bookmarks in database, not batch count
- **Technical**: `saveBookmarks()` calls `getBookmarkCount()` after saving to get accurate total
- **Prevents**: Confusing "20 bookmarks synced" when user has 100+ bookmarks

---

## 9. API Interception

### 9.1 Bookmark API Detection
- **Endpoints**: `api.x.com/graphql/*/BookmarkTimeline` (new client) and `x.com/i/api/graphql/*/Bookmarks` (old client)
- **Method**: Fetch/XHR interception via early-injected script (handles string, `URL` and `Request` arguments)
- **Timing**: Injected at `document_start` before page loads

### 9.2 Query ID Discovery
- **Source**: Intercepted from X's own API calls, together with the operation name and X's request variables (Relay provided variables)
- **Storage**: Cached in `chrome.storage.local` for 7 days
- **Fallback**: Multiple hardcoded query IDs if discovery fails

### 9.3 Tweet Extraction
- **Old path**: `data.bookmark_timeline_v2.timeline.instructions[].entries[].content.itemContent.tweet_results.result`
- **New path**: same root, `entries[].entry_id` + `content.content.tweet_results.result`; instructions tagged `__typename`
- **New tweet fields**: text `details.full_text` (long posts `details.note_tweet…text`), date `details.created_at_ms`, counts `counts.*`, media `media_entities2[]`
- **Handles**: Nested structures, `TweetWithVisibilityResults`, tombstones, missing data; trailing t.co media link removed via `display_text_range`

---

## 10. Storage Keys

| Key | Purpose |
|-----|---------|
| `bookmarksQueryId` | Cached GraphQL query ID |
| `queryIdTimestamp` | When query ID was cached |
| `bookmarksOperation` | `Bookmarks` (old client) or `BookmarkTimeline` (new client) |
| `bookmarksVariables` | X's request variables captured from an intercepted request (minus count/cursor) |
| `lastAutoFetch` | Timestamp of last bookmark sync |
| `syncToastAcknowledgedAt` | Prevents duplicate sync toasts |
| `resurfaceInterval` | User's chosen interval (minutes) |
| `isFirstResurface` | Whether first resurface has happened |
| `nextResurfaceTimestamp` | When next alarm will fire |
| `pendingResurface` | Grace period pending flag |
| `pendingResurfaceBookmark` | Bookmark waiting for home feed |
| `enabled` | Extension on/off state |
| `totalResurfaced` | Lifetime resurface count |
| `bookmarkCount` | Total synced bookmarks |
| `resurfaceCooldownUntil` | Popup button cooldown timestamp |

---

## 11. Security & Validation

### 11.1 postMessage Validation
- **Threat**: Any script on x.com can send `window.postMessage` messages
- **Mitigation**: Content script validates all incoming messages:
  - `type` must be a string
  - `queryId` must match `[a-zA-Z0-9_-]+` (rejects injection payloads)
  - `operationName` is normalized to `Bookmarks` or `BookmarkTimeline`
  - Captured request URL must be on `x.com` or `api.x.com`; its `variables` must parse to a plain object
  - `data` must be a non-null object

### 11.2 STORE_BOOKMARKS Validation
- **Threat**: Malformed data written to IndexedDB
- **Mitigation**: Service worker rejects bookmarks arrays where any item is missing an `id` field

### 11.3 Pending Bookmark Lock
- **Threat**: Two tabs simultaneously consuming the same pending bookmark
- **Mitigation**: `pendingBookmarkLock` flag in service worker prevents concurrent reads

### 11.4 Injected Element Hygiene
- **Practice**: Injected elements use custom `data-resurfaced-*` attributes, not X's internal `data-testid` selectors
- **Prevents**: X's own code or other extensions from misprocessing resurfaced posts

---

## 12. Debug Commands

Run in Service Worker console (`chrome://extensions` > service worker):

```javascript
manualResurface()  // Trigger immediate resurface (automatic path: mid-feed)
resurfaceMedia()   // Resurface a random bookmark that has media
showStats()        // Show bookmark statistics
resetStats()       // Clear all cooldowns and stats
checkAlarm()       // Check alarm status and timing
```

---

## 13. Permissions Used

| Permission | Purpose |
|------------|---------|
| `storage` | IndexedDB for bookmarks, chrome.storage for settings |
| `alarms` | Scheduled resurfacing |
| `tabs` | Query X tabs, detect home feed |
| `scripting` | Inject toast into tabs with stale scripts |
| `host_permissions` | x.com/*, twitter.com/* for content scripts |
