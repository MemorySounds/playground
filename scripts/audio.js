// Background music. The player is a flag at the window's left edge that
// slides out the deck: play button, progress line and time left. The <audio>
// element sits in the page shell, which spa.js never replaces, so the music
// carries on across pages. The styles follow data-open, data-playing and
// data-tucked on the player.
const player = document.querySelector('.audio-player');
const audio = document.getElementById('background-audio');
const flag = player.querySelector('.audio-flag');
const deck = player.querySelector('.audio-deck');
const progress = player.querySelector('.audio-progress');
const seek = progress.querySelector('input');
const timeLeft = player.querySelector('.audio-time');
const playButton = player.querySelector('.audio-play');

// ── Opening and closing ──────────────────────────────────────────────────
function setOpen(open) {
  player.toggleAttribute('data-open', open);
  flag.setAttribute('aria-expanded', String(open));
  flag.setAttribute('aria-label', open ? 'Hide the player' : 'Show the player');
  // Off-screen, its controls are skipped by the keyboard too.
  deck.inert = !open;
}

flag.addEventListener('click', () =>
  setOpen(!player.hasAttribute('data-open')),
);

// Pressing anywhere outside the player puts it away.
document.addEventListener('pointerdown', (e) => {
  if (player.hasAttribute('data-open') && !player.contains(e.target)) {
    setOpen(false);
  }
});

// Scrolling down tucks the flag away and scrolling up brings it back, so it
// doesn't sit over the text. The styles only do this on phones.
let lastY = window.scrollY;
window.addEventListener(
  'scroll',
  () => {
    const end = document.documentElement.scrollHeight - window.innerHeight;
    // Kept within the page, so bouncing past either end isn't movement.
    const y = Math.min(Math.max(window.scrollY, 0), end);
    // Ignore tiny movements from a resting finger.
    if (Math.abs(y - lastY) < 4) return;
    player.toggleAttribute('data-tucked', y > lastY);
    lastY = y;
  },
  { passive: true },
);

// ── Playing ──────────────────────────────────────────────────────────────
const play = () => audio.play().catch(() => {});

playButton.addEventListener('click', () =>
  audio.paused ? play() : audio.pause(),
);

// A file that can't be loaded leaves the button showing play.
audio.addEventListener('error', () => audio.pause());

// The button follows the audio, so a lock screen or media key updates it too.
function showPlaying() {
  player.toggleAttribute('data-playing', !audio.paused);
  playButton.setAttribute('aria-label', audio.paused ? 'Play' : 'Pause');
}
audio.addEventListener('play', showPlaying);
audio.addEventListener('pause', showPlaying);

// ── Progress line and time left ──────────────────────────────────────────
function formatTime(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function showTime() {
  if (!audio.duration) return;
  const share = audio.currentTime / audio.duration;
  progress.style.setProperty('--elapsed', share);
  seek.value = Math.round(share * 1000);
  timeLeft.textContent = formatTime(audio.duration - audio.currentTime);
}
audio.addEventListener('timeupdate', showTime);
audio.addEventListener('durationchange', showTime);

seek.addEventListener('input', () => {
  if (!audio.duration) return;
  audio.currentTime = (seek.value / 1000) * audio.duration;
  showTime();
});

// ── Start on the first gesture ───────────────────────────────────────────
// Browsers only allow sound after the visitor does something, so the music
// starts on their first click, key or touch. A press of the play button is
// left to the button, or it would start the music and stop it again.
const gestures = ['click', 'keydown', 'touchstart'];

function unlockAudio(e) {
  if (!playButton.contains(e.target)) play();
  gestures.forEach((type) => window.removeEventListener(type, unlockAudio));
}
gestures.forEach((type) => window.addEventListener(type, unlockAudio));
