/**
 * X Bookmark Resurfacer - Bookmark Fetcher
 * Direct API calls to X's GraphQL endpoint
 */

// Relay "provided variables" the new client adds to every BookmarkTimeline request
// (feature flags). Used only until we capture X's real values from an intercepted request.
// ponytail: copied from X's bundle (Dec 2026); refresh if X adds new ones and requests 400.
const BOOKMARK_TIMELINE_DEFAULT_VARIABLES = {
  __relay_internal__pv__xclientsfeaturesappviewerisloggedinrelayprovider: true,
  __relay_internal__pv__xclientsfeaturestranslationgroktranslatedpostenabledrelayprovider: false,
  __relay_internal__pv__replydownvoteenabledrelayprovider: false,
  __relay_internal__pv__xclientsfeaturestweetcomponentspostctapostctafetchenabledrelayprovider: false,
  __relay_internal__pv__xclientsfeaturestweetcomponentsgrokanalyzepostrelayprovider: false,
  __relay_internal__pv__xclientsfeaturestranslationnoteautotranslationenabledrelayprovider: false,
  __relay_internal__pv__liveeventpostcontextenabledrelayprovider: false,
  __relay_internal__pv__xclientsfeaturestweetsportspostcontextenabledrelayprovider: false,
  __relay_internal__pv__timelineuserbioautotranslationrelayprovider: false
};

class BookmarkFetcher {
  constructor() {
    // New client (2026) uses api.x.com/graphql/<id>/BookmarkTimeline; old ids kept for the old client
    this.fallbackQueries = [
      { id: 'PJzmTOLZfs70TxX8YLBq-A', operation: 'BookmarkTimeline' },
      { id: 'kg_eDwF_ttJXsAaMYczXWA', operation: 'Bookmarks' },
      { id: 'tmd4ifV8RHltzn8ymGg1aw', operation: 'Bookmarks' },
      { id: 'gkjsKepM6gl_HmFWoWKfgg', operation: 'Bookmarks' }
    ];

    this.authToken = 'AAAAAAAAAAAAAAAAAAAAANRILgAAAAAAnNwIzUejRCOuH5E6I8xnZz4puTs%3D1Zv7ttfk8LF81IUq16cHjhLTvJu4FA33AGWWjCpTnA';
    this.csrfToken = null;
    this.discoveredQueryId = null;
    this.operation = 'Bookmarks';
    this.extraVariables = null; // Relay provided variables captured from X's own request
  }

  /**
   * Extract CSRF token from cookies
   */
  extractCsrfToken() {
    try {
      const cookies = document.cookie.split(';');
      const ct0Cookie = cookies.find(c => c.trim().startsWith('ct0='));
      if (ct0Cookie) {
        this.csrfToken = ct0Cookie.split('=')[1];
        return true;
      }
      return false;
    } catch (error) {
      logError('Error extracting CSRF token:', error);
      return false;
    }
  }

  /**
   * Get cached query ID
   */
  async getCachedQueryId() {
    try {
      const result = await chrome.storage.local.get([
        'bookmarksQueryId', 'queryIdTimestamp', 'bookmarksOperation', 'bookmarksVariables'
      ]);

      if (result.bookmarksQueryId && result.queryIdTimestamp) {
        const ageHours = (Date.now() - result.queryIdTimestamp) / (1000 * 60 * 60);
        if (ageHours < 168) { // 7 days
          return {
            id: result.bookmarksQueryId,
            operation: result.bookmarksOperation === 'BookmarkTimeline' ? 'BookmarkTimeline' : 'Bookmarks',
            variables: result.bookmarksVariables || null
          };
        }
      }
      return null;
    } catch (error) {
      logError('Error getting cached query ID:', error);
      return null;
    }
  }

  /**
   * Cache a working query ID
   */
  async cacheQueryId(query) {
    try {
      await chrome.storage.local.set({
        bookmarksQueryId: query.id,
        bookmarksOperation: query.operation,
        queryIdTimestamp: Date.now()
      });
    } catch (error) {
      logError('Error caching query ID:', error);
    }
  }

  /**
   * Get GraphQL features object
   */
  getFeatures() {
    return {
      rweb_video_screen_enabled: false,
      profile_label_improvements_pcf_label_in_post_enabled: true,
      responsive_web_graphql_timeline_navigation_enabled: true,
      responsive_web_graphql_skip_user_profile_image_extensions_enabled: false,
      communities_web_enable_tweet_community_results_fetch: true,
      responsive_web_edit_tweet_api_enabled: true,
      graphql_is_translatable_rweb_tweet_is_translatable_enabled: true,
      view_counts_everywhere_api_enabled: true,
      longform_notetweets_consumption_enabled: true,
      responsive_web_twitter_article_tweet_consumption_enabled: true,
      freedom_of_speech_not_reach_fetch_enabled: true,
      standardized_nudges_misinfo: true,
      longform_notetweets_rich_text_read_enabled: true,
      longform_notetweets_inline_media_enabled: true,
      responsive_web_enhance_cards_enabled: false
    };
  }

  /**
   * Build GraphQL URL
   */
  buildBookmarksUrl(queryId, count = 20, cursor = null) {
    if (this.operation === 'BookmarkTimeline') {
      // New client: GET api.x.com, variables only (no features param)
      const variables = { ...(this.extraVariables || BOOKMARK_TIMELINE_DEFAULT_VARIABLES), count };
      if (cursor) variables.cursor = cursor;
      const params = new URLSearchParams({ variables: JSON.stringify(variables) });
      return `https://api.x.com/graphql/${queryId}/BookmarkTimeline?${params.toString()}`;
    }

    const variables = {
      count: count,
      includePromotedContent: true
    };

    if (cursor) {
      variables.cursor = cursor;
    }

    const params = new URLSearchParams({
      variables: JSON.stringify(variables),
      features: JSON.stringify(this.getFeatures())
    });

    return `https://x.com/i/api/graphql/${queryId}/Bookmarks?${params.toString()}`;
  }

  /**
   * Test if a query ID works
   */
  async testQueryId(query) {
    this.operation = query.operation;
    this.extraVariables = query.variables || null;
    try {
      const url = this.buildBookmarksUrl(query.id, 1);
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'authorization': `Bearer ${this.authToken}`,
          'content-type': 'application/json',
          'x-csrf-token': this.csrfToken,
          'x-twitter-active-user': 'yes',
          'x-twitter-auth-type': 'OAuth2Session'
        },
        credentials: 'include'
      });

      if (response.ok) {
        const data = await response.json();
        return !!data?.data?.bookmark_timeline_v2;
      }
      return false;
    } catch (error) {
      logError('Error testing query ID:', error);
      return false;
    }
  }

  /**
   * Find a working query ID
   */
  async findWorkingQueryId() {
    // Try cached ID first
    const cached = await this.getCachedQueryId();
    if (cached) {
      log('Using cached query ID');
      if (await this.testQueryId(cached)) {
        this.discoveredQueryId = cached.id;
        return cached.id;
      }
      log('Cached query ID failed, trying fallbacks');
    }

    // Try fallback IDs (testQueryId leaves this.operation set to the one that worked)
    for (const query of this.fallbackQueries) {
      log(`Testing query ID: ${query.id.substring(0, 8)}... (${query.operation})`);
      if (await this.testQueryId(query)) {
        log('Found working query ID');
        await this.cacheQueryId(query);
        this.discoveredQueryId = query.id;
        return query.id;
      }
    }

    return null;
  }

  /**
   * Fetch bookmarks from API
   */
  async fetchBookmarks(maxBookmarks = 20) {
    try {
      log('Starting bookmark fetch...');

      if (!this.csrfToken && !this.extractCsrfToken()) {
        logError('Could not extract CSRF token - may not be logged in');
        return [];
      }

      const queryId = await this.findWorkingQueryId();
      if (!queryId) {
        logError('No working query ID found');
        log('Visit https://x.com/i/history to capture bookmarks manually');
        return [];
      }

      const allBookmarks = [];
      let cursor = null;
      const maxPages = Math.ceil(maxBookmarks / 20);

      for (let page = 0; page < maxPages; page++) {
        const url = this.buildBookmarksUrl(queryId, 20, cursor);

        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 15000);

          const response = await fetch(url, {
            method: 'GET',
            headers: {
              'authorization': `Bearer ${this.authToken}`,
              'content-type': 'application/json',
              'x-csrf-token': this.csrfToken,
              'x-twitter-active-user': 'yes',
              'x-twitter-auth-type': 'OAuth2Session'
            },
            credentials: 'include',
            signal: controller.signal
          });

          clearTimeout(timeoutId);

          if (!response.ok) {
            logError(`HTTP ${response.status}`);
            if (response.status === 400 || response.status === 403) {
              await chrome.storage.local.remove(['bookmarksQueryId', 'queryIdTimestamp', 'bookmarksOperation', 'bookmarksVariables']);
            }
            break;
          }

          const data = await response.json();
          const tweets = extractTweetsFromBookmarksResponse(data);

          if (tweets.length === 0) break;

          allBookmarks.push(...tweets);
          log(`Fetched ${tweets.length} bookmarks (total: ${allBookmarks.length})`);

          if (allBookmarks.length >= maxBookmarks) break;

          // Get next cursor
          const nextCursor = getBottomCursor(data);
          if (!nextCursor || nextCursor === cursor) break;
          cursor = nextCursor;

          // Rate limiting
          await new Promise(r => setTimeout(r, 500));
        } catch (error) {
          if (error.name === 'AbortError') {
            logError('Request timed out');
          } else {
            logError('Fetch error:', error.message);
          }
          break;
        }
      }

      if (allBookmarks.length > 0) {
        log(`Successfully fetched ${allBookmarks.length} bookmarks`);
      }

      return allBookmarks.slice(0, maxBookmarks);
    } catch (error) {
      logError('Error fetching bookmarks:', error);
      return [];
    }
  }
}

// Export for use in content script
window.BookmarkFetcher = BookmarkFetcher;
