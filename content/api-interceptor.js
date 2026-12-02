/**
 * X Bookmark Resurfacer - API Interceptor
 * Runs in page context to intercept X's GraphQL API calls
 */

(function() {
  'use strict';

  // Old client: x.com/i/api/graphql/<id>/Bookmarks
  // New client (2026): api.x.com/graphql/<id>/BookmarkTimeline
  const BOOKMARKS_URL_RE = /\/graphql\/([A-Za-z0-9_-]+)\/(Bookmarks|BookmarkTimeline)(?:\?|$)/;
  const log = (...args) => console.log('[X Bookmark Resurfacer - Interceptor]', ...args);

  /**
   * Match a bookmarks GraphQL URL, returns { queryId, operationName } or null
   */
  function matchBookmarksUrl(url) {
    const match = url && url.match(BOOKMARKS_URL_RE);
    return match ? { queryId: match[1], operationName: match[2] } : null;
  }

  /**
   * Normalize fetch/XHR url argument (string, URL, or Request) to a string
   */
  function toUrlString(url) {
    if (!url) return '';
    if (typeof url === 'string') return url;
    return url.url || String(url);
  }

  /**
   * Post discovered query info + response data to the content script
   */
  function report(urlString, match, data) {
    log('Detected Bookmarks API call:', match.operationName, match.queryId);
    window.postMessage({
      type: 'BOOKMARK_QUERY_ID_DISCOVERED',
      queryId: match.queryId,
      operationName: match.operationName,
      url: urlString
    }, '*');

    if (data) {
      window.postMessage({
        type: 'BOOKMARKS_INTERCEPTED',
        data: data,
        queryId: match.queryId
      }, '*');
      log('Bookmark data sent to content script');
    }
  }

  // Store original fetch
  const originalFetch = window.fetch;

  // Override fetch to intercept bookmark API calls
  window.fetch = async function(...args) {
    const urlString = toUrlString(args[0]);

    // Call original fetch
    const response = await originalFetch.apply(this, args);

    const match = matchBookmarksUrl(urlString);
    if (match) {
      try {
        const data = await response.clone().json();
        report(urlString, match, data);
      } catch (error) {
        report(urlString, match, null); // still cache the query ID
        console.error('[X Bookmark Resurfacer - Interceptor] Parse error:', error);
      }
    }

    return response;
  };

  // Also intercept XMLHttpRequest for compatibility
  const originalXHROpen = XMLHttpRequest.prototype.open;
  const originalXHRSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function(method, url, ...rest) {
    this._interceptedUrl = toUrlString(url);
    return originalXHROpen.apply(this, [method, url, ...rest]);
  };

  XMLHttpRequest.prototype.send = function(...args) {
    const match = matchBookmarksUrl(this._interceptedUrl);
    if (match) {
      const urlString = this._interceptedUrl;
      this.addEventListener('load', function() {
        try {
          report(urlString, match, JSON.parse(this.responseText));
        } catch (error) {
          console.error('[X Bookmark Resurfacer - Interceptor] XHR parse error:', error);
        }
      });
    }

    return originalXHRSend.apply(this, args);
  };

  log('API interception ready');
})();
