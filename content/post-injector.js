/**
 * X Bookmark Resurfacer - Post Injector
 * Creates and injects bookmark cards into the timeline
 */

class PostInjector {
  constructor() {
    this.injectedBookmarkIds = new Set();
    this.isInjecting = false;
    this.lastInjectionTime = 0;
    this.activeToast = null;
    this.anchorWatch = null; // { cell, postId, observer } for mid-feed cards
  }

  /**
   * Check if user is scrolled down from the top
   */
  isScrolledDown() {
    return window.scrollY > 300;
  }

  /**
   * Scroll to top of the page smoothly
   */
  scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /**
   * Show toast notification with "View" button
   */
  showToast(message = 'Post resurfaced at top') {
    // Remove any existing toast
    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'resurfacer-toast';

    const messageSpan = document.createElement('span');
    messageSpan.className = 'resurfacer-toast-message';
    messageSpan.textContent = message;

    const viewButton = document.createElement('button');
    viewButton.className = 'resurfacer-toast-button';
    viewButton.textContent = 'View';
    viewButton.addEventListener('click', () => {
      this.scrollToTop();
      this.hideToast(toast);
    });

    toast.appendChild(messageSpan);
    toast.appendChild(viewButton);
    document.body.appendChild(toast);

    this.activeToast = toast;

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      this.hideToast(toast);
    }, 10000);
  }

  /**
   * Show "Go to Home" toast notification
   */
  showGoToHomeToast(message = 'Bookmark resurfaced in your home feed') {
    // Remove any existing toast
    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'resurfacer-toast';

    const messageSpan = document.createElement('span');
    messageSpan.className = 'resurfacer-toast-message';
    messageSpan.textContent = message;

    const goHomeButton = document.createElement('button');
    goHomeButton.className = 'resurfacer-toast-button';
    goHomeButton.textContent = 'Go to Home';
    goHomeButton.addEventListener('click', () => {
      window.location.href = 'https://x.com/home';
    });

    toast.appendChild(messageSpan);
    toast.appendChild(goHomeButton);
    document.body.appendChild(toast);

    this.activeToast = toast;

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      this.hideToast(toast);
    }, 10000);
  }

  /**
   * Show reload toast notification with "Reload" button
   */
  showReloadToast(message = 'Bookmarks synced! Reload to start resurfacing.') {
    // Remove any existing toast (including injected sync toasts)
    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }
    const existingSyncToast = document.querySelector('.resurfacer-sync-toast');
    if (existingSyncToast) existingSyncToast.remove();

    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'resurfacer-toast';

    const messageSpan = document.createElement('span');
    messageSpan.className = 'resurfacer-toast-message';
    messageSpan.textContent = message;

    const reloadButton = document.createElement('button');
    reloadButton.className = 'resurfacer-toast-button';
    reloadButton.textContent = 'Reload';
    reloadButton.addEventListener('click', () => {
      // Mark this sync as acknowledged to prevent duplicate toast after reload
      chrome.storage.local.set({ syncToastAcknowledgedAt: Date.now() })
        .catch(() => {})
        .finally(() => {
          window.location.reload();
        });
    });

    toast.appendChild(messageSpan);
    toast.appendChild(reloadButton);
    document.body.appendChild(toast);

    this.activeToast = toast;

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      this.hideToast(toast);
    }, 10000);
  }

  /**
   * Show info-only toast (no action button)
   */
  showInfoToast(message) {
    // Remove any existing toast
    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }

    const toast = document.createElement('div');
    toast.className = 'resurfacer-toast';

    const messageSpan = document.createElement('span');
    messageSpan.className = 'resurfacer-toast-message';
    messageSpan.textContent = message;

    toast.appendChild(messageSpan);
    document.body.appendChild(toast);

    this.activeToast = toast;

    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Shorter auto-dismiss since no action needed
    setTimeout(() => {
      this.hideToast(toast);
    }, 6000);
  }

  /**
   * Show "scroll for more" toast on bookmarks page
   */
  showScrollForMoreToast(count) {
    // Remove any existing toast
    if (this.activeToast) {
      this.activeToast.remove();
      this.activeToast = null;
    }

    // Create toast element
    const toast = document.createElement('div');
    toast.className = 'resurfacer-toast';

    const messageSpan = document.createElement('span');
    messageSpan.className = 'resurfacer-toast-message';
    messageSpan.textContent = `${count} bookmarks synced`;

    const scrollButton = document.createElement('button');
    scrollButton.className = 'resurfacer-toast-button';
    scrollButton.textContent = 'Scroll for more';
    scrollButton.addEventListener('click', () => {
      this.hideToast(toast);
      // Incremental scrolls to trigger X's lazy loading between batches
      let scrollCount = 0;
      const maxScrolls = 4;
      const scrollStep = () => {
        if (scrollCount >= maxScrolls) return;
        window.scrollBy({ top: 3000, behavior: 'smooth' });
        scrollCount++;
        setTimeout(scrollStep, 1500);
      };
      scrollStep();
    });

    toast.appendChild(messageSpan);
    toast.appendChild(scrollButton);
    document.body.appendChild(toast);

    this.activeToast = toast;

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('visible');
    });

    // Auto-dismiss after 10 seconds
    setTimeout(() => {
      this.hideToast(toast);
    }, 10000);
  }

  /**
   * Hide and remove toast
   */
  hideToast(toast) {
    if (!toast) return;

    toast.classList.remove('visible');
    setTimeout(() => {
      if (toast.parentNode) {
        toast.remove();
      }
      if (this.activeToast === toast) {
        this.activeToast = null;
      }
    }, 300);
  }

  /**
   * Clean up any broken/empty resurfaced elements
   */
  cleanupBrokenInjections() {
    const resurfaced = document.querySelectorAll('[data-resurfaced-cell]:not([data-anchor-post-id])');
    let removed = 0;

    resurfaced.forEach(el => {
      const rect = el.getBoundingClientRect();
      // If element is off-screen (too far down) or has no height, remove it
      if (rect.height < 50 || rect.top > 10000) {
        el.remove();
        removed++;
      }
    });

    // Also clean up old wrappers if any exist
    const wrappers = document.querySelectorAll('[data-resurfaced-wrapper]');
    wrappers.forEach(wrapper => {
      wrapper.remove();
      removed++;
    });

    if (removed > 0) {
      log(`Cleaned up ${removed} broken element(s)`);
    }
  }

  /**
   * Inject a bookmark into the timeline
   * @param {'top'|'mid'} placement - 'top' above the feed (manual), 'mid' inside the feed (auto).
   *   'mid' only applies to the new X client and falls back to 'top'.
   */
  async injectBookmark(bookmark, placement = 'top') {
    try {
      // Clean up any broken injections first
      this.cleanupBrokenInjections();

      // Prevent simultaneous injections
      if (this.isInjecting) {
        log('Injection already in progress');
        return false;
      }

      // Prevent rapid injections (min 2 seconds apart)
      const now = Date.now();
      if (now - this.lastInjectionTime < 2000) {
        log('Too soon since last injection');
        return false;
      }

      this.isInjecting = true;
      log('Injecting bookmark:', bookmark.id);

      const timeline = await this.findTimeline();
      if (!timeline) {
        logError('Timeline not found');
        this.isInjecting = false;
        return false;
      }

      const success = await this.insertBookmark(timeline, bookmark, placement);

      if (success) {
        this.injectedBookmarkIds.add(bookmark.id);
        this.lastInjectionTime = Date.now();
        log('Successfully injected bookmark');
      }

      this.isInjecting = false;
      return success;
    } catch (error) {
      logError('Error in injectBookmark:', error);
      this.isInjecting = false;
      return false;
    }
  }

  /**
   * Find the timeline element - the actual container with tweet cells
   */
  async findTimeline() {
    log('Finding timeline...');

    // New X client (2026): no testids / aria timeline labels, use the feed list's parent
    const feedList = this.findFeedList();
    if (feedList) {
      log('Found new-client feed list');
      return feedList.parentElement;
    }

    // First find the timeline section
    const timelineSection = document.querySelector('[aria-label*="Timeline"]');
    if (!timelineSection) {
      log('Timeline section not found, waiting...');
      try {
        await waitForElement('[aria-label*="Timeline"]', 5000);
      } catch {
        logError('Timeline never appeared');
        return null;
      }
    }

    // Find the container that actually holds tweet cells
    // X structure: Timeline > div > div > div (with cellInnerDiv children)
    const possibleContainers = document.querySelectorAll('[aria-label*="Timeline"] > div > div');

    for (const container of possibleContainers) {
      // Check if this container has tweet cells
      const hasTweets = container.querySelector('[data-testid="tweet"]');
      if (hasTweets) {
        log('Found timeline container with tweets');
        return container;
      }
    }

    // Fallback: find any container with cellInnerDiv
    const cellContainer = document.querySelector('[data-testid="cellInnerDiv"]')?.parentElement?.parentElement;
    if (cellContainer) {
      log('Found timeline via cellInnerDiv parent');
      return cellContainer;
    }

    // Last fallback: use the timeline section itself
    log('Using timeline section as fallback');
    return document.querySelector('[aria-label*="Timeline"]');
  }

  /**
   * Insert bookmark into timeline
   */
  async insertBookmark(timeline, bookmark, placement = 'top') {
    // Check if already in DOM
    if (document.querySelector(`[data-bookmark-id="${bookmark.id}"]`)) {
      log('Bookmark already in DOM');
      return true;
    }

    // Count existing resurfaced posts
    const existingResurfaced = document.querySelectorAll('[data-resurfaced-cell]');
    if (existingResurfaced.length >= 1) {
      log('Already have a resurfaced post visible, skipping');
      return false;
    }

    // New X client (2026): virtualized <ul> of absolutely positioned <li data-index> rows.
    // Insert above the list, outside the virtualizer, so its translateY rows can't overlap us.
    if (!document.querySelector('article[data-testid="tweet"]')) {
      const feedList = this.findFeedList();
      if (feedList) {
        if (placement === 'mid' && this.insertMidFeed(feedList, bookmark)) return true;
        return this.insertAboveFeedList(feedList, bookmark);
      }
    }

    // Find the first tweet to use as reference - wait if not found
    let firstTweet = document.querySelector('article[data-testid="tweet"]');
    if (!firstTweet) {
      log('No tweet found, waiting for tweets to load...');
      // Wait up to 5 seconds for tweets to appear
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 500));
        firstTweet = document.querySelector('article[data-testid="tweet"]');
        if (firstTweet) {
          log('Tweets loaded after waiting');
          break;
        }
      }
      if (!firstTweet) {
        log('No tweets found after waiting');
        return false;
      }
    }

    // Navigate up to find the virtualized container (the div with position: relative that contains all tweets)
    // This is typically 3-4 levels up from the tweet article
    let virtualContainer = firstTweet.closest('[data-testid="cellInnerDiv"]');
    if (virtualContainer) {
      // Go up to the parent that has position: relative (the virtual list container)
      let parent = virtualContainer.parentElement;
      while (parent) {
        const style = window.getComputedStyle(parent);
        if (style.position === 'relative' && parent.children.length > 1) {
          virtualContainer = parent;
          break;
        }
        parent = parent.parentElement;
      }
    }

    log('Found virtual container');

    // Create the bookmark cell
    const bookmarkCell = this.createBookmarkCell(bookmark);
    if (!bookmarkCell) {
      logError('Failed to create bookmark cell');
      return false;
    }

    // Mark the cell
    bookmarkCell.setAttribute('data-resurfaced-cell', 'true');
    bookmarkCell.setAttribute('data-bookmark-id', bookmark.id);

    // Style to appear properly - relative positioning preserves document flow
    // and provides positioning context for the absolutely-positioned dismiss button
    const borderColor = this.isDarkMode() ? '#2f3336' : '#eff3f4';
    bookmarkCell.style.cssText += `
      position: relative !important;
      display: block !important;
      transform: none !important;
      z-index: 1 !important;
      width: 100% !important;
      margin: 0 !important;
      font-family: TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
    `;

    log('Created bookmark cell');

    // Insert in the timeline - after "Show XX posts" if present, otherwise before first tweet
    try {
      let inserted = false;

      // Find the first tweet's cellInnerDiv
      const firstCellInner = firstTweet.closest('[data-testid="cellInnerDiv"]');

      if (firstCellInner) {
        // In X's virtualized timeline, each cellInnerDiv is inside a wrapper div
        // We need to find the wrapper and check ITS siblings
        const firstCellWrapper = firstCellInner.parentElement;
        let showPostsWrapper = null;

        // Method 1: Search for "Show posts" in ALL cellInnerDivs before the first tweet
        const allCells = document.querySelectorAll('[data-testid="cellInnerDiv"]');

        for (const cell of allCells) {
          // Skip cells that contain tweets
          if (cell.querySelector('article[data-testid="tweet"]')) continue;
          // Skip our own resurfaced cells
          if (cell.closest('[data-resurfaced-cell]')) continue;

          const text = cell.textContent || '';

          // Check if this is a "Show posts" cell
          if (text.match(/\d+\s*(new\s+)?(posts?|publicaciones?)|\d+\s*nuevas?|mostrar.*\d+|show.*\d+/i)) {
            // Check if this cell comes BEFORE the first tweet in DOM order
            const position = firstCellInner.compareDocumentPosition(cell);
            if (position & Node.DOCUMENT_POSITION_PRECEDING) {
              showPostsWrapper = cell.parentElement;
              log('Found "Show posts" via cell scan:', text.substring(0, 60));
              break;
            }
          }
        }

        // Method 2: Fallback - check wrapper siblings
        if (!showPostsWrapper && firstCellWrapper) {
          let prevWrapper = firstCellWrapper.previousElementSibling;
          while (prevWrapper) {
            const text = prevWrapper.textContent || '';
            if (!prevWrapper.querySelector('article[data-testid="tweet"]')) {
              if (text.match(/\d+\s*(new\s+)?(posts?|publicaciones?)|\d+\s*nuevas?|mostrar|show/i)) {
                showPostsWrapper = prevWrapper;
                log('Found "Show posts" via sibling scan:', text.substring(0, 60));
                break;
              }
            }
            prevWrapper = prevWrapper.previousElementSibling;
          }
        }

        // If found, insert after "Show posts" wrapper
        if (showPostsWrapper) {
          showPostsWrapper.insertAdjacentElement('afterend', bookmarkCell);
          log('Inserted AFTER "Show posts" wrapper');
          inserted = true;
        } else {
          // Insert before the first tweet's wrapper
          log('No "Show posts" found - inserting before first tweet');
          if (firstCellWrapper) {
            firstCellWrapper.insertAdjacentElement('beforebegin', bookmarkCell);
            log('Inserted before first tweet wrapper');
          } else {
            firstCellInner.insertAdjacentElement('beforebegin', bookmarkCell);
            log('Inserted before first cellInnerDiv');
          }
          inserted = true;
        }
      }

      if (!inserted) {
        log('Insertion failed - no valid insertion point found');
        return false;
      }

      log('Insertion complete');

      return true;
    } catch (error) {
      logError('Insert failed:', error);
      return false;
    }
  }

  /**
   * Find the new X client's virtualized feed list: a <ul> in <main> whose rows link to posts.
   * ponytail: heuristic from the bundle, not the live DOM; "Show N posts" placement is skipped
   * in the new client, add it once we inspect the real logged-in feed.
   */
  findFeedList() {
    for (const list of document.querySelectorAll('main ul')) {
      if (list.querySelector(':scope > li[data-index] a[href*="/status/"]')) return list;
    }
    return null;
  }

  /**
   * Insert a resurfaced card directly above the new client's feed list
   */
  insertAboveFeedList(feedList, bookmark) {
    const bookmarkCell = this.prepareNewClientCell(bookmark);
    if (!bookmarkCell) return false;

    this.stopAnchorWatch();
    feedList.insertAdjacentElement('beforebegin', bookmarkCell);
    log('Inserted above new-client feed list');
    return true;
  }

  /**
   * Build a resurfaced card styled for the new X client
   */
  prepareNewClientCell(bookmark) {
    const bookmarkCell = this.createBookmarkCell(bookmark);
    if (!bookmarkCell) {
      logError('Failed to create bookmark cell');
      return null;
    }

    bookmarkCell.setAttribute('data-resurfaced-cell', 'true');
    bookmarkCell.setAttribute('data-bookmark-id', bookmark.id);
    bookmarkCell.style.cssText += `
      position: relative !important;
      display: block !important;
      width: 100% !important;
      margin: 0 !important;
      font-family: TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
    `;
    return bookmarkCell;
  }

  /**
   * Mid-feed placement for the new X client.
   * The feed is a TanStack virtual list: every <li data-index> row is measured with a
   * ResizeObserver. Appending the card INSIDE a real row makes X re-measure that row and
   * shift the rows below it, so nothing overlaps (inserting our own row would not).
   * We pick a row just below the viewport so nothing jumps on screen.
   */
  insertMidFeed(feedList, bookmark) {
    const anchor = this.findMidFeedAnchor(feedList);
    if (!anchor) {
      log('No mid-feed anchor below the viewport, falling back to top');
      return false;
    }

    const bookmarkCell = this.prepareNewClientCell(bookmark);
    if (!bookmarkCell) return false;

    bookmarkCell.setAttribute('data-anchor-post-id', anchor.postId);
    this.stopAnchorWatch();
    anchor.row.appendChild(bookmarkCell);
    this.watchAnchor(bookmarkCell, anchor.postId);
    log('Inserted mid-feed after post', anchor.postId);
    return true;
  }

  /**
   * First regular post row whose top is below the viewport (rows sorted by position);
   * if none and the user is scrolled deep, the lowest loaded post row
   */
  findMidFeedAnchor(feedList) {
    const viewportBottom = window.innerHeight;
    const allRows = [...feedList.querySelectorAll(':scope > li[data-index]')]
      .map(row => ({ row, top: row.getBoundingClientRect().top }));
    let rows = allRows.filter(r => r.top >= viewportBottom).sort((a, b) => a.top - b.top);

    // Deep in the feed with nothing loaded below the viewport (X still loading):
    // use the lowest loaded post so the card stays near the user, not at the far-away top
    if (rows.length === 0 && window.scrollY > viewportBottom) {
      rows = allRows.sort((a, b) => b.top - a.top);
    }

    for (const { row } of rows) {
      if (row.querySelector('[data-resurfaced-cell]')) continue;
      if (this.isPromotedRow(row)) continue;
      const postId = this.getRowPostId(row);
      if (postId) return { row, postId };
    }
    return null;
  }

  /**
   * The row's own post id, from its timestamp permalink (first <time> inside a status link)
   */
  getRowPostId(row) {
    const link = row.querySelector('a[href*="/status/"] time')?.closest('a') ||
      row.querySelector('a[href*="/status/"]');
    return link?.getAttribute('href').match(/\/status\/(\d+)/)?.[1] || null;
  }

  /**
   * ponytail: text heuristic for ad rows ("Ad"/"Promoted" label); replace with a real
   * marker once we see one in the live DOM.
   */
  isPromotedRow(row) {
    for (const el of row.querySelectorAll('span, div')) {
      if (el.childElementCount === 0) {
        const text = el.textContent.trim();
        if (text === 'Ad' || text === 'Promoted') return true;
      }
    }
    return false;
  }

  /**
   * Keep a mid-feed card attached to its post while X virtualizes rows.
   * When the host row scrolls far away, X unmounts the <li> and our card goes with it
   * (card.parentElement is still the detached li). When X mounts that post's row again,
   * re-append the card. card.remove() (dismiss, navigation, replace) leaves
   * parentElement null, which ends the watch.
   */
  watchAnchor(cell, postId) {
    const root = document.querySelector('main') || document.body;
    const observer = new MutationObserver(() => {
      if (!cell.parentElement) {
        this.stopAnchorWatch();
        return;
      }
      if (cell.isConnected) return;

      const feedList = this.findFeedList();
      if (!feedList) return;
      for (const row of feedList.querySelectorAll(':scope > li[data-index]')) {
        if (this.getRowPostId(row) === postId) {
          row.appendChild(cell);
          log('Re-attached mid-feed card to post', postId);
          return;
        }
      }
    });
    observer.observe(root, { childList: true, subtree: true });
    this.anchorWatch = { cell, postId, observer };
  }

  stopAnchorWatch() {
    if (this.anchorWatch) {
      this.anchorWatch.observer.disconnect();
      this.anchorWatch = null;
    }
  }

  /**
   * Detect theme mode - returns 'light', 'dim', or 'dark'
   */
  getThemeMode() {
    const bg = getComputedStyle(document.body).backgroundColor;
    if (bg) {
      const rgb = bg.match(/\d+/g);
      if (rgb && rgb.length >= 3) {
        const r = parseInt(rgb[0]);
        const g = parseInt(rgb[1]);
        const b = parseInt(rgb[2]);

        // X light mode: white (#fff = 255,255,255)
        if (r > 200 && g > 200 && b > 200) {
          log(`Body background RGB: ${r},${g},${b} - theme: light`);
          return 'light';
        }

        // X dim mode: dark blue (#15202b = 21,32,43)
        // Check if blue component is noticeably higher than others
        if (r < 50 && g < 50 && b > 30 && b < 60) {
          log(`Body background RGB: ${r},${g},${b} - theme: dim`);
          return 'dim';
        }

        // X dark mode: black (#000 = 0,0,0)
        if (r < 30 && g < 30 && b < 30) {
          log(`Body background RGB: ${r},${g},${b} - theme: dark`);
          return 'dark';
        }

        // Fallback for any other dark-ish color
        if (r < 128 && g < 128 && b < 128) {
          log(`Body background RGB: ${r},${g},${b} - theme: dark (fallback)`);
          return 'dark';
        }
      }
    }

    log('Could not detect theme, defaulting to light');
    return 'light';
  }

  /**
   * Detect dark mode - check X's actual background color
   */
  isDarkMode() {
    const theme = this.getThemeMode();
    return theme === 'dark' || theme === 'dim';
  }

  /**
   * Create bookmark cell with full UI
   */
  createBookmarkCell(bookmark) {
    log('Creating cell for bookmark:', bookmark.id);
    log('Bookmark data keys:', Object.keys(bookmark || {}));
    log('Author data:', bookmark.author ? JSON.stringify(bookmark.author) : 'NO AUTHOR');
    log('Text:', bookmark.text ? bookmark.text.substring(0, 100) : 'NO TEXT');

    // Validate and provide fallbacks
    const authorName = bookmark.author?.name || bookmark.authorName || 'Unknown';
    const authorHandle = bookmark.author?.screen_name || bookmark.authorHandle || 'unknown';
    // Normalized media ({type,url,...}); bookmarks synced before v1.1.9 stored X's raw
    // entities (media_url_https) - accept both until they're re-synced
    const media = (Array.isArray(bookmark.media) ? bookmark.media : [])
      .map(m => (m && !m.url && m.media_url_https
        ? { type: m.type, url: m.media_url_https, width: m.original_info?.width, height: m.original_info?.height, alt: m.ext_alt_text || '' }
        : m))
      .filter(m => m?.url);
    // Media-only posts have no text; don't show a placeholder for them
    const bookmarkText = bookmark.text || bookmark.full_text || (media.length ? '' : 'No text available');

    log(`Resolved - Name: ${authorName}, Handle: ${authorHandle}, Text length: ${bookmarkText.length}`);

    if (!bookmark.id) {
      logError('Bookmark missing ID');
      return null;
    }

    const tweetUrl = `https://x.com/${authorHandle}/status/${bookmark.id}`;
    const themeMode = this.getThemeMode();
    const isDark = themeMode === 'dark' || themeMode === 'dim';
    log(`Theme mode: ${themeMode}, isDark: ${isDark}`);

    const textColor = isDark ? '#e7e9ea' : '#0f1419';
    const secondaryColor = isDark ? '#71767b' : '#536471';
    const borderColor = isDark ? '#2f3336' : '#eff3f4';
    // Use actual background color to support Light, Dim (#15202b), and Dark (#000000)
    const bgColor = getComputedStyle(document.body).backgroundColor || (isDark ? '#000000' : '#ffffff');
    log(`Using colors - bg: ${bgColor}, text: ${textColor}`);

    const avatarUrl = bookmark.author?.profile_image_url ||
      'https://abs.twimg.com/sticky/default_profile_images/default_profile_normal.png';
    const timeAgo = formatRelativeTime(bookmark.created_at || new Date().toISOString());

    // Create cell - must be a proper block element in document flow
    const cell = document.createElement('div');
    cell.setAttribute('data-resurfaced-inner', 'true');

    // Soft gradient from left (Twitter blue) fading to transparent
    // Light: subtle & narrower, Dim: intermediate, Dark: stronger for visibility
    const gradientSettings = {
      light: { start: 0.05, mid: 0.02, width: 40 },
      dim: { start: 0.08, mid: 0.04, width: 50 },
      dark: { start: 0.12, mid: 0.06, width: 50 }
    };
    const { start: gradientOpacity, mid: gradientMidOpacity, width: gradientWidth } = gradientSettings[themeMode];
    const midPoint = gradientWidth / 2;
    const gradientBg = `linear-gradient(90deg, rgba(29, 155, 240, ${gradientOpacity}) 0%, rgba(29, 155, 240, ${gradientMidOpacity}) ${midPoint}%, transparent ${gradientWidth}%)`;

    cell.style.cssText = `
      background: ${gradientBg}, ${bgColor} !important;
      padding: 12px 16px 12px 13px !important;
      display: block !important;
      position: relative !important;
      visibility: visible !important;
      opacity: 1 !important;
      min-height: 100px !important;
      border-left: 3px solid #1d9bf0 !important;
      border-bottom: 1px solid ${borderColor} !important;
      margin: 0 !important;
      width: 100% !important;
      box-sizing: border-box !important;
      overflow: visible !important;
      z-index: 1 !important;
      font-family: TwitterChirp, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif !important;
    `;
    log('Cell styles applied with gradient, bgColor:', bgColor);

    // Main container (2 columns)
    const mainContainer = document.createElement('div');
    mainContainer.style.cssText = 'display: flex; gap: 12px; cursor: pointer;';

    // Avatar column
    const avatarColumn = document.createElement('div');
    avatarColumn.style.cssText = 'flex-shrink: 0;';

    const avatarImg = document.createElement('img');
    avatarImg.src = avatarUrl;
    avatarImg.alt = authorName;
    avatarImg.style.cssText = 'width: 40px; height: 40px; border-radius: 50%; object-fit: cover;';
    avatarImg.onerror = () => { avatarImg.src = 'https://abs.twimg.com/sticky/default_profile_images/default_profile_normal.png'; };
    avatarColumn.appendChild(avatarImg);

    // Content column
    const contentColumn = document.createElement('div');
    contentColumn.style.cssText = 'flex: 1; min-width: 0;';

    // Header (name, handle, time, chip)
    const headerDiv = document.createElement('div');
    headerDiv.style.cssText = 'display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 2px;';

    const nameSpan = document.createElement('span');
    nameSpan.textContent = authorName;
    nameSpan.style.cssText = `font-weight: 700; font-size: 15px; color: ${textColor};`;

    const handleSpan = document.createElement('span');
    handleSpan.textContent = '@' + authorHandle;
    handleSpan.style.cssText = `font-size: 15px; color: ${secondaryColor};`;

    const dotSpan = document.createElement('span');
    dotSpan.textContent = ' · ';
    dotSpan.style.cssText = `color: ${secondaryColor};`;

    const timeSpan = document.createElement('span');
    timeSpan.textContent = timeAgo;
    timeSpan.style.cssText = `font-size: 15px; color: ${secondaryColor};`;

    const chipSpan = document.createElement('span');
    chipSpan.textContent = 'Resurfaced';
    // Theme-based chip styling: Light (subtle), Dim (intermediate), Dark (stronger)
    const chipStyles = {
      light: { bg: 'rgba(29, 155, 240, 0.1)', color: '#1d9bf0', border: 'none' },
      dim: { bg: 'rgba(29, 155, 240, 0.18)', color: '#8ecdf8', border: '1px solid rgba(29, 155, 240, 0.3)' },
      dark: { bg: 'rgba(29, 155, 240, 0.25)', color: '#8ecdf8', border: '1px solid rgba(29, 155, 240, 0.4)' }
    };
    const { bg: chipBg, color: chipColor, border: chipBorder } = chipStyles[themeMode];
    chipSpan.style.cssText = `
      margin-left: 8px;
      padding: 2px 8px;
      background: ${chipBg};
      border: ${chipBorder};
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      color: ${chipColor};
    `;

    headerDiv.appendChild(nameSpan);
    headerDiv.appendChild(handleSpan);
    headerDiv.appendChild(dotSpan);
    headerDiv.appendChild(timeSpan);
    headerDiv.appendChild(chipSpan);

    // Tweet text
    const textDiv = document.createElement('div');
    textDiv.style.cssText = `
      margin-top: 4px;
      font-size: 15px;
      line-height: 20px;
      color: ${textColor};
      white-space: pre-wrap;
      word-wrap: break-word;
    `;
    const textBody = document.createElement('span');
    const preview = this.truncatePostText(bookmarkText);
    textBody.textContent = preview ?? bookmarkText;
    textDiv.appendChild(textBody);

    // Long posts: show X's short version with "Show more", expand in place on click
    if (preview) {
      const showMore = document.createElement('button');
      showMore.type = 'button';
      showMore.textContent = 'Show more';
      showMore.style.cssText = `
        display: block;
        margin-top: 2px;
        padding: 0;
        border: 0;
        background: none;
        font: inherit;
        color: rgb(29, 155, 240);
        cursor: pointer;
      `;
      showMore.addEventListener('mouseenter', () => { showMore.style.textDecoration = 'underline'; });
      showMore.addEventListener('mouseleave', () => { showMore.style.textDecoration = 'none'; });
      showMore.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        textBody.textContent = bookmarkText;
        showMore.remove();
      });
      textDiv.appendChild(showMore);
    }

    // Action bar with fallback metrics
    const metrics = bookmark.metrics || { reply_count: 0, retweet_count: 0, favorite_count: 0, view_count: 0 };
    const actionBar = this.createActionBar(metrics, tweetUrl, secondaryColor);

    // Assemble
    contentColumn.appendChild(headerDiv);
    if (bookmarkText) contentColumn.appendChild(textDiv);
    if (media.length) contentColumn.appendChild(this.createMediaGrid(media, tweetUrl, isDark));
    contentColumn.appendChild(actionBar);

    mainContainer.appendChild(avatarColumn);
    mainContainer.appendChild(contentColumn);

    cell.appendChild(mainContainer);

    // Dismiss (×) button — quarantines the bookmark and removes the cell
    const dismissButton = this.createDismissButton(bookmark.id, cell, secondaryColor, isDark);
    cell.appendChild(dismissButton);

    // Click handler - open in same tab like native X behavior
    cell.addEventListener('click', (e) => {
      if (e.target.closest('[role="button"]')) return;
      window.location.href = tweetUrl;
    });

    return cell;
  }

  /**
   * Create dismiss button that quarantines the bookmark and collapses the cell.
   */
  createDismissButton(bookmarkId, cell, secondaryColor, isDark) {
    const button = document.createElement('div');
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', 'Dismiss this resurfaced post');
    button.setAttribute('tabindex', '0');
    button.setAttribute('data-resurfacer-dismiss', 'true');

    const hoverBg = isDark ? 'rgba(239, 243, 244, 0.1)' : 'rgba(15, 20, 25, 0.1)';
    button.style.cssText = `
      position: absolute;
      top: 8px;
      right: 8px;
      width: 28px;
      height: 28px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      cursor: pointer;
      color: ${secondaryColor};
      transition: background-color 0.15s ease, color 0.15s ease;
      z-index: 2;
    `;

    // SVG × icon — matches X's iconography style
    button.innerHTML = `
      <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
        <path d="M10.59 12 4.54 5.96l1.42-1.42L12 10.59l6.04-6.05 1.42 1.42L13.41 12l6.05 6.04-1.42 1.42L12 13.41l-6.04 6.05-1.42-1.42L10.59 12z"/>
      </svg>
    `;

    button.addEventListener('mouseenter', () => {
      button.style.backgroundColor = hoverBg;
      button.style.color = '#1d9bf0';
    });
    button.addEventListener('mouseleave', () => {
      button.style.backgroundColor = 'transparent';
      button.style.color = secondaryColor;
    });

    const dismiss = (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.dismissCell(bookmarkId, cell);
    };

    button.addEventListener('click', dismiss);
    button.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') dismiss(e);
    });

    return button;
  }

  /**
   * Animate cell collapse, then remove from DOM. Quarantine in storage in parallel.
   */
  dismissCell(bookmarkId, cell) {
    // Fire-and-forget — don't block UI on storage write
    chrome.runtime.sendMessage({
      type: MESSAGE_TYPES.DISMISS_BOOKMARK,
      bookmarkId
    }).catch((err) => logError('Dismiss message failed:', err));

    const startHeight = cell.getBoundingClientRect().height;
    cell.style.setProperty('max-height', `${startHeight}px`, 'important');
    cell.style.setProperty('overflow', 'hidden', 'important');
    cell.style.setProperty('transition', 'max-height 0.25s ease, opacity 0.2s ease, padding 0.25s ease, border-width 0.25s ease', 'important');

    requestAnimationFrame(() => {
      cell.style.setProperty('max-height', '0px', 'important');
      cell.style.setProperty('opacity', '0', 'important');
      cell.style.setProperty('padding-top', '0', 'important');
      cell.style.setProperty('padding-bottom', '0', 'important');
      cell.style.setProperty('border-bottom-width', '0', 'important');
      cell.style.setProperty('min-height', '0', 'important');
    });

    setTimeout(() => {
      cell.remove();
    }, 280);
  }

  /**
   * Media like X's feed: 1 item keeps its aspect ratio (capped), 2 side by side,
   * 3 = one tall + two stacked, 4 = 2x2. Videos/GIFs show their poster with a play badge.
   * Clicking opens the post (photos open X's photo viewer).
   */
  createMediaGrid(media, tweetUrl, isDark) {
    const items = media.slice(0, 4);
    const outline = isDark ? '#2f3336' : '#cfd9de';
    const grid = document.createElement('div');
    grid.style.cssText = `
      margin-top: 12px;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: inset 0 0 0 1px ${outline};
      display: grid;
      gap: 2px;
      position: relative;
    `;

    if (items.length === 1) {
      const { width, height } = items[0];
      const ratio = width && height ? width / height : 16 / 9;
      // X caps very tall media; keep it between 5:4-ish portrait and wide
      grid.style.aspectRatio = String(Math.max(ratio, 0.75));
      grid.style.maxHeight = '510px';
    } else {
      grid.style.aspectRatio = '16 / 9';
      grid.style.gridTemplateColumns = '1fr 1fr';
      grid.style.gridTemplateRows = items.length === 2 ? '1fr' : '1fr 1fr';
    }

    items.forEach((item, i) => {
      const tile = document.createElement('a');
      const isVideo = item.type === 'video' || item.type === 'animated_gif';
      tile.href = isVideo ? tweetUrl : `${tweetUrl}/photo/${i + 1}`;
      tile.setAttribute('aria-label', item.alt || (isVideo ? 'Video' : 'Image'));
      tile.style.cssText = `
        position: relative;
        display: block;
        min-height: 0;
        background: ${isDark ? '#16181c' : '#f7f9f9'};
      `;
      if (items.length === 3 && i === 0) tile.style.gridRow = '1 / span 2';

      const img = document.createElement('img');
      img.src = `${item.url}?format=jpg&name=${items.length === 1 ? 'medium' : 'small'}`;
      img.alt = item.alt || '';
      img.loading = 'lazy';
      img.draggable = false;
      img.style.cssText = 'width: 100%; height: 100%; object-fit: cover; display: block;';
      tile.appendChild(img);

      if (isVideo) {
        const badge = document.createElement('div');
        badge.setAttribute('aria-hidden', 'true');
        badge.innerHTML = item.type === 'animated_gif'
          ? '<span style="font: 700 13px/1 sans-serif; color: #fff;">GIF</span>'
          : '<svg viewBox="0 0 24 24" style="width: 28px; height: 28px; fill: #fff; margin-left: 3px;"><path d="M21 12L4 2v20l17-10z"/></svg>';
        badge.style.cssText = `
          position: absolute;
          ${item.type === 'animated_gif' ? 'left: 12px; bottom: 12px; padding: 4px 6px; border-radius: 4px;' : 'left: 50%; top: 50%; width: 60px; height: 60px; transform: translate(-50%, -50%); border-radius: 50%; border: 4px solid #fff;'}
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(29, 155, 240, 0.95);
        `;
        if (item.type === 'animated_gif') badge.style.background = 'rgba(0, 0, 0, 0.75)';
        tile.appendChild(badge);
      }

      tile.addEventListener('click', (e) => e.stopPropagation());
      grid.appendChild(tile);
    });

    return grid;
  }

  /**
   * X's feed preview for long posts: first 280 characters, cut back to a word boundary,
   * then "…". Returns null when the text already fits (no "Show more" needed).
   * Counts code points so emoji aren't split.
   */
  truncatePostText(text, limit = 280) {
    const chars = Array.from(text);
    if (chars.length <= limit) return null;

    let cut = chars.slice(0, limit).join('');
    const lastSpace = cut.search(/\s\S*$/);
    if (lastSpace > limit - 40) cut = cut.slice(0, lastSpace); // don't split a word
    return cut.trimEnd() + '…';
  }

  /**
   * Create action bar with engagement buttons, matching X's 2026 client:
   * [Reply][Repost][Like][Views] in equal flex cells, then [Bookmark][Share] flush right.
   * The bar is pulled out by the pill padding (10px) so icons align with the text above.
   */
  createActionBar(metrics, tweetUrl, secondaryColor) {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'group');
    bar.style.cssText = 'display: flex; align-items: center; margin: 4px -10px 0; overflow: visible;';

    const cell = (button) => {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'flex: 1 1 0; min-width: 0; display: flex;';
      wrapper.appendChild(button);
      return wrapper;
    };

    const blue = { hoverColor: 'rgb(29, 155, 240)', hoverBg: 'rgba(29, 155, 240, 0.1)' };
    const common = { url: tweetUrl, baseColor: secondaryColor };

    bar.appendChild(cell(this.createActionButton({ label: 'Reply', count: metrics.reply_count, icon: X_ICONS.reply, ...blue, ...common })));
    bar.appendChild(cell(this.createActionButton({
      label: 'Repost', count: metrics.retweet_count, icon: X_ICONS.repost,
      hoverColor: 'rgb(0, 186, 124)', hoverBg: 'rgba(0, 186, 124, 0.1)', ...common
    })));
    bar.appendChild(cell(this.createActionButton({
      label: 'Like', count: metrics.favorite_count, icon: X_ICONS.heart,
      hoverColor: 'rgb(249, 24, 128)', hoverBg: 'rgba(249, 24, 128, 0.1)', ...common
    })));
    bar.appendChild(cell(this.createActionButton({ label: 'Views', count: metrics.view_count, icon: X_ICONS.views, ...blue, ...common })));

    // Bookmark (active: filled, brand blue) + Share, adjacent pills like X
    bar.appendChild(this.createActionButton({ label: 'Bookmark', icon: X_ICONS.bookmarkFill, filled: true, ...blue, ...common }));
    bar.appendChild(this.createActionButton({ label: 'Share', icon: X_ICONS.share, ...blue, ...common }));

    return bar;
  }

  /**
   * Create an engagement pill (X's md size: 36px tall, 10px side padding, 18.75px icon,
   * count 4px after the icon). Hover tints text + whole pill; press scales in slightly.
   */
  createActionButton({ label, count, icon, hoverColor, hoverBg, url, filled = false, baseColor }) {
    const ease = 'cubic-bezier(0.22, 1, 0.36, 1)';
    const button = document.createElement('div');
    button.setAttribute('role', 'button');
    button.setAttribute('aria-label', count ? `${count} ${label}` : label);
    button.setAttribute('tabindex', '0');
    button.style.cssText = `
      display: inline-flex;
      align-items: center;
      height: 36px;
      padding: 0 10px;
      border-radius: 9999px;
      cursor: pointer;
      color: ${filled ? hoverColor : baseColor};
      transition: color 150ms ${ease}, background-color 150ms ${ease}, transform 120ms ${ease};
    `;

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'width: 18.75px; height: 18.75px; flex-shrink: 0; fill: currentColor;';
    for (const d of icon) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    }
    button.appendChild(svg);

    if (count && count > 0) {
      const countSpan = document.createElement('span');
      countSpan.textContent = formatCount(count);
      countSpan.style.cssText = 'font-size: 13px; line-height: 16px; padding-left: 4px; font-variant-numeric: tabular-nums;';
      button.appendChild(countSpan);
    }

    button.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.location.href = url;
    });

    button.addEventListener('mouseenter', () => {
      button.style.color = hoverColor;
      button.style.backgroundColor = hoverBg;
    });

    button.addEventListener('mouseleave', () => {
      button.style.color = filled ? hoverColor : baseColor;
      button.style.backgroundColor = 'transparent';
      button.style.transform = '';
    });

    button.addEventListener('pointerdown', () => { button.style.transform = 'scale(0.98)'; });
    button.addEventListener('pointerup', () => { button.style.transform = ''; });

    return button;
  }
}

// X's 2026 web client icon set (SVG sprite symbols from the x-web bundle, 24x24)
const X_ICONS = {
  reply: ['M1.75 10a8 8 0 0 1 8-8h4.37a8.13 8.13 0 0 1 3.93 15.24L10 21.7V18h-.07a8 8 0 0 1-8.18-8m2 0a6 6 0 0 0 6.14 6H12v2.3l5.09-2.8A6.13 6.13 0 0 0 14.12 4H9.75a6 6 0 0 0-6 6'],
  repost: ['M13.1 4q1.65-.01 2.71.06c.73.06 1.37.18 1.96.48a5 5 0 0 1 2.19 2.19 5 5 0 0 1 .48 1.96q.08 1.06.06 2.71v5.05l2.07-1.93 1.36 1.46-4.43 4.14-4.43-4.14 1.36-1.46 2.07 1.93V11.4c0-1.14 0-1.93-.05-2.55a3 3 0 0 0-.27-1.21 3 3 0 0 0-1.32-1.31 3 3 0 0 0-1.21-.28C15.03 6 14.24 6 13.1 6H11V4zM8.93 8.02 7.57 9.48 5.5 7.55v5.05c0 1.14 0 1.93.05 2.55.05.6.15.95.28 1.21a3 3 0 0 0 1.31 1.31c.26.14.61.23 1.22.28s1.4.05 2.54.05H13v2h-2.1q-1.64.02-2.7-.06a5 5 0 0 1-1.97-.48 5 5 0 0 1-2.18-2.19 5 5 0 0 1-.49-1.96q-.08-1.06-.06-2.7V7.54L1.43 9.48.07 8.02 4.5 3.88z'],
  heart: ['M17.06 3a5.7 5.7 0 0 1 4.81 3.16c.94 1.9.89 4.36-.54 6.98-1.42 2.61-4.2 5.4-8.83 8.09l-.5.29-.5-.3c-4.62-2.68-7.4-5.47-8.83-8.08S1.2 8.05 2.13 6.16a5.7 5.7 0 0 1 4.8-3.15c1.75-.09 3.56.6 5.07 2.15a6.6 6.6 0 0 1 5.06-2.15m-.1 2c-1.3-.06-2.86.55-4.15 2.3L12 8.4l-.81-1.1C9.9 5.55 8.35 4.94 7.04 5a3.7 3.7 0 0 0-3.12 2.05c-.6 1.2-.67 2.97.5 5.14 1.15 2.1 3.47 4.53 7.58 7 4.1-2.47 6.43-4.9 7.57-7 1.18-2.17 1.1-3.94.5-5.14A3.7 3.7 0 0 0 16.98 5'],
  views: ['M6 21H4V11h2zm4.66 0h-2V3h2zm4.67 0h-2v-7h2zM20 21h-2V8h2z'],
  bookmarkFill: ['M15.5 2q1.02-.01 1.72.04c.48.04.94.12 1.37.34.66.34 1.2.87 1.53 1.53.22.43.3.89.34 1.37q.05.7.04 1.72v14.67L12 17.13l-8.5 4.54V7q-.01-1.03.04-1.72c.04-.48.12-.94.34-1.37a3.5 3.5 0 0 1 1.53-1.53c.43-.22.89-.3 1.37-.34q.7-.05 1.72-.04z'],
  share: [
    'M5 16c0 .72 0 1.2.03 1.56s.08.52.13.62q.23.43.66.66c.1.05.26.1.62.13.37.03.84.03 1.56.03h8c.72 0 1.2 0 1.56-.03s.52-.08.62-.13q.43-.23.66-.66c.05-.1.1-.26.13-.62.03-.37.03-.84.03-1.56v-2h2v2q.01 1.02-.04 1.72a4 4 0 0 1-.34 1.37 3.5 3.5 0 0 1-1.53 1.53c-.43.22-.89.3-1.37.34q-.7.05-1.72.04H8q-1.03.01-1.72-.04a4 4 0 0 1-1.37-.34 3.5 3.5 0 0 1-1.53-1.53 4 4 0 0 1-.34-1.37Q2.99 17.02 3 16v-2h2z',
    'm17.7 8.04-1.4 1.42-3.3-3.3V16h-2V6.16l-3.3 3.3-1.4-1.42 5.7-5.7z'
  ]
};

