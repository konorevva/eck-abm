const options = new URLSearchParams(location.search);
const feedbackEvent = 'spotlight-hub:chat-feedback';

function stopOnLeave(stop) {
  window.addEventListener('spotlight-hub:navigation', stop);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  });
}

function setupSound() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext || options.get('sound') === 'off') return;

  const samples = [
    ['user', new URL('./assets/audio/payroll-tap.wav', import.meta.url)],
    ['assistant', new URL('./assets/audio/payroll-alfy.wav', import.meta.url)],
  ].map(([kind, url]) => ({
    kind,
    bytes: fetch(url).then(response => response.ok ? response.arrayBuffer() : null).catch(() => null),
  }));
  const playing = new Set();
  let context;
  let buffers;
  let restartOnGesture = false;
  let generation = 0;
  let nextCueTime = 0;

  async function unlock(event) {
    if (!event.isTrusted || document.hidden) return;
    // Opening only uses haptics. Unlock audio on the next trusted interaction
    // so a cold audio device cannot hold up the first frame of the lift.
    if (event.target.closest?.('#entrySpotlight, #entrySearch')) return;
    if (!context || restartOnGesture || context.state === 'interrupted' || context.state === 'closed') {
      const previous = context;
      if (previous) {
        stop();
        if (previous.state !== 'closed') void previous.close().catch(() => {});
      }
      const audio = new AudioContext();
      context = audio;
      buffers = samples.map(({bytes}) => bytes
        .then(bytes => bytes && audio.decodeAudioData(bytes.slice(0)))
        .catch(() => null));
      restartOnGesture = false;
    }

    // A swipe can deliver a touchend without allowing playback in Safari.
    // Let the next real gesture try again even if a previous resume is pending.
    if (context.state !== 'running') void context.resume().catch(() => {});
  }

  async function play(event) {
    const index = samples.findIndex(sample => sample.kind === event.detail);
    const audio = context;
    if (!audio || document.hidden || index === -1) return;
    const version = generation;
    const deadline = performance.now() + 1250;
    const clip = await buffers[index];
    const isCurrent = () => context === audio && version === generation &&
      !document.hidden && performance.now() < deadline;
    if (!clip || !isCurrent()) return;

    if (audio.state === 'running') {
      startClip(audio, clip);
      return;
    }

    function onStateChange() {
      if (!isCurrent()) {
        clearWait();
      } else if (audio.state === 'running') {
        clearWait();
        startClip(audio, clip);
      }
    }
    function clearWait() {
      clearTimeout(timeout);
      audio.removeEventListener('statechange', onStateChange);
    }
    const timeout = setTimeout(clearWait, deadline - performance.now());
    audio.addEventListener('statechange', onStateChange);
  }

  function startClip(audio, clip) {
    const source = audio.createBufferSource();
    source.buffer = clip;
    source.connect(audio.destination);
    source.onended = () => {
      playing.delete(source);
      source.disconnect();
    };
    // Instant replies can follow the send in the same animation frame.
    const time = Math.max(audio.currentTime, nextCueTime);
    source.start(time);
    playing.add(source);
    nextCueTime = time + clip.duration;
  }

  function stop() {
    generation++;
    nextCueTime = 0;
    for (const source of playing) source.stop();
    playing.clear();
  }

  for (const event of ['click', 'keydown', 'pointerup', 'touchend']) {
    document.addEventListener(event, gesture => void unlock(gesture).catch(() => {}), {capture: true, passive: true});
  }
  window.addEventListener(feedbackEvent, event => void play(event).catch(() => {}));
  stopOnLeave(stop);

  // WebKit can retain a running context with a frozen audio clock after hiding.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) restartOnGesture = true;
  });
  window.addEventListener('pagehide', () => { restartOnGesture = true; });
}

function setupVibration() {
  const durations = {
    user: 11,
    assistant: 22,
    'wave-crest': 16,
    'stack-opened': 13,
    'answer-rated': 11,
    'answer-copied': 11,
  };
  let nextPulse = 0;
  let generation = 0;

  window.addEventListener(feedbackEvent, event => {
    const duration = durations[event.detail];
    if (!duration || document.hidden || navigator.userActivation?.hasBeenActive === false) return;
    const now = performance.now();
    const delay = Math.max(0, nextPulse - now);
    const version = generation;
    nextPulse = now + delay + duration + 24;

    function vibrate() {
      if (version === generation && !document.hidden) navigator.vibrate(duration);
    }
    if (delay) setTimeout(vibrate, delay);
    else vibrate();
  });

  stopOnLeave(() => {
    if (performance.now() < nextPulse) navigator.vibrate(0);
    nextPulse = 0;
    generation++;
  });
}

function setupTouchHaptic() {
  if (!/\biPhone\b/.test(navigator.userAgent) ||
      !('switch' in HTMLInputElement.prototype) || !CSS.supports('position-anchor', '--eck-chat-send') ||
      !CSS.supports('top', 'anchor(top)') || !CSS.supports('width', 'anchor-size(width)')) return;

  bindTouchHaptic(document.getElementById('chatSend'), 'eck-chat-haptic', button => button.form.requestSubmit(button));
}

function bindTouchHaptic(button, className, activate) {
  if (!button) return;
  // A trusted touch toggles the switch and gives iOS feedback. Keep the
  // original button for keyboard and assistive technology.
  const control = document.createElement('input');
  control.type = 'checkbox';
  control.setAttribute('switch', '');
  control.setAttribute('aria-hidden', 'true');
  control.tabIndex = -1;
  control.className = `eck-touch-haptic ${className}`;
  button.after(control);

  let startTouch = null;
  let pendingTap = false;
  const available = () => !button.disabled &&
    !button.closest('[inert], [hidden], [aria-hidden="true"]');
  const withinTap = touch => startTouch && touch && touch.identifier === startTouch.identifier &&
    Math.hypot(touch.clientX - startTouch.clientX, touch.clientY - startTouch.clientY) <= 10;

  control.addEventListener('touchstart', event => {
    pendingTap = false;
    startTouch = event.isTrusted && event.touches.length === 1 ? event.changedTouches[0] : null;
  }, {passive: true});
  control.addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || !withinTap(event.touches[0])) startTouch = null;
  }, {passive: true});
  control.addEventListener('touchcancel', () => {
    startTouch = null;
    pendingTap = false;
  }, {passive: true});
  control.addEventListener('touchend', event => {
    const touch = event.changedTouches[0];
    pendingTap = event.isTrusted && event.touches.length === 0 && available() && withinTap(touch) &&
      document.elementFromPoint(touch.clientX, touch.clientY) === control;
    startTouch = null;
    if (!pendingTap) event.preventDefault();
  }, {passive: false});
  control.addEventListener('mousedown', event => event.preventDefault());
  control.addEventListener('click', event => {
    if (!event.isTrusted || !pendingTap) event.preventDefault();
  });
  control.addEventListener('change', event => {
    if (!event.isTrusted || !pendingTap) return;
    pendingTap = false;
    if (!available()) return;
    if (window.SpotlightEckDirectSend) window.SpotlightEckDirectSend(() => activate(button));
    else activate(button);
  });
}

setupSound();
if (options.get('haptic') !== 'off') {
  const nativeHaptics = window.webkit?.messageHandlers?.eckHaptics;
  if (nativeHaptics) {
    window.addEventListener(feedbackEvent, event => {
      if (!document.hidden && event.detail !== 'assistant-complete') nativeHaptics.postMessage(event.detail);
    });
  } else if (typeof navigator.vibrate === 'function') {
    setupVibration();
  } else {
    setupTouchHaptic();
  }
}
