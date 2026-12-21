/* One measured handoff for AI home, focused composer and Overview. */
(() => {
  if (!window.SpotlightHubConfiguration) return;
  const stage=document.getElementById('stage');
  const duration=380,easing='cubic-bezier(.32,.72,0,1)';
  let committing=false,running=false;
  const visible=node=>{
    if(!node || !node.getClientRects().length)return false;
    for(let p=node;p && p!==stage;p=p.parentElement){const s=getComputedStyle(p);if(p.hidden || s.visibility==='hidden' || s.display==='none' || Number(s.opacity)===0)return false;}
    return true;
  };
  function surface(){
    const page=stage.querySelector('.flow-view.is-active');
    const eckHero=page?.querySelector('.final-eck-focus') || (!page && stage.querySelector('.final-eck .final-eck-hero'));
    if(visible(eckHero)){
      const dock = page ? null : stage.querySelector('.final-eck-mvp-dock[data-visible]:not([hidden])');
      return {
        page,
        input:page ? page.querySelector('#assistantComposer') : dock || eckHero.querySelector('.final-eck-composer'),
        art:eckHero.querySelector('.final-eck-hero-art'),
        dock,
        intro:dock ? [] : Array.from(eckHero.querySelectorAll('[data-surface-key]')).filter(visible)
      };
    }
    const input=page?.id==='chatView'?page.querySelector('#assistantComposer'):page?.querySelector('.page-input-dock:not([hidden]) .page-input,.hub-request-input') || document.getElementById('field');
    const host=page || document.querySelector('#mainLayer > .modal');
    // The home stays mounted behind Overview. Its covered greeting is not a source
    // for the next transition: measuring it there picks up the background page offset.
    const ownsIntro=!page || (page.id==='chatView' && stage.classList.contains('is-manual-chat') && !stage.classList.contains('is-conversation'));
    return {page,input,glow:host?.querySelector('.focus-ambient-scene'),intro:ownsIntro?[document.querySelector('.greeting'),document.querySelector('.chips')].filter(visible):[]};
  }
  // Freeze presentation only. No duplicated IDs, handlers, forms or live state observers.
  function freeze(node){
    const copy=node.tagName==='IMG'?node.cloneNode(false):document.createElement('div'),style=getComputedStyle(node);
    for(const key of style)copy.style.setProperty(key,style.getPropertyValue(key));
    copy.style.setProperty('animation','none');copy.style.setProperty('transition','none');
    for(const child of node.childNodes){if(child.nodeType===3)copy.append(document.createTextNode(child.textContent));else if(child.nodeType===1)copy.append(freeze(child));}
    for(const pseudo of ['::before','::after']){
      const ps=getComputedStyle(node,pseudo);if(ps.content==='none' || ps.content==='normal')continue;
      const layer=document.createElement('div');for(const key of ps)layer.style.setProperty(key,ps.getPropertyValue(key));layer.style.animation='none';layer.style.transition='none';
      if(pseudo==='::before')copy.prepend(layer);else copy.append(layer);
    }
    return copy;
  }
  function overlay(node,rect,scale,bounds,copy=freeze(node)){
    copy.setAttribute('aria-hidden','true');copy.inert=true;
    Object.assign(copy.style,{position:'absolute',left:(rect.left-bounds.left)/scale+'px',top:(rect.top-bounds.top)/scale+'px',width:rect.width/scale+'px',height:rect.height/scale+'px',margin:'0',transform:'none',translate:'none',visibility:'visible',pointerEvents:'none',zIndex:'310'});
    stage.append(copy);return copy;
  }
  const px = value => value + 'px';
  function typeLayout(node) {
    const { fontSize, lineHeight } = getComputedStyle(node);
    return { fontSize, lineHeight };
  }
  function flightBox(rect, bounds, scale) {
    return {
      translate: `${px((rect.left - bounds.left) / scale)} ${px((rect.top - bounds.top) / scale)}`,
      width: px(rect.width / scale),
      height: px(rect.height / scale)
    };
  }
  function promptFrame(node, bounds, scale) {
    const style = getComputedStyle(node);
    return {
      ...flightBox(node.getBoundingClientRect(), bounds, scale),
      borderRadius: style.borderRadius,
      padding: style.padding,
      color: style.color,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing,
      boxShadow: style.boxShadow,
      backgroundColor: style.backgroundColor
    };
  }
  function visiblePrompt(chip) {
    const rail = chip.closest('.final-eck-chip-scroll');
    if (!rail || !visible(chip)) return null;
    const bounds = stage.getBoundingClientRect();
    const rect = chip.getBoundingClientRect();
    const scroll = rail.getBoundingClientRect();
    const viewport = chip.closest('.final-eck')?.getBoundingClientRect() || bounds;
    const left = Math.max(rect.left, scroll.left, viewport.left);
    const top = Math.max(rect.top, scroll.top, viewport.top);
    const right = Math.min(rect.right, scroll.right, viewport.right);
    const bottom = Math.min(rect.bottom, scroll.bottom, viewport.bottom);
    if (right <= left || bottom <= top) return null;
    const scale = bounds.width / stage.offsetWidth;
    const frame = promptFrame(chip, bounds, scale);
    frame.backgroundColor = 'rgb(255 255 255 / 86%)';
    const clip = [top - rect.top, rect.right - right, rect.bottom - bottom, left - rect.left];
    return { bounds, scale, frame, clip: `inset(${clip.map(value => px(value / scale)).join(' ')})` };
  }
  function composerFrame(node, rect, bounds, scale) {
    const { backgroundColor, borderRadius, boxShadow } = getComputedStyle(node);
    return { ...flightBox(rect, bounds, scale), backgroundColor, borderRadius, boxShadow };
  }
  function measureHomeComposer(landing, { bounds, scale }) {
    const node = landing?.querySelector('.final-eck-composer');
    if (!visible(node)) return null;
    const rect = node.getBoundingClientRect();
    const viewport = landing.getBoundingClientRect();
    const clipTop = Math.max(0, viewport.top - rect.top);
    const clipBottom = Math.max(0, rect.bottom - viewport.bottom);
    if (clipTop + clipBottom >= rect.height) return null;
    const [label, attachment, send] = ['.final-eck-prompt', '.final-eck-attach img', '.final-eck-send'].map(selector => {
      const part = node.querySelector(selector);
      const copy = freeze(part);
      const frame = flightBox(part.getBoundingClientRect(), rect, scale);
      Object.assign(copy.style, { position: 'absolute', inset: '0 auto auto 0', margin: '0', ...frame });
      return { copy, frame };
    });
    return {
      node, label, attachment, send,
      frame: composerFrame(node, rect, bounds, scale),
      clip: clipTop || clipBottom ? `inset(${px(clipTop / scale)} 0 ${px(clipBottom / scale)})` : null
    };
  }
  function animatePromptComposer(start, target, source, layers, animate) {
    const { bounds, scale } = source;
    const rect = target.getBoundingClientRect();
    const label = target.querySelector('#chatInput');
    const labelStyle = getComputedStyle(label);
    const placeholder = getComputedStyle(label, '::placeholder');
    const labelRect = label.getBoundingClientRect();
    const paddingLeft = parseFloat(labelStyle.paddingLeft);
    const paddingTop = parseFloat(labelStyle.paddingTop);
    const paperclip = getComputedStyle(target, '::before');
    const clipHeight = parseFloat(paperclip.height);
    const flight = document.createElement('div');
    flight.className = 'eck-composer-flight';
    flight.inert = true;
    flight.setAttribute('aria-hidden', 'true');
    flight.append(start.label.copy, start.attachment.copy, start.send.copy);
    layers.push(flight);
    stage.append(flight);
    animate(flight, [start.frame, composerFrame(target, rect, bounds, scale)]);
    if (start.clip) animate(flight, [{ clipPath: start.clip }, { clipPath: 'inset(-16px)' }]);
    animate(start.label.copy, [start.label.frame, {
      ...flightBox(labelRect, rect, scale),
      translate: `${px((labelRect.left - rect.left) / scale + paddingLeft)} ${px((labelRect.top - rect.top) / scale + paddingTop)}`,
      color: placeholder.color,
      letterSpacing: labelStyle.letterSpacing
    }]);
    animate(start.attachment.copy, [start.attachment.frame, {
      ...start.attachment.frame,
      translate: `${paperclip.left} ${px((rect.height / scale - clipHeight) / 2)}`
    }]);
    const send = target.querySelector('#chatSend');
    const sendStart = { ...start.send.frame, opacity: getComputedStyle(start.send.copy).opacity };
    const sendEnd = { ...flightBox(send.getBoundingClientRect(), rect, scale), opacity: getComputedStyle(send).opacity };
    animate(start.send.copy, visible(send)
      ? [sendStart, sendEnd]
      : [sendStart, { ...sendEnd, opacity: 0, offset: .65 }, { opacity: 0 }]);
    for (const composer of [start.node, target]) animate(composer, [{ opacity: 0 }, { opacity: 0 }]);
  }
  function runPrompt(change, chip, source) {
    const landing = chip.closest('.final-eck');
    const focusHero = chip.closest('.final-eck-focus');
    const composer = measureHomeComposer(landing, source);
    const label = chip.textContent.trim();
    const timing = { duration: 270, easing: 'cubic-bezier(.24,.62,.25,1)', fill: 'both' };
    const panelTiming = { ...timing, easing: 'ease-out' };
    const animations = [];
    const layers = [];
    const animate = (node, frames, options = timing) => {
      if (node) animations.push(node.animate(frames, options));
    };
    let finished = false;
    function finish() {
      if (finished) return;
      finished = true;
      window.removeEventListener('spotlight-hub:navigation', finish);
      window.removeEventListener('spotlight-hub:eck-variant', finish);
      window.removeEventListener('resize', finish);
      layers.forEach(layer => layer.remove());
      animations.forEach(animation => animation.cancel());
      focusHero?.style.removeProperty('--hub-glow-top');
      stage.classList.remove('is-eck-prompt-motion', 'is-eck-prompt-from-home');
      if (landing) stage.classList.remove('is-ai-surface-motion');
      running = false;
    }
    running = true;
    stage.classList.add('is-eck-prompt-motion');
    if (landing) stage.classList.add('is-ai-surface-motion', 'is-eck-prompt-from-home');
    if (focusHero) {
      focusHero.style.setProperty('--hub-glow-top', getComputedStyle(focusHero).getPropertyValue('--hub-glow-top'));
    }
    try {
      committing = true;
      try { change(); } finally { committing = false; }
      const thread = stage.querySelector('#chatView.is-active:not(.is-empty)');
      const message = thread?.querySelector('#chatMessages > .chat-message.user');
      if (!visible(message)) return finish();

      // Settle the transcript before measuring the landing spot, including on keyboard dismissal.
      const transcript = thread.querySelector('.chat-scroll');
      transcript.scrollTo({ top: transcript.scrollHeight, behavior: 'instant' });
      // The presentation layer leaves the rail without moving the live transcript or loader.
      const destination = promptFrame(message, source.bounds, source.scale);
      const ghost = document.createElement('div');
      ghost.className = 'eck-prompt-flight';
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      layers.push(ghost);
      ghost.style.fontFamily = getComputedStyle(message).fontFamily;
      const newLabel = document.createElement('span');
      newLabel.textContent = message.textContent;
      const text = document.createRange();
      text.selectNodeContents(message);
      if (text.getClientRects().length === 1) newLabel.style.whiteSpace = 'nowrap';
      ghost.append(newLabel);
      if (label !== newLabel.textContent) {
        const oldLabel = document.createElement('span');
        oldLabel.textContent = label;
        oldLabel.style.whiteSpace = 'nowrap';
        ghost.prepend(oldLabel);
        animate(oldLabel, [{ opacity: 1 }, { opacity: 1, offset: .35 }, { opacity: 0, offset: .7 }, { opacity: 0 }]);
        animate(newLabel, [{ opacity: 0 }, { opacity: 0, offset: .35 }, { opacity: 1, offset: .7 }, { opacity: 1 }]);
      }
      stage.append(ghost);
      animate(ghost, [source.frame, destination]);
      animate(ghost, [{ clipPath: source.clip }, { clipPath: 'inset(0px)' }], { ...timing, duration: 105 });
      animate(chip, [{ opacity: 0 }, { opacity: 0 }]);
      animate(message, [{ opacity: 0 }, { opacity: 0 }]);
      const input = thread.querySelector('#assistantComposer');
      if (composer && visible(input)) animatePromptComposer(composer, input, source, layers, animate);
      if (landing) animate(thread, [{ opacity: 0 }, { opacity: 1, offset: .7 }, { opacity: 1 }], panelTiming);
      else animate(focusHero, [{ opacity: 1 }, { opacity: 0, offset: .7 }, { opacity: 0 }], panelTiming);
      animate(thread.querySelector('.chat-message.is-loading'), [
        { opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }
      ], panelTiming);
      window.addEventListener('spotlight-hub:navigation', finish);
      window.addEventListener('spotlight-hub:eck-variant', finish);
      window.addEventListener('resize', finish);
      Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
    } catch (error) {
      finish();
      throw error;
    }
  }
  const introScroller = node => node?.querySelector('.final-eck-chip-scroll') || node;
  function composeNavbar(page) {
    const header = page?.querySelector(':scope > :is(.flow-header, .native-header)') ||
      (!page && stage.querySelector('.final-eck-controls'));
    const left = header?.querySelector('.flow-back, .final-eck-control:first-child');
    const history = header?.querySelector(':is([data-nav="threads"], [data-eck-action="chats"], .eck-mvp-new-chat):not([hidden])');
    const close = header?.querySelector('#chatClose, #directoryClose, [data-eck-action="close"]');
    return {
      controls: [left, history, close],
      front: [
        left?.querySelector('img'), history?.querySelector('img'),
        header?.querySelector('h1'), header?.querySelector('.flow-grabber')
      ]
    };
  }
  function snapshotComposeNavbar(page) {
    const { controls, front } = composeNavbar(page);
    return {
      controls: controls.map(node => visible(node) ? node.getBoundingClientRect() : null),
      front: front.map(node => visible(node) ? { node, rect: node.getBoundingClientRect(), copy: freeze(node) } : null)
    };
  }
  function animateComposeNavbar(from, to, start, scale, bounds, copies, animate, fixed) {
    const { controls, front } = composeNavbar(to);
    controls.forEach((node, index) => {
      const original = start.controls[index];
      if (fixed || !original || !visible(node)) return;
      const rect = node.getBoundingClientRect();
      const x = (original.left - rect.left) / scale;
      const y = (original.top - rect.top) / scale;
      if (Math.abs(x) > .25 || Math.abs(y) > .25) {
        animate(node, [{ translate: `${px(x)} ${px(y)}` }, { translate: '0 0' }]);
      }
    });
    const changes = [
      !from || !to,
      from?.id === 'directoryView' || to?.id === 'directoryView' || Boolean(start.front[1]) !== visible(front[1]),
      true, true
    ];
    changes.forEach((changed, index) => {
      if (!changed) return;
      const original = start.front[index];
      if (original) {
        const copy = overlay(original.node, original.rect, scale, bounds, original.copy);
        copies.push(copy);
        animate(copy, [{ opacity: 1 }, { opacity: 0, offset: .72 }, { opacity: 0 }]);
      }
      if (visible(front[index])) animate(front[index], [{ opacity: 0 }, { opacity: 1, offset: .72 }, { opacity: 1 }]);
    });
  }
  function measureArtwork(art, scale) {
    const rect = art.getBoundingClientRect();
    const glow = art.querySelector('.final-eck-glow');
    const style = getComputedStyle(art);
    return {
      rect,
      glow,
      glowTop: (glow.getBoundingClientRect().top - rect.top) / scale,
      frame: {
        width: px(rect.width / scale),
        height: px(rect.height / scale),
        clipPath: style.clipPath,
        borderRadius: style.borderRadius,
        backgroundColor: style.backgroundColor,
        backgroundPosition: style.backgroundPosition,
        backgroundSize: style.backgroundSize === 'auto' ? '100% ' + px(rect.height / scale) : style.backgroundSize
      }
    };
  }
  function moveArtwork(source, art, scale, animate, followsInput) {
    const destination = measureArtwork(art, scale);
    const dx = (source.rect.left - destination.rect.left) / scale;
    const dy = (source.rect.top - destination.rect.top) / scale;
    if (followsInput) {
      animate(art, [source.frame, destination.frame]);
      return { x: dx, y: dy };
    }
    animate(art, [
      { ...source.frame, translate: px(dx) + ' ' + px(dy) },
      { ...destination.frame, translate: '0 0' }
    ]);
    animate(destination.glow, [{ top: px(source.glowTop) }, { top: px(destination.glowTop) }]);
    return { x: 0, y: 0 };
  }
  function animateFocusLift(page, offsets, animate) {
    for (const [key, value] of Object.entries(offsets)) page.style.setProperty(key, px(value));
    page.setAttribute('data-eck-shared-lift', '');
    animate(page, [
      { '--eck-focus-lift-progress': 0 },
      { '--eck-focus-lift-progress': 1 }
    ]);
    return () => {
      page.removeAttribute('data-eck-shared-lift');
      for (const key of Object.keys(offsets)) page.style.removeProperty(key);
    };
  }
  function resumeAfterKeyboardClose(animations, initialInset) {
    const viewport = window.visualViewport;
    const clearWait = () => {
      clearTimeout(fallback);
      viewport.removeEventListener('resize', releaseWhenClosing);
      window.removeEventListener('spotlight-hub:navigation', cancel);
    };
    const resume = () => {
      clearWait();
      for (const animation of animations) animation.play();
    };
    const cancel = () => {
      clearWait();
      for (const animation of animations) animation.cancel();
    };
    function releaseWhenClosing() {
      const reportedInset = parseFloat(stage.style.getPropertyValue('--eck-phone-keyboard-inset')) || 0;
      if (reportedInset < initialInset - 1) resume();
    }
    const fallback = setTimeout(resume, 660);
    viewport.addEventListener('resize', releaseWhenClosing);
    window.addEventListener('spotlight-hub:navigation', cancel, { once: true });
    releaseWhenClosing();
  }
  function historyComposerLabel(input) {
    const compact = input.querySelector('.final-eck-compact-label');
    return visible(compact) ? compact : input.querySelector('#chatInput');
  }
  function snapshotHistory(page, scale) {
    const scroll = page?.querySelector('#chatScroll, #directoryContent');
    if (!visible(scroll)) return null;
    const bounds = scroll.getBoundingClientRect();
    const pageBounds = page.getBoundingClientRect();
    const snapshot = document.createElement('div');
    snapshot.className = 'eck-history-outgoing';
    snapshot.setAttribute('aria-hidden', 'true');
    snapshot.inert = true;
    Object.assign(snapshot.style, {
      position: 'absolute', overflow: 'hidden', pointerEvents: 'none', zIndex: '4',
      left: px((bounds.left - pageBounds.left) / scale), top: px((bounds.top - pageBounds.top) / scale),
      width: px(bounds.width / scale), height: px(bounds.height / scale)
    });
    // Keep only the visible history while the live view switches back to the composer.
    const items = page.id === 'directoryView' ? '.eck-mvp-row' : '#chatMessages > .chat-message';
    for (const item of scroll.querySelectorAll(items)) {
      const rect = item.getBoundingClientRect();
      if (rect.bottom <= bounds.top || rect.top >= bounds.bottom) continue;
      const copy = freeze(item);
      Object.assign(copy.style, {
        position: 'absolute', inset: 'auto', margin: '0', transform: 'none', translate: 'none',
        left: px((rect.left - bounds.left) / scale), top: px((rect.top - bounds.top) / scale),
        width: px(rect.width / scale), height: px(rect.height / scale)
      });
      snapshot.append(copy);
    }
    return snapshot;
  }
  function run(change, { eckFocus = false, eckPrompt = null, eckHistory = null } = {}){
    if(committing)return change();
    if(running)return;
    const finalEck = document.documentElement.hasAttribute('data-eck-final');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const prompt = finalEck && eckPrompt && !reducedMotion && visiblePrompt(eckPrompt);
    if (prompt) return runPrompt(change, eckPrompt, prompt);
    if ((finalEck && !eckFocus) || reducedMotion) {
      const tray = introScroller(surface().intro.find(node => node.dataset.surfaceKey === 'eck-chips'));
      const scrollLeft = tray?.scrollLeft;
      committing = true;
      try {
        const result = change();
        if (tray) {
          const destination = introScroller(surface().intro.find(node => node.dataset.surfaceKey === 'eck-chips'));
          if (destination) destination.scrollLeft = scrollLeft;
        }
        return result;
      } finally {
        committing = false;
      }
    }
    const from=surface();if(!visible(from.input)){committing=true;try{return change();}finally{committing=false;}}
    const scale=stage.getBoundingClientRect().width/stage.offsetWidth,bounds=stage.getBoundingClientRect();
    const root = document.documentElement;
    const eckMvp = finalEck && root.dataset.eckVariant === 'mvp';
    const fixedEckHeader = eckMvp && (root.hasAttribute('data-eck-without-threads') ||
      eckHistory === 'back' || !from.page || from.page.matches('#chatView.is-empty, #directoryView[data-mode="chats"]'));
    const navbar = finalEck && eckFocus ? snapshotComposeNavbar(from.page) : null;
    const inputRect=from.input.getBoundingClientRect();
    const returningFromHistory = eckHistory === 'back';
    const outgoingHistory = returningFromHistory && snapshotHistory(from.page, scale);
    const historyHero = eckHistory === 'open' ? from.art?.closest('.final-eck-focus') : null;
    const historyHeroHeight = historyHero && getComputedStyle(historyHero).height;
    const sourceRim = fixedEckHeader && from.input.querySelector(':scope > .final-eck-dock-rim');
    const hadRim = visible(sourceRim);
    const carriedRim = hadRim && (returningFromHistory || (from.dock && !eckHistory))
      ? stage.querySelector('#assistantComposer > .final-eck-dock-rim') : null;
    if (carriedRim) {
      carriedRim.style.display = 'block';
      carriedRim.style.setProperty('--dock-rim-play-state', 'running');
    }
    function releaseRim() {
      carriedRim?.style.removeProperty('display');
      carriedRim?.style.removeProperty('--dock-rim-play-state');
    }
    const historyInputStyle = eckHistory ? {
      borderRadius: getComputedStyle(from.input).borderRadius,
      boxShadow: getComputedStyle(from.input).boxShadow
    } : null;
    const compactLabel = from.dock?.querySelector('span') ||
      (from.input.matches('.page-input') && from.input.querySelector('.field-text'));
    const sourceLabel = eckFocus && (compactLabel ||
      (eckHistory ? historyComposerLabel(from.input) : from.input.querySelector('#chatInput')))?.getBoundingClientRect();
    const intro=(historyHero ? [] : from.intro).map(node=>({
      node, rect:node.getBoundingClientRect(), scrollLeft:introScroller(node).scrollLeft, copy:freeze(node),
      type:node.dataset.surfaceKey === 'eck-greeting' ? typeLayout(node) : null
    }));
    const glowRect=visible(from.glow)?from.glow.getBoundingClientRect():null;
    const glowCopy=glowRect?overlay(from.glow,glowRect,scale,bounds):null;
    if(glowCopy)glowCopy.style.visibility='hidden';
    const keyboard=document.getElementById('iosKeyboard'),wasKeyboard=visible(keyboard);
    const keyboardRect=wasKeyboard?keyboard.getBoundingClientRect():null;
    const keyboardImage=wasKeyboard?keyboard.querySelector('img')?.cloneNode(true):null;
    const artwork = eckFocus && from.art && !from.dock ? measureArtwork(from.art, scale) : null;
    const openingLanding = eckFocus && !from.page ? from.art?.closest('.final-eck') : null;
    const stories = openingLanding?.querySelector('.final-eck-mvp-stories:not([hidden])');
    const storiesRect = visible(stories) ? stories.getBoundingClientRect() : null;
    const preparesFocusLift = eckMvp && (historyHero || returningFromHistory || (openingLanding && !eckHistory));
    const landingWasInert = openingLanding?.inert;
    function restoreLanding() {
      if (!openingLanding) return;
      stage.classList.remove('is-eck-focus-opening');
      openingLanding.inert = landingWasInert;
    }
    // Keep the existing gradient mounted through route changes and their layout reads.
    if (openingLanding) {
      stage.classList.add('is-eck-focus-opening');
      openingLanding.inert = true;
    }
    stage.classList.add('is-ai-surface-motion');running=true;committing=true;
    if (eckHistory) stage.classList.add('is-eck-history-handoff');
    if (preparesFocusLift) stage.classList.add('is-eck-focus-lift');
    try {
      change();
    } catch (error) {
      restoreLanding();
      releaseRim();
      glowCopy?.remove();
      stage.classList.remove('is-ai-surface-motion', 'is-eck-history-handoff', 'is-eck-focus-lift');
      running = false;
      throw error;
    } finally {
      committing = false;
    }
    if (eckFocus) window.SpotlightEckLanding?.syncGradient();
    const to=surface(),animations=[],copies=[glowCopy].filter(Boolean);
    const eckHandoff = Boolean(from.art && to.art);
    const returningToEck = eckHandoff && !to.page;
    const openingFromEck = eckHandoff && !from.page;
    const openingHistoryFromHome = eckHistory === 'open' && openingLanding;
    const descendingToHistory = historyHero && from.page === to.page &&
      to.page.matches('#chatView[data-eck-single-chat]:not(.has-keyboard)');
    const sharedFocusLift = preparesFocusLift &&
      (descendingToHistory || to.page?.matches('#chatView.is-empty.has-keyboard'));
    let artworkOffset = { x: 0, y: 0 };
    let releaseFocusLift;
    const landingArt = openingFromEck ? from.art : returningToEck ? to.art : null;
    const landing = landingArt?.closest('.final-eck');
    if (!openingFromEck && !openingHistoryFromHome) restoreLanding();
    const timing = { duration, easing, fill: 'both' };
    if (eckFocus) {
      const style = getComputedStyle(stage);
      timing.duration = parseFloat(style.getPropertyValue('--final-eck-keyboard-duration')) || duration;
      timing.easing = style.getPropertyValue('--final-eck-keyboard-easing').trim() || easing;
    }
    if (eckHistory || (eckFocus && fixedEckHeader)) {
      timing.duration = eckHistory ? 340 : 300;
      timing.easing = 'cubic-bezier(.35,.14,.3,1)';
    }
    const phoneKeyboard = root.dataset.eckPresentation === 'phone' && matchMedia('(any-pointer: coarse)').matches;
    const opensPhoneKeyboard = phoneKeyboard && to.page?.matches('#chatView.has-keyboard');
    function stopKeyboardOpening() {
      animations.forEach(animation => animation.cancel());
    }
    if (opensPhoneKeyboard) window.addEventListener('spotlight-hub:keyboard-close', stopKeyboardOpening);
    const closingPhoneInset = descendingToHistory && phoneKeyboard && window.visualViewport
      ? parseFloat(getComputedStyle(to.page).getPropertyValue('--keyboard-height')) || 0 : 0;
    const keyboardCloseAnimations = [];
    // Light belongs behind the destination's input, not above the entire shell.
    // A stage-level overlay tinted the input and vanished abruptly on cleanup.
    if(glowCopy && to.glow){
      const host=to.glow.parentElement,rect=host.getBoundingClientRect();
      host.append(glowCopy);
      Object.assign(glowCopy.style,{left:(glowRect.left-rect.left)/scale+'px',top:(glowRect.top-rect.top)/scale+'px',zIndex:'1',visibility:'visible'});
    }

    const landingGlowRect=visible(to.glow)?to.glow.getBoundingClientRect():null;
    // A frozen glow replaces its source; never paint both during the handoff.
    const sourceVisibility=from.glow?.style.visibility;
    if(glowCopy && from.glow!==to.glow)from.glow.style.visibility='hidden';
    const animate = (node, frames) => {
      if (!node) return;
      const animation = node.animate(frames, timing);
      animations.push(animation);
      return animation;
    };
    const animateHistoryDescent = (node, frames) => {
      const animation = animate(node, frames);
      if (!animation || closingPhoneInset <= 1) return;
      // Wait at the raised position until the OS starts releasing the viewport.
      animation.pause();
      animation.currentTime = 0;
      keyboardCloseAnimations.push(animation);
    };
    if (navbar) animateComposeNavbar(from.page, to.page, navbar, scale, bounds, copies, animate, fixedEckHeader);
    if (historyHero) {
      // Preserve the greeting layout while the live light follows the resting composer.
      historyHero.style.height = historyHeroHeight;
      historyHero.style.display = 'block';
      if (closingPhoneInset > 1) {
        for (const node of from.intro) animate(node, [{ opacity: 1 }, { opacity: 0, offset: .5 }, { opacity: 0 }]);
      }
      animateHistoryDescent(historyHero, [{ opacity: 1 }, { opacity: .66, offset: .46 }, { opacity: 0 }]);
    }
    if (eckHistory === 'open') {
      animate(to.page?.querySelector('#chatScroll'), [
        { opacity: 0, translate: '0 6px' },
        { opacity: 1, translate: '0 0', offset: .9 },
        { opacity: 1, translate: '0 0' }
      ]);
    }
    if (openingHistoryFromHome) {
      animate(openingHistoryFromHome, [{ opacity: 1 }, { opacity: 0 }]);
    }
    if (openingHistoryFromHome || (openingFromEck && sharedFocusLift)) {
      animate(to.page?.querySelector(':scope > .focus-ambient'), [{ opacity: 0 }, { opacity: 1 }]);
    }
    if (returningFromHistory) {
      if (outgoingHistory) {
        to.page.append(outgoingHistory);
        copies.push(outgoingHistory);
        animate(outgoingHistory, [
          { opacity: 1, translate: '0 0' },
          { opacity: 0, translate: '0 6px', offset: .75 },
          { opacity: 0, translate: '0 6px' }
        ]);
      }
      animate(to.art?.closest('.final-eck-focus'), [
        { opacity: 0 }, { opacity: 1, offset: .9 }, { opacity: 1 }
      ]);
    }
    const moveAndResize=(node,fromRect,anchoredBottom)=>{
      const rect=node.getBoundingClientRect(),style=getComputedStyle(node);
      const destinationBounds = eckHistory || sharedFocusLift ? stage.getBoundingClientRect() : bounds;
      const dx = (fromRect.left - rect.left + destinationBounds.left - bounds.left) / scale;
      // The landing input grows upward from its bottom inset.
      const shiftY = anchoredBottom ? fromRect.bottom - rect.bottom : fromRect.top - rect.top;
      const dy = (shiftY + destinationBounds.top - bounds.top) / scale;
      const lift = opensPhoneKeyboard && node.id === 'assistantComposer' ?
        Math.max(0, (rect.bottom - fromRect.bottom) / scale) : 0;
      if (lift) {
        // Keep the old bottom edge until the native viewport can take over the lift.
        // Safari can deliver the first keyboard resize late.
        const inset = parseFloat(getComputedStyle(to.page).getPropertyValue('--keyboard-height')) || 0;
        const floor = px(lift + inset);
        const handoff = (sharedFocusLift ? to.page : node).animate([
          { '--eck-phone-composer-handoff': floor },
          { '--eck-phone-composer-handoff': '0px' }
        ], { duration: 125, easing: timing.easing });
        handoff.pause();
        handoff.currentTime = 0;
        function releaseWhenReady(event) {
          if (event.target === stage && event.propertyName === '--eck-phone-keyboard-inset' &&
              parseFloat(getComputedStyle(to.page).getPropertyValue('--keyboard-height')) >= lift + inset - 24) release();
        }
        function release() {
          clearTimeout(fallback);
          stage.removeEventListener('transitionend', releaseWhenReady);
          handoff.play();
        }
        const fallback = setTimeout(release, 520);
        const cancelHandoff = () => handoff.cancel();
        stage.addEventListener('transitionend', releaseWhenReady);
        window.addEventListener('spotlight-hub:navigation', cancelHandoff, { once: true });
        window.addEventListener('spotlight-hub:keyboard-close', cancelHandoff);
        handoff.finished.catch(() => {}).then(() => {
          clearTimeout(fallback);
          stage.removeEventListener('transitionend', releaseWhenReady);
          window.removeEventListener('spotlight-hub:navigation', cancelHandoff);
          window.removeEventListener('spotlight-hub:keyboard-close', cancelHandoff);
        });
      }
      const fromFrame = { translate: px(dx) + ' ' + px(dy + lift), width: px(fromRect.width / scale), height: px(fromRect.height / scale) };
      const toFrame = { translate: '0 0', width: style.width, height: style.height };
      if (historyInputStyle) {
        Object.assign(fromFrame, historyInputStyle);
        Object.assign(toFrame, { borderRadius: style.borderRadius, boxShadow: style.boxShadow });
      }
      if (sharedFocusLift) {
        const height = (fromRect.height - rect.height) / scale;
        releaseFocusLift = animateFocusLift(to.page, {
          '--eck-lift-x': dx,
          '--eck-lift-height': height,
          '--eck-lift-bottom': dy + lift + height,
          '--eck-lift-art-x': artworkOffset.x,
          '--eck-lift-art-y': artworkOffset.y,
          '--eck-lift-keyboard': closingPhoneInset
        }, animateHistoryDescent);
        delete fromFrame.translate;
        delete fromFrame.height;
        delete toFrame.translate;
        delete toFrame.height;
      }
      animateHistoryDescent(node, [fromFrame, toFrame]);
      return dy;
    };
    if (eckHandoff) {
      if (artwork && !to.dock) {
        artworkOffset = moveArtwork(artwork, to.art, scale, animate, sharedFocusLift);
        if (openingFromEck) animate(sharedFocusLift ? artwork.glow : from.art, [{ opacity: 0 }, { opacity: 0 }]);
        if (returningToEck) {
          const rim = landingArt.parentElement.querySelector('.final-eck-card-light');
          animate(rim, [{ opacity: 0 }, { opacity: 0, offset: .65 }, { opacity: getComputedStyle(rim).opacity }]);
        }
      } else if (openingFromEck) {
        animate(to.art, [{ opacity: 0 }, { opacity: 1, offset: .75 }, { opacity: 1 }]);
      }

      if (landing) {
        const sections = landing.querySelectorAll(':scope > :is(.final-eck-shortcuts, .eck-stack, .eck-assistant, .final-eck-library, .final-eck-mvp-sections), .final-eck-mvp-stories:not([hidden])');
        // Scale the landing sections around one point, leaving the shared input and glow on their own paths.
        const center = bounds.top + bounds.height / 2;
        for (const section of sections) {
          // Stories explicitly restore visibility inside the hidden hero content.
          if (!section.getClientRects().length || getComputedStyle(section).visibility !== 'visible') continue;
          const transformOrigin = '50% ' + px((center - section.getBoundingClientRect().top) / scale);
          const home = { opacity: 1, translate: '0 0', scale: '1', transformOrigin, filter: 'brightness(1)' };
          const away = { opacity: 0, translate: '0 12px', scale: '.94', transformOrigin, filter: 'brightness(.94)' };
          if (openingFromEck && section === stories && storiesRect) {
            // The incoming artwork covers the landing, then turns transparent. Keep one
            // row above it until the rising greeting reaches the stories.
            const host = to.art.parentElement;
            const rect = host.getBoundingClientRect();
            const row = stories.cloneNode(true);
            row.inert = true;
            row.setAttribute('aria-hidden', 'true');
            row.style.top = px((storiesRect.top - rect.top) / scale);
            row.style.left = px((storiesRect.left - rect.left) / scale);
            row.style.width = px(storiesRect.width / scale);
            to.art.after(row);
            row.scrollLeft = stories.scrollLeft;
            copies.push(row);
            animate(stories, [{ opacity: 0 }, { opacity: 0 }]);
            const fade = animate(row, [home, { ...away, translate: '0 -10px' }]);
            fade.effect.updateTiming({ duration: timing.duration * .4, easing: 'ease-out' });
          } else {
            animate(section, openingFromEck ? [home, away] : [away, home]);
          }
        }
        if (fixedEckHeader && openingFromEck) {
          const rim = landingArt.parentElement.querySelector('.final-eck-card-light');
          if (rim) animate(rim, [{ opacity: getComputedStyle(rim).opacity }, { opacity: 0 }]);
        }
      }
    }
    if(to.input){
      if (carriedRim) animate(carriedRim, [{ opacity: 1 }, { opacity: 0 }]);
      else if (eckHistory === 'open' && !hadRim) {
        const rim = to.input.querySelector(':scope > .final-eck-dock-rim');
        if (visible(rim)) animateHistoryDescent(rim, [{ opacity: 0 }, { opacity: 1 }]);
      }
      const historyLabel = eckHistory && historyComposerLabel(to.input);
      if (sourceLabel && historyLabel) {
        const dest = historyLabel.getBoundingClientRect();
        const parent = to.input.getBoundingClientRect();
        const dx = (sourceLabel.left - inputRect.left - (dest.left - parent.left)) / scale;
        const dy = (sourceLabel.top - inputRect.top - (dest.top - parent.top)) / scale;
        animateHistoryDescent(historyLabel, [{ translate: px(dx) + ' ' + px(dy) }, { translate: '0 0' }]);
      }
      const dy=moveAndResize(to.input,inputRect,returningToEck);
      const incomingLabel = compactLabel ? to.input.querySelector('#chatInput') :
        (to.input.matches('.page-input') && to.input.querySelector('.field-text'));
      if (!eckHistory && sourceLabel && incomingLabel) {
        const startX = (sourceLabel.left - inputRect.left) / scale - incomingLabel.offsetLeft;
        const startY = (sourceLabel.top - inputRect.top) / scale - incomingLabel.offsetTop;
        const start = { translate: px(startX) + ' ' + px(startY) };
        // Keep the compact placeholder beside the paperclip during the first part of expansion.
        const hold = compactLabel ? [{ ...start, offset: .55 }] : [];
        animate(incomingLabel, [start, ...hold, { translate: '0 0' }]);
      }
      const note=to.page?.querySelector('.hub-compose-note');
      if (visible(note)) {
        const start = { translate: '0 ' + px(dy), opacity: 0 };
        const end = { translate: '0 0', opacity: 1 };
        animate(note, openingFromEck ? [start, { opacity: 0, offset: .86 }, end] : [start, end]);
      }
      // The destination glow starts at the same input position and moves on the same clock.
      if(visible(to.glow)){const opacity=getComputedStyle(to.glow).opacity;animate(to.glow,[{translate:'0 '+dy+'px',opacity:glowCopy?0:opacity},{translate:'0 0',opacity}]);}
    }
    const continuedIntro=new Set();
    for(const item of intro){
      const key=item.node.dataset.surfaceKey;
      const next=to.intro.find(node=>node===item.node || (key && node.dataset.surfaceKey===key));
      if(next){
        continuedIntro.add(next);
        if(next!==item.node) introScroller(next).scrollLeft=item.scrollLeft;
        const rect=next.getBoundingClientRect();
        const moveFrom = { translate: px((item.rect.left - rect.left) / scale) + ' ' + px((item.rect.top - rect.top) / scale) };
        const moveTo = { translate: '0 0' };
        if (eckHandoff && key === 'eck-greeting') {
          Object.assign(moveFrom, item.type);
          Object.assign(moveTo, typeLayout(next));
        }
        animate(next, [moveFrom, moveTo]);
      }else{
        const copy=item.copy;Object.assign(copy.style,{position:'absolute',left:(item.rect.left-bounds.left)/scale+'px',top:(item.rect.top-bounds.top)/scale+'px',width:item.rect.width/scale+'px',height:item.rect.height/scale+'px',margin:'0',transform:'none',translate:'none',pointerEvents:'none',zIndex:'305'});copy.inert=true;copy.setAttribute('aria-hidden','true');stage.append(copy);introScroller(copy).scrollLeft=item.scrollLeft;copies.push(copy);animate(copy,[{opacity:1},{opacity:0}]);
      }
    }
    for (const node of returningFromHistory ? [] : to.intro) {
      if (continuedIntro.has(node)) continue;
      const reveal = openingFromEck && from.dock
        ? [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }]
        : [{ opacity: 0 }, { opacity: 1 }];
      animate(node, reveal);
    }
    if (eckFocus && from.page?.id === 'chatView' && to.page?.matches('#directoryView[data-mode="chats"]')) {
      animate(to.page.querySelector('#directoryContent'), [
        { opacity: 0 }, { opacity: 0, offset: .45 }, { opacity: 1 }
      ]);
    }
    if(glowCopy){
      const end=landingGlowRect || glowRect;
      animate(glowCopy,[{opacity:1,transform:'translate(0,0) scale(1)'},{opacity:0,transform:'translate('+(end.left-glowRect.left)/scale+'px,'+(end.top-glowRect.top)/scale+'px) scale('+(end.width/glowRect.width)+','+(end.height/glowRect.height)+')'}]);glowCopy.style.transformOrigin='0 0';
    }
    const hasKeyboard=document.getElementById('chatView').classList.contains('has-keyboard') && to.page?.id==='chatView';
    if(hasKeyboard)to.input?.querySelector('textarea')?.focus({preventScroll:true});
    if(hasKeyboard && !wasKeyboard)animate(keyboard,[{transform:'translate3d(0,100%,0)'},{transform:'translate3d(0,0,0)'}]);
    else if(wasKeyboard && !hasKeyboard && keyboardImage){
      const ghost = document.createElement('div');
      // Keep the glass and rounded edge of the keyboard while it uncovers the landing.
      const keepInViewport = returningToEck || eckHistory;
      const host = keepInViewport ? keyboard.closest('.viewport') : stage;
      const hostBounds = keepInViewport ? host.getBoundingClientRect() : bounds;
      if (finalEck) ghost.className = 'ios-keyboard';
      Object.assign(ghost.style, {
        position: 'absolute', left: keepInViewport ? px((keyboardRect.left - hostBounds.left) / scale) : '0',
        top: px((keyboardRect.top - hostBounds.top) / scale), right: 'auto', bottom: 'auto',
        width: keepInViewport ? px(keyboardRect.width / scale) : '100%', height: px(keyboardRect.height / scale),
        zIndex: keepInViewport ? '180' : '320', transform: 'none', visibility: 'visible', pointerEvents: 'none'
      });
      keyboardImage.style.width = '100%';
      keyboardImage.style.height = '100%';
      ghost.append(keyboardImage);
      ghost.inert = true;
      ghost.setAttribute('aria-hidden', 'true');
      host.append(ghost);
      copies.push(ghost);
      animate(ghost, [{ translate: '0 0' }, { translate: '0 ' + px(keyboardRect.height / scale) }]);
    }
    if (keyboardCloseAnimations.length) resumeAfterKeyboardClose(keyboardCloseAnimations, closingPhoneInset);
    return Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(()=>{
      window.removeEventListener('spotlight-hub:keyboard-close', stopKeyboardOpening);
      // Read the landing state before restoring transitions, so no second CSS animation starts.
      if(from.page && from.page!==to.page && !from.page.classList.contains('is-active'))from.page.style.visibility='hidden';
      if (historyHero) {
        historyHero.style.removeProperty('height');
        historyHero.style.removeProperty('display');
      }
      releaseRim();
      releaseFocusLift?.();
      animations.forEach(a=>a.cancel());copies.forEach(node=>node.remove());
      if(glowCopy && from.glow!==to.glow)from.glow.style.visibility=sourceVisibility;
      if (openingFromEck || openingHistoryFromHome) restoreLanding();
      void stage.offsetHeight;
      stage.classList.remove('is-ai-surface-motion', 'is-eck-history-handoff', 'is-eck-focus-lift');
      running=false;
    });
  }
  // Pages and headers remain opaque during navigation; only shared surfaces move.
  window.SpotlightSurfaceMotion={run,get committing(){return committing;},get running(){return running;}};
})();
