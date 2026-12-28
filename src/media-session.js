// Shows the radio on the lock screen and accepts buttons there, on headsets and on keyboards.
const ICON = { src: "/icon-512.png", sizes: "512x512", type: "image/png" };

export function initMediaSession({ onPlay, onPause, onPrevious, onNext }) {
  const session = navigator.mediaSession;
  if (!session || typeof MediaMetadata === "undefined") return { setTrack() {}, setPlaying() {} };
  let shown = "";
  const actions = { play: onPlay, pause: onPause, stop: onPause, previoustrack: onPrevious, nexttrack: onNext };
  for (const [action, handler] of Object.entries(actions)) {
    try { session.setActionHandler(action, handler); } catch {} // Not every browser knows every action.
  }
  return {
    setTrack({ title, artist, station, cover }) {
      const key = JSON.stringify([title, artist, station, cover]);
      if (key === shown) return;
      shown = key;
      session.metadata = new MediaMetadata({ title, artist, album: station, artwork: [cover ? { src: cover } : ICON] });
    },
    setPlaying(playing) { session.playbackState = playing ? "playing" : "paused"; }
  };
}
