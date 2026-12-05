/*
 * YTBlock page-world helper.
 * Runs in the page's own JS context ("world": "MAIN") because a video's
 * category lives in YouTube's player data, which the isolated content script
 * cannot read. For the current /watch video it publishes
 *   <html data-ytblock-video="<id>" data-ytblock-category="<category>">
 * and fires a `ytblock-category` event on document so content.js can react.
 */
(function () {
  "use strict";

  // The whole YouTube Music site counts as music; content.js checks the host.
  if (location.hostname === "music.youtube.com") return;

  const RETRY_MS = 250;
  const MAX_TRIES = 40; // give up after ~10s; content.js then treats it as non-music

  let timer = null;

  function urlVideoId() {
    if (location.pathname !== "/watch") return null;
    return new URLSearchParams(location.search).get("v");
  }

  function videoIdOf(pr) {
    return pr && pr.videoDetails ? pr.videoDetails.videoId : null;
  }

  function categoryOf(pr) {
    const mf = pr && pr.microformat && pr.microformat.playerMicroformatRenderer;
    return (mf && mf.category) || "";
  }

  // Player responses that might describe the current video, freshest first.
  function candidates(detail) {
    const out = [];
    if (detail && detail.response) out.push(detail.response.playerResponse);
    const player = document.getElementById("movie_player");
    try {
      if (player && player.getPlayerResponse) out.push(player.getPlayerResponse());
    } catch (e) {
      /* ignore */
    }
    out.push(window.ytInitialPlayerResponse);
    return out;
  }

  function publish(vid, category) {
    const root = document.documentElement;
    if (
      root.getAttribute("data-ytblock-video") === vid &&
      root.getAttribute("data-ytblock-category") === category
    ) {
      return;
    }
    root.setAttribute("data-ytblock-video", vid);
    root.setAttribute("data-ytblock-category", category);
    document.dispatchEvent(new Event("ytblock-category"));
  }

  // True once there's nothing left to resolve for the current URL.
  function tryResolve(detail) {
    const vid = urlVideoId();
    if (!vid) return true;
    const prs = candidates(detail);
    for (let i = 0; i < prs.length; i++) {
      // Only trust data whose video id matches the URL; the others may be stale.
      if (videoIdOf(prs[i]) === vid) {
        publish(vid, categoryOf(prs[i]));
        return true;
      }
    }
    return false;
  }

  function resolve(detail) {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
    if (tryResolve(detail)) return;
    let tries = 0;
    timer = setInterval(function () {
      if (tryResolve() || ++tries >= MAX_TRIES) {
        clearInterval(timer);
        timer = null;
      }
    }, RETRY_MS);
  }

  window.addEventListener(
    "yt-navigate-finish",
    function (e) {
      resolve(e.detail);
    },
    true
  );
  document.addEventListener("DOMContentLoaded", function () {
    resolve();
  });
})();
