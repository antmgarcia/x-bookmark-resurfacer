/**
 * X Bookmark Resurfacer - Helper Functions
 * Utility functions used throughout the extension
 */

/**
 * Log message with extension prefix
 */
function log(...args) {
  console.log('[X Bookmark Resurfacer]', ...args);
}

/**
 * Log error with extension prefix
 */
function logError(...args) {
  console.error('[X Bookmark Resurfacer]', ...args);
}

/**
 * Generate random integer between min and max (inclusive)
 */
function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Check if enough time has passed since last resurface
 */
function canResurface(lastResurfacedAt, minHours) {
  if (!lastResurfacedAt) return true;
  const lastTime = new Date(lastResurfacedAt);
  const now = new Date();
  const hoursPassed = (now - lastTime) / (1000 * 60 * 60);
  return hoursPassed >= minHours;
}

/**
 * Format timestamp to relative time (e.g., "2h", "3d")
 */
function formatRelativeTime(timestamp) {
  const date = new Date(timestamp);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 0) return '0s';
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo`;
  const years = Math.floor(days / 365);
  return `${years}y`;
}

/**
 * Wait for element to appear in DOM
 */
function waitForElement(selector, timeout = 5000) {
  return new Promise((resolve, reject) => {
    const element = document.querySelector(selector);
    if (element) return resolve(element);

    const observer = new MutationObserver(() => {
      const element = document.querySelector(selector);
      if (element) {
        observer.disconnect();
        resolve(element);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });

    setTimeout(() => {
      observer.disconnect();
      reject(new Error(`Element ${selector} not found within ${timeout}ms`));
    }, timeout);
  });
}

/**
 * Extract tweets from X's GraphQL bookmarks response
 */
function extractTweetsFromBookmarksResponse(data) {
  try {
    const instructions = data?.data?.bookmark_timeline_v2?.timeline?.instructions || [];
    const tweets = [];

    for (const instruction of instructions) {
      // New client (Relay) tags unions with __typename instead of type
      if ((instruction.type || instruction.__typename) !== 'TimelineAddEntries') continue;

      const entries = instruction.entries || [];

      for (const entry of entries) {
        // Old: entryId + content.itemContent; new client (2026): entry_id + content.content
        if (!(entry.entryId || entry.entry_id)?.startsWith('tweet-')) continue;

        const itemContent = entry.content?.itemContent || entry.content?.content;
        const tweetResult = itemContent?.tweet_results?.result;
        if (!tweetResult) continue;

        const tweet = tweetResult.tweet || tweetResult;
        if (!tweet?.rest_id) continue;

        // Old client: everything in tweet.legacy. New client (2026): text/date in
        // tweet.details, counts in tweet.counts, long posts in details.note_tweet.
        const legacy = tweet.legacy || {};
        const details = tweet.details || {};
        const counts = tweet.counts || {};
        const noteText = (details.note_tweet || tweet.note_tweet)?.note_tweet_results?.result?.text;
        // Media: new client tweet.media_entities2, old client legacy.extended_entities/entities
        const mediaSource = tweet.media_entities2 || legacy.extended_entities?.media || legacy.entities?.media || [];
        const media = mediaSource
          .filter(m => m?.media_url_https)
          .map(m => ({
            type: m.type || 'photo', // photo | video | animated_gif
            url: m.media_url_https,
            width: m.original_info?.width || null,
            height: m.original_info?.height || null,
            alt: m.ext_alt_text || ''
          }));

        // Display text: drop the trailing t.co link X appends for attached media
        // (display_text_range, code points); long posts (note_tweet) don't carry it
        let text = noteText || details.full_text || legacy.full_text || '';
        const range = details.display_text_range || legacy.display_text_range;
        if (!noteText && Array.isArray(range) && range.length === 2) {
          text = Array.from(text).slice(range[0], range[1]).join('');
        } else if (media.length > 0) {
          text = text.replace(/\s*https:\/\/t\.co\/\w+\s*$/, '');
        }

        const createdAt = legacy.created_at ||
          (details.created_at_ms ? new Date(Number(details.created_at_ms)).toISOString() : null);
        const userResult = tweet.core?.user_results?.result;

        if (!userResult) continue;

        const userCore = userResult.core;
        const userLegacy = userResult.legacy;

        const authorName = userCore?.name || userLegacy?.name;
        const authorScreenName = userCore?.screen_name || userLegacy?.screen_name;
        const authorId = userResult.rest_id || userLegacy?.id_str;
        const authorAvatar = userResult.avatar?.image_url || userLegacy?.profile_image_url_https;

        if (!authorName || !authorScreenName) continue;

        tweets.push({
          id: tweet.rest_id,
          text: text.trimEnd(),
          created_at: createdAt,
          author: {
            id: authorId,
            name: authorName,
            screen_name: authorScreenName,
            profile_image_url: authorAvatar
          },
          media,
          metrics: {
            reply_count: counts.reply_count ?? legacy.reply_count ?? 0,
            retweet_count: counts.retweet_count ?? legacy.retweet_count ?? 0,
            favorite_count: counts.favorite_count ?? legacy.favorite_count ?? 0,
            view_count: tweet.views?.count || 0
          },
          bookmark_added_at: new Date().toISOString(),
          last_resurfaced_at: null,
          resurfaced_count: 0
        });
      }
    }

    return tweets;
  } catch (error) {
    logError('Error extracting tweets:', error);
    return [];
  }
}

/**
 * Get the bottom pagination cursor from a bookmarks response (old or new client shape)
 */
function getBottomCursor(data) {
  const instructions = data?.data?.bookmark_timeline_v2?.timeline?.instructions || [];
  for (const instruction of instructions) {
    for (const entry of instruction.entries || []) {
      if ((entry.entryId || entry.entry_id)?.startsWith('cursor-bottom')) {
        return entry.content?.value || entry.content?.content?.value || null;
      }
    }
  }
  return null;
}

/**
 * Format count for display (e.g., 1200 -> "1.2K")
 */
function formatCount(count) {
  if (!count) return '';
  if (count < 1000) return count.toString();
  if (count < 1000000) return (count / 1000).toFixed(1).replace('.0', '') + 'K';
  return (count / 1000000).toFixed(1).replace('.0', '') + 'M';
}

/**
 * Debounce function
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
