import { createGlowGeometry } from './final-eck-glow-geometry.js?v=eck-edge-direction-20261208';

const phone = document.documentElement.dataset.eckPresentation === 'phone';
const openingScale = 2;
const spreadDuration = 1050;
const edgeSpreadTime = spreadDuration * openingScale;
const driftRampDuration = 850 * openingScale;
const accentAppearanceScale = 2;
const clockwiseSpeed = .052;
const riseDuration = 260;
const fadeDuration = 250;
const openingLightDuration = 740;
const refractionDuration = 430;
const openingLightFrames = [
  { offset: 0, '--final-eck-opening-light-reach': '0%', '--final-eck-opening-light-depth': '18px', '--final-eck-opening-pulse-strength': .72, opacity: 0 },
  { offset: .11, '--final-eck-opening-light-reach': '18%', '--final-eck-opening-light-depth': '23px', '--final-eck-opening-pulse-strength': .86, opacity: .9 },
  { offset: .29, '--final-eck-opening-light-reach': '52%', '--final-eck-opening-light-depth': '23px', '--final-eck-opening-pulse-strength': .79, opacity: .84 },
  { offset: .5, '--final-eck-opening-light-reach': '95%', '--final-eck-opening-light-depth': '20px', '--final-eck-opening-pulse-strength': .64, opacity: .78 },
  { offset: .67, '--final-eck-opening-light-reach': '126%', '--final-eck-opening-light-depth': '17px', '--final-eck-opening-pulse-strength': .27, opacity: .62 },
  { offset: 1, '--final-eck-opening-light-reach': '146%', '--final-eck-opening-light-depth': '9px', '--final-eck-opening-pulse-strength': 0, opacity: 0 }
];
// Gray leaves pixels in place. The two sides of the colored ring bend them in opposite directions.
const contentRefractionMap = 'data:image/svg+xml,' + encodeURIComponent(`
  <svg xmlns="http://www.w3.org/2000/svg" width="192" height="192">
    <radialGradient id="bend">
      <stop offset=".65" stop-color="#808080"/>
      <stop offset=".76" stop-color="#507380"/>
      <stop offset=".83" stop-color="#706f80"/>
      <stop offset=".91" stop-color="#de9a80"/>
      <stop offset=".97" stop-color="#9c8b80"/>
      <stop offset="1" stop-color="#808080"/>
    </radialGradient>
    <rect width="192" height="192" fill="url(#bend)"/>
  </svg>`);
// Follow the same linear segments as the CSS mask without forcing a style flush.
const lensFrames = openingLightFrames.map(frame => ({
  offset: frame.offset,
  radius: parseFloat(frame['--final-eck-opening-light-reach']) / 100,
  strength: frame['--final-eck-opening-pulse-strength']
}));
const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => value * value * (3 - 2 * value);

const accents = [
  { speed: .027, length: .23, strength: .43 },
  { speed: -.023, length: .28, strength: .38 }
];
// Nested, low-opacity strokes approximate a cosine taper with rounded ends.
const bands = phone ? 9 : 14;
const taper = Array.from({ length: bands }, (_, index) => {
  const level = (index + 1) / (bands + 1);
  return { span: 2 * Math.acos(Math.cbrt(level)) / Math.PI, width: 1.6 + 2.2 * level, alpha: .073 * 14 / bands };
});
const driftBands = phone ? 16 : 24;
const driftTaper = Array.from({ length: driftBands }, (_, index) => {
  const level = (index + 1) / (driftBands + 1);
  return { level, span: 2 * Math.acos(Math.sqrt(level)) / Math.PI };
});

function stroke(context, path, width, opacity) {
  if (opacity <= 0) return;
  context.lineWidth = width;
  context.globalAlpha = opacity;
  context.stroke(path);
}

function makeStrokes(geometry, elapsed, stationary) {
  const progress = stationary ? 1 : clamp(elapsed / spreadDuration);
  const spread = smooth(progress);
  const settle = smooth(clamp((progress - .76) / .24));
  const length = geometry.length;
  const strokes = [{
    path: geometry.outline,
    width: 1.6, alpha: (stationary ? .21 : .17) * settle,
    haloWidth: 5.5, haloAlpha: (stationary ? .38 : .29) * settle
  }];
  if (stationary) return strokes;

  const origin = geometry.origin.distance;
  const extent = 22 + (length - 22) * spread;
  if (settle < 1) {
    // The light left by the advancing fronts blends into the full rim.
    const feather = Math.min(92, extent * .46);
    for (const band of taper) {
      const span = extent - 2 * feather * (1 - band.span);
      strokes.push({
        path: geometry.arc(origin - span / 2, span),
        width: 1.6, alpha: (1 - settle) * band.alpha * .22,
        haloWidth: 5.5, haloAlpha: (1 - settle) * band.alpha * .35
      });
    }
  }
  for (const { speed, length: fraction, strength } of accents) {
    const accentWidth = Math.min(extent * .46, fraction * length);
    const distance = (extent - accentWidth) / 2;
    const center = origin + Math.sign(speed) * distance + speed * length * elapsed / 1000 * spread;
    const opacity = strength * (1 - .2 * settle);
    for (const band of taper) {
      const span = accentWidth * band.span;
      strokes.push({
        path: geometry.arc(center - span / 2, span),
        width: band.width, alpha: opacity * band.alpha,
        haloWidth: band.width + 5, haloAlpha: opacity * band.alpha * .75
      });
    }
  }
  return strokes;
}

export function mountEckOpeningLight(card, id = 'final-eck') {
  const content = card.querySelector('.final-eck-hero-content');
  const waveFilter = `${id}-wave-refraction`;
  const contentFilter = `${id}-content-refraction`;
  card.insertAdjacentHTML('beforeend', `
    <div class="final-eck-opening-light" aria-hidden="true">
      <div class="final-eck-opening-rim"></div>
      <div class="final-eck-opening-optics"><div class="final-eck-opening-pulse"></div></div>
    </div>`);
  const light = card.lastElementChild;
  const optics = light.querySelector('.final-eck-opening-optics');
  card.insertAdjacentHTML('beforeend', `
    <svg class="final-eck-opening-filter" width="0" height="0" aria-hidden="true" focusable="false">
      <filter id="${waveFilter}" x="-3%" y="-3%" width="106%" height="106%" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="${phone ? '.018 .012' : '.009 .006'}" numOctaves="1" seed="7" result="ripple"/>
        <feDisplacementMap in="SourceGraphic" in2="ripple" scale="0" xChannelSelector="R" yChannelSelector="G">
          <animate attributeName="scale" begin="indefinite" dur="${refractionDuration}ms" values="${phone ? '0;5;3;0' : '0;10;6;0'}"
            keyTimes="0;.28;.63;1" calcMode="spline" keySplines=".25 .1 .65 1;.3 0 .7 1;.3 0 .7 1"/>
        </feDisplacementMap>
      </filter>
      <filter id="${contentFilter}" x="-3%" y="-3%" width="106%" height="106%"
        primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
        <feFlood flood-color="#808080" result="neutral"/>
        <feImage href="${contentRefractionMap}" preserveAspectRatio="none" width="0" height="0" result="lens"/>
        <feMerge result="displacement">
          <feMergeNode in="neutral"/>
          <feMergeNode in="lens"/>
        </feMerge>
        <feDisplacementMap in="SourceGraphic" in2="displacement" scale="0" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </svg>`);
  const displacement = card.querySelector(`#${waveFilter} animate`);
  const lens = card.querySelector(`#${contentFilter} feImage`);
  const contentDisplacement = card.querySelector(`#${contentFilter} feDisplacementMap`);
  let wave;
  let refraction;
  let refractionFrame;

  function followWave() {
    if (!wave) return;
    const progress = wave.effect.getComputedTiming().progress;
    if (progress === null) {
      refractionFrame = requestAnimationFrame(followWave);
      return;
    }
    const i = Math.max(1, lensFrames.findIndex(frame => frame.offset >= progress));
    const from = lensFrames[i - 1], to = lensFrames[i];
    const t = (progress - from.offset) / (to.offset - from.offset);
    const radius = from.radius + t * (to.radius - from.radius);
    const strength = from.strength + t * (to.strength - from.strength);
    // Match the origin and aspect ratio of the light mask.
    // WebKit drops the entire filtered layer when feImage has zero area.
    // Wait for a drawable lens and set all its bounds before attaching the filter.
    if (radius < .01) {
      refractionFrame = requestAnimationFrame(followWave);
      return;
    }
    const verticalRadius = radius * 1.18;
    lens.setAttribute('x', 1 - radius);
    lens.setAttribute('y', .35 - verticalRadius);
    lens.setAttribute('width', radius * 2);
    lens.setAttribute('height', verticalRadius * 2);
    contentDisplacement.setAttribute('scale', .012 * strength * Math.min(1, radius * 8));
    if (!content.style.filter) content.style.filter = `url(#${contentFilter})`;
    refractionFrame = requestAnimationFrame(followWave);
  }

  function reset() {
    cancelAnimationFrame(refractionFrame);
    content.style.removeProperty('filter');
    contentDisplacement.setAttribute('scale', 0);
    refraction = undefined;
    wave = undefined;
  }

  function cancel() {
    if (!wave) return;
    wave.cancel();
    if (refraction) {
      refraction.cancel();
      displacement.endElement?.();
    }
    reset();
  }

  function track(animation) {
    wave = animation;
    animation.finished.then(() => {
      if (wave === animation) reset();
    }, () => {});
    return animation;
  }

  return {
    play() {
      cancel();
      const current = track(light.animate(openingLightFrames, openingLightDuration));
      refractionFrame = requestAnimationFrame(followWave);
      if (typeof displacement.beginElement === 'function') {
        const filter = { filter: `url(#${waveFilter})` };
        displacement.beginElement();
        refraction = optics.animate([filter, filter], refractionDuration);
      }
      return current;
    },
    cancel
  };
}

export function mountEckEdgeGlow(card) {
  const canvas = document.createElement('canvas');
  canvas.className = 'final-eck-card-light';
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('2d');
  const halo = document.createElement('canvas');
  const haloContext = halo.getContext('2d');
  const accentLayer = document.createElement('canvas');
  const accentContext = accentLayer.getContext('2d');
  if (!context || !haloContext || !accentContext) return { setActive() {} };
  card.append(canvas);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let active = false;
  let geometry;
  let width, height, pixelRatio, warm, cool, palette, lowerTint, openingShade, driftShade;
  let frame = 0;
  let needsMeasure = true;
  let enteredAt = 0;
  let transition = { from: 0, to: 0, since: 0, duration: 0 };

  function measure() {
    needsMeasure = false;
    width = card.clientWidth;
    height = card.clientHeight;
    if (!width || !height) {
      geometry = undefined;
      return;
    }
    const style = getComputedStyle(card);
    geometry = createGlowGeometry(width, height, style);
    const shortSide = Math.min(width, height);
    const depth = Math.min(14, shortSide * .1);
    openingShade = { blur: depth * .9, clip: geometry.haloClip(depth), tint: 1 };
    // The steady halo can fall to zero on its own inside the card.
    driftShade = { blur: Math.min(19, shortSide * .085), tint: .6 };
    pixelRatio = Math.min(devicePixelRatio || 1, phone ? 1.25 : 2);
    const bufferWidth = Math.round(width * pixelRatio);
    const bufferHeight = Math.round(height * pixelRatio);
    if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
      canvas.width = halo.width = accentLayer.width = bufferWidth;
      canvas.height = halo.height = accentLayer.height = bufferHeight;
    }
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    haloContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    accentContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    function resolveColor(token, fallback) {
      context.fillStyle = style.color;
      context.fillStyle = style.getPropertyValue(token).trim() || style.getPropertyValue(fallback).trim();
      return context.fillStyle;
    }
    warm = resolveColor('--final-eck-warm-light', '--final-eck-red');
    cool = resolveColor('--final-eck-cool-light', '--final-eck-pink');
    palette = context.createLinearGradient(0, 0, width, 0);
    palette.addColorStop(0, warm);
    palette.addColorStop(1, cool);
    lowerTint = context.createLinearGradient(0, height * .52, 0, height);
    lowerTint.addColorStop(0, '#fff0');
    lowerTint.addColorStop(1, '#fff8');
  }

  function paint(strokes, output, brush, shade) {
    haloContext.clearRect(0, 0, width, height);
    haloContext.strokeStyle = '#fff';
    haloContext.lineCap = 'round';
    for (const { path, haloWidth, haloAlpha } of strokes) stroke(haloContext, path, haloWidth, haloAlpha);

    output.save();
    output.clip(geometry.clip);
    output.save();
    if (shade.clip) output.clip(shade.clip, 'evenodd');
    // Render the alpha mask's shadow inside the card and its unblurred copy off-canvas.
    output.shadowColor = '#fff';
    output.shadowBlur = shade.blur * pixelRatio;
    output.shadowOffsetX = -width * 2 * pixelRatio;
    output.drawImage(halo, width * 2, 0, width, height);
    output.restore();

    output.strokeStyle = '#fff';
    output.lineCap = 'round';
    for (const { path, width: lineWidth, alpha } of strokes) stroke(output, path, lineWidth, alpha);
    output.globalAlpha = 1;
    output.globalCompositeOperation = 'source-in';
    output.fillStyle = brush;
    output.fillRect(0, 0, width, height);
    output.globalCompositeOperation = 'source-atop';
    output.globalAlpha = shade.tint;
    output.fillStyle = lowerTint;
    output.fillRect(0, 0, width, height);
    output.restore();
  }

  function paintDrift(driftTime, rimBlend, accentBlend) {
    const { length, outline } = geometry;
    const leading = accents[0];
    const initialCenter = geometry.origin.distance + length * ((1 - leading.length) / 2 + leading.speed * spreadDuration / 1000);
    // Carry the clockwise opening front forward, easing it into the steady pace.
    const ramp = clamp(driftTime / driftRampDuration);
    const easedTime = driftRampDuration * ramp ** 3 * (1 - ramp / 2) + Math.max(0, driftTime - driftRampDuration);
    const openingSpeed = leading.speed / openingScale;
    const center = initialCenter + length * (openingSpeed * driftTime + (clockwiseSpeed - openingSpeed) * easedTime) / 1000;
    const span = length * .21;
    const point = geometry.pointAt(center);
    const emphasis = smooth(clamp((point.x / width + point.y / height - .45) / 1.2));
    const strokes = driftTaper.map(band => {
      const taperedSpan = span * band.span;
      return {
        path: geometry.arc(center - taperedSpan / 2, taperedSpan),
        width: 1.45 + (2.45 + 1.1 * emphasis) * band.level,
        alpha: (.014 + .012 * emphasis) * 24 / driftBands,
        haloWidth: 3.8 + (3.6 + 2.25 * emphasis) * band.level,
        haloAlpha: (.024 + .011 * emphasis) * 24 / driftBands
      };
    });
    const start = geometry.pointAt(center - span / 2);
    const end = geometry.pointAt(center + span / 2);
    const colors = accentContext.createLinearGradient(start.x, start.y, end.x, end.y);
    colors.addColorStop(.05, cool);
    colors.addColorStop(.95, warm);
    accentContext.clearRect(0, 0, width, height);
    paint(strokes, accentContext, colors, driftShade);

    context.save();
    if (rimBlend > 0 && rimBlend < 1) {
      context.globalCompositeOperation = 'destination-in';
      context.fillStyle = '#fff';
      context.globalAlpha = 1 - rimBlend;
      context.fillRect(0, 0, width, height);
      // Add the two weighted layers without an opacity dip at the handoff.
      context.globalCompositeOperation = 'lighter';
    }
    context.clip(geometry.clip);
    context.strokeStyle = palette;
    stroke(context, outline, 1.6, .17 * rimBlend);
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = accentBlend;
    context.drawImage(accentLayer, 0, 0, width, height);
    context.restore();
  }

  function opacityAt(time) {
    if (reducedMotion.matches) return Number(active);
    const { from, to, since, duration } = transition;
    const progress = duration ? clamp((time - since) / duration) : 1;
    const mix = to ? smooth(progress) : 1 - (1 - progress) ** 1.7;
    return from + (to - from) * mix;
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  let lastPaint = -Infinity;
  function render(time) {
    frame = 0;
    if (phone && time - enteredAt > edgeSpreadTime && !needsMeasure && !reducedMotion.matches && time - lastPaint < 30) {
      schedule();
      return;
    }
    lastPaint = time;
    if (needsMeasure) measure();
    if (!geometry || canvas.hidden) return;
    const opacity = opacityAt(time);
    canvas.style.opacity = opacity;
    context.clearRect(0, 0, width, height);
    if (opacity) {
      const elapsed = Math.max(0, time - enteredAt);
      const stationary = reducedMotion.matches;
      const openingTime = elapsed / openingScale;
      const driftTime = elapsed - edgeSpreadTime;
      const rimBlend = stationary ? 0 : smooth(clamp(driftTime / driftRampDuration));
      // Reveal the accent sooner while its position continues to follow the original clock.
      const accentTime = elapsed * accentAppearanceScale - edgeSpreadTime;
      const accentBlend = stationary ? 0 : smooth(clamp(accentTime / driftRampDuration));
      if (rimBlend < 1) {
        paint(makeStrokes(geometry, openingTime, stationary), context, palette, openingShade);
      }
      if (accentBlend > 0) paintDrift(driftTime, rimBlend, accentBlend);
    }
    if (!reducedMotion.matches && (active || opacity > 0)) schedule();
  }

  function invalidate() {
    needsMeasure = true;
    schedule();
  }

  if (phone) {
    new IntersectionObserver(([entry]) => {
      canvas.hidden = !entry.isIntersecting;
      if (entry.isIntersecting) invalidate();
    }).observe(card);
  }
  const resize = new ResizeObserver(invalidate);
  resize.observe(card);
  const theme = new MutationObserver(invalidate);
  for (let element = card; element; element = element.parentElement) {
    theme.observe(element, { attributes: true, attributeFilter: ['class', 'style', 'data-theme', 'data-eck-variant'] });
  }
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', invalidate);
  window.addEventListener('resize', invalidate, { passive: true });
  reducedMotion.addEventListener('change', () => {
    const opacity = Number(active);
    transition = { from: opacity, to: opacity, since: performance.now(), duration: 0 };
    schedule();
  });

  return {
    setActive(next) {
      if (active === next) return;
      const now = document.timeline.currentTime ?? performance.now();
      const opacity = opacityAt(now);
      active = next;
      if (active && opacity === 0) enteredAt = now;
      transition = {
        from: active && opacity === 0 ? .08 : opacity,
        to: Number(active), since: now, duration: active ? riseDuration * openingScale : fadeDuration
      };
      if (active) {
        // Put the first highlight in the frame where the sheet settles.
        if (frame) cancelAnimationFrame(frame);
        render(now);
      } else {
        schedule();
      }
    }
  };
}

// Both home layouts use the same lift, refraction, moving edge and feedback clock.
export function mountEckEntry({
  hero, focusedHero, stage, shell, landing, chatView, stack, reducedMotion,
  getVariant, usesAssistantList, resetHome, updateHome
}) {
  const edgeGlow = mountEckEdgeGlow(hero);
  const openingLight = mountEckOpeningLight(hero);
  const focusOpeningLight = mountEckOpeningLight(focusedHero, 'final-eck-focus');
  let pendingEntryLift;
  let glowStart;
  function syncGradient() {
    if (glowStart === undefined || reducedMotion.matches) return;
    for (const card of [hero, focusedHero]) {
      for (const animation of card.querySelector('.final-eck-glow').getAnimations({ subtree: true })) {
        if (animation.animationName?.startsWith('final-eck-home-glow-') && animation.startTime !== glowStart) {
          animation.startTime = glowStart;
        }
      }
    }
  }

  function settleEntry() {
    glowStart ??= document.timeline.currentTime ?? performance.now();
    landing.setAttribute('data-eck-entry-settled', '');
    syncGradient();
  }

  function playLandingOpening() {
    const opening = openingLight.play();
    if (getVariant() === 'target' && !usesAssistantList()) stack.playEntry(opening);
    return opening;
  }

  function isLandingEntry() {
    return stage.matches('.is-spotlight:not(.is-subview)');
  }

  function isDashboardComposeEntry() {
    return stage.matches('.is-spotlight.is-dashboard-chat') &&
      chatView.matches('.is-active.is-empty:not(.is-contact, .has-task-questionnaire)');
  }

  let entryFeedbackRevision = 0;
  window.addEventListener('spotlight-hub:navigation', () => { entryFeedbackRevision++; });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) entryFeedbackRevision++;
  });

  function playWaveCrest(opening, isCurrentEntry) {
    function observeWave() {
      if (!isCurrentEntry() || document.hidden || reducedMotion.matches || opening.playState !== 'running') return;
      const progress = opening.effect.getComputedTiming().progress;
      // A skipped frame should not turn the midpoint cue into an end cue.
      if (progress > .66) return;
      if (progress >= .5) {
        window.dispatchEvent(new CustomEvent('spotlight-hub:chat-feedback', {detail: 'wave-crest'}));
        return;
      }
      requestAnimationFrame(observeWave);
    }
    requestAnimationFrame(observeWave);
  }

  async function playSheetEntry(withFeedback = false) {
    pendingEntryLift = undefined;
    const onLanding = isLandingEntry();
    const isCurrentEntry = onLanding ? isLandingEntry : isDashboardComposeEntry;
    const entryRevision = entryFeedbackRevision;
    const wasVisible = !document.hidden;
    if (!isCurrentEntry()) return;
    if (reducedMotion.matches) {
      stack.finishEntry();
      if (onLanding) edgeGlow.setActive(true);
      settleEntry();
      return;
    }
    if (getVariant() === 'target' && onLanding && !usesAssistantList()) stack.prepareEntry();
    const lift = shell.getAnimations().find(animation => animation.transitionProperty === 'transform');
    if (lift) {
      const settled = lift.finished.then(() => true, () => false);
      pendingEntryLift = settled;
      const completed = await settled;
      if (pendingEntryLift !== settled) return;
      pendingEntryLift = undefined;
      if (!completed && !isCurrentEntry()) {
        stack.finishEntry();
        return;
      }
    }
    if (!isCurrentEntry()) return;
    if (onLanding) edgeGlow.setActive(true);
    settleEntry();
    const opening = onLanding ? playLandingOpening() : focusOpeningLight.play();
    const entryVariant = getVariant();
    const entryAssistant = usesAssistantList();
    const isSameEntry = () => entryRevision === entryFeedbackRevision &&
      isCurrentEntry() && entryVariant === getVariant() && entryAssistant === usesAssistantList();
    if (withFeedback && wasVisible) playWaveCrest(opening, isSameEntry);
    if (onLanding && entryVariant === 'target' && !entryAssistant) {
      opening.finished.then(() => {
        if (isSameEntry()) stack.finishEntry();
      }, () => {});
    }
  }

  reducedMotion.addEventListener('change', () => {
    if (!reducedMotion.matches) return syncGradient();
    pendingEntryLift = undefined;
    openingLight.cancel();
    focusOpeningLight.cancel();
    stack.finishEntry();
    if (isLandingEntry()) edgeGlow.setActive(true);
  });

  let wasOpen = stage.classList.contains('is-spotlight');
  let wasSubview = stage.classList.contains('is-subview');
  if (wasOpen) playSheetEntry();
  new MutationObserver(() => {
    const open = stage.classList.contains('is-spotlight');
    const subview = stage.classList.contains('is-subview');
    if (open && !wasOpen) {
      stack.reset();
      resetHome();
      playSheetEntry(true);
    } else if (!open && wasOpen) {
      glowStart = undefined;
      landing.removeAttribute('data-eck-entry-settled');
      stack.finishEntry();
      pendingEntryLift = undefined;
      openingLight.cancel();
      edgeGlow.setActive(false);
    } else if (subview && !wasSubview) {
      openingLight.cancel();
      stack.finishEntry();
    } else if (open && !subview && wasSubview && !pendingEntryLift) {
      edgeGlow.setActive(true);
    }
    if (open && !pendingEntryLift && glowStart === undefined) settleEntry();
    else if (open) syncGradient();
    if (!isDashboardComposeEntry()) focusOpeningLight.cancel();
    updateHome();
    wasOpen = open;
    wasSubview = subview;
  }).observe(stage, { attributes: true, attributeFilter: ['class'] });

  return {
    syncGradient,
    changeVariant() {
      const waitingForLift = Boolean(pendingEntryLift);
      pendingEntryLift = undefined;
      openingLight.cancel();
      focusOpeningLight.cancel();
      if (waitingForLift) playSheetEntry();
      else if (isLandingEntry()) edgeGlow.setActive(true);
    }
  };
}
