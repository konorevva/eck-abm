/* Native banking pages slide as a whole, including their navbar and composer. */
(() => {
  if (!window.SpotlightHubConfiguration) return;
  const root=document.documentElement;
  const stage=document.getElementById('stage');
  const shell=document.getElementById('spotlightShell');
  // Keep the sheet's silhouette fixed while its pages move underneath it.
  // This also keeps the system home indicator above both moving pages.
  const viewport=document.createElement('div');
  viewport.className='hub-sheet-viewport';
  shell.before(viewport);viewport.append(shell);
  const phone=root.dataset.eckPresentation==='phone';
  if(phone){
    // Keep the same rounded compositor clip for the entire push/pop.
    const clip=document.createElement('div');
    clip.className='eck-phone-clip';
    viewport.before(clip);
    clip.append(viewport);
  }
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let moving=false;
  const openers=[];
  const controls='[data-contact-chat],[data-open-managers],[data-open-chats],[data-open-letters],.hub-reminder-action,[data-overview-event],[data-open-payment-detail],[data-manager-profile],#chatView .flow-header h1,#directoryBack,#chatBack,#notificationBack,#notificationsBack,#firstNotification';
  const mvpControls='[data-eck-action="chats"],[data-nav="threads"],[data-ai-thread],[data-eck-mail-folders],#directoryView:is([data-mode="letters"],[data-mode="profile"][data-eck-bank-sheet]) #directoryAction';
  const backControls='#directoryBack,#chatBack,#notificationBack,#notificationsBack';
  const targetControls='#directoryView[data-eck-target-bank-sheet][data-mode="profile"] #directoryAction';
  const sheetClose='#directoryView:is([data-eck-bank-sheet],[data-eck-target-bank-sheet]) #directoryClose,#chatView.is-contact #chatClose';
  const stackPageSelector='#directoryView[data-eck-mvp-directory],#chatView:is(.is-contact,.is-pushed:not(.is-empty))';
  const isMvp=()=>root.hasAttribute('data-eck-final') && root.dataset.eckVariant==='mvp';
  const isTarget=()=>root.hasAttribute('data-eck-final') && root.dataset.eckVariant==='target';
  function route(){
    const page=stage.querySelector('.flow-view.is-active');
    if(!page)return {key:'main',native:false,stackPage:false,bankPage:false,page:null};
    const mode=page.dataset.mode || '';
    const contact=page.id==='chatView' && page.classList.contains('is-contact');
    return {
      key:page.id+':'+mode+':'+contact,
      native:contact || page.id==='notificationView' || page.id==='notificationsView' || (page.id==='directoryView' && mode!=='threads'),
      stackPage:page.matches(stackPageSelector),
      bankPage:contact || page.matches('[data-eck-bank-sheet],[data-eck-target-bank-sheet]'),
      page
    };
  }
  function focusRoute(from,to,back,control){
    if(to.page?.classList.contains('has-keyboard'))return;
    const fallback=to.page?.querySelector(':is(#chatBack,#chatClose,#directoryBack,#directoryClose):not([hidden])') ||
      shell.querySelector('.final-eck [data-eck-action="chats"]');
    if(!back){
      if(from.key==='main')openers.length=0;
      const identity=['data-eck-thread','data-eck-task','data-eck-insight','data-eck-assistant-topic','data-ai-thread','data-contact-chat','data-open-letters','data-manager-profile'].find(name=>control.hasAttribute(name));
      const selector=identity ? '['+identity+'="'+CSS.escape(control.getAttribute(identity))+'"]' : null;
      openers.push({from:from.key,to:to.key,control,selector});
      fallback?.focus({preventScroll:true});
      return;
    }
    const entry=openers.findLastIndex(opener=>opener.from===to.key && (opener.to===from.key || control.matches(sheetClose)));
    if(entry<0){
      fallback?.focus({preventScroll:true});
      return;
    }
    const record=openers[entry];
    openers.length=entry;
    let opener=record.control;
    if(!opener.isConnected && record.selector){
      const destination=to.page || shell.querySelector('.final-eck');
      opener=destination?.querySelector(record.selector);
    }
    if(!opener?.getClientRects().length || opener.closest('[inert]') || getComputedStyle(opener).visibility!=='visible')opener=fallback;
    opener?.focus({preventScroll:true});
  }
  // Freeze the outgoing presentation before the route mutates a reused page.
  // No IDs, classes or data attributes: observers cannot mistake it for live UI.
  function positionSnapshot(ghost,box,bounds){
    const scale=bounds.width/stage.offsetWidth;
    Object.assign(ghost.style,{
      position:'absolute',inset:'auto',margin:'0',transform:'none',translate:'none',pointerEvents:'none',
      left:(box.left-bounds.left)/scale+'px',top:(box.top-bounds.top)/scale+'px',
      width:box.width/scale+'px',height:box.height/scale+'px'
    });
  }
  function snapshot(source=shell,{host=viewport,omit=null,composer=null}={}){
    const scrolls=[],bounds=stage.getBoundingClientRect();
    const styles=style=>{
      let css='';
      for(let i=0,count=style.length;i<count;i++){
        const key=style[i];
        css+=key+':'+style.getPropertyValue(key)+';';
      }
      return css;
    };
    function copy(node){
      if(node.nodeType===3)return document.createTextNode(node.textContent);
      if(node.nodeType!==1 || node===omit || /^(SCRIPT|STYLE)$/.test(node.tagName))return null;
      const style=getComputedStyle(node);
      if(style.display==='none')return null;
      const clone=node.cloneNode(false);
      for(const a of [...clone.attributes])if(/^(id|class|name|style|on.*|data-.*|aria-.*)$/.test(a.name))clone.removeAttribute(a.name);
      clone.style.cssText=styles(style);
      clone.style.animation='none';clone.style.transition='none';
      if(node===composer?.source)composer.copy=clone;
      if('value' in node)clone.value=node.value;
      if(node.scrollTop || node.scrollLeft)scrolls.push([clone,node.scrollTop,node.scrollLeft]);
      // Keep offscreen boxes for layout, but do not freeze hundreds of clipped rows.
      const rect=node.getBoundingClientRect();
      const painted=style.visibility!=='hidden' && Number(style.opacity)>0 && rect.bottom>bounds.top && rect.top<bounds.bottom && rect.right>bounds.left && rect.left<bounds.right;
      if(!painted)return clone;
      if(node instanceof HTMLCanvasElement && node.width && node.height)clone.getContext('2d')?.drawImage(node,0,0);
      for(const child of node.childNodes){const c=copy(child);if(c)clone.append(c);}
      for(const pseudo of ['::before','::after']){
        const ps=getComputedStyle(node,pseudo);
        if(ps.content==='none' || ps.content==='normal' || ps.display==='none')continue;
        const layer=document.createElement('span');
        layer.style.cssText=styles(ps);
        layer.style.animation='none';layer.style.transition='none';
        if(/^".*"$/.test(ps.content))layer.textContent=ps.content.slice(1,-1);
        if(pseudo==='::before')clone.prepend(layer);else clone.append(layer);
      }
      return clone;
    }
    const ghost=copy(source);ghost.className='hub-native-snapshot';ghost.inert=true;ghost.setAttribute('aria-hidden','true');
    Object.assign(ghost.style,{position:'absolute',inset:'0',margin:'0',width:'100%',height:'100%',transform:'none',translate:'none',pointerEvents:'none',zIndex:'401'});
    if(source!==shell)positionSnapshot(ghost,source.getBoundingClientRect(),bounds);
    host.append(ghost);
    for(const [node,top,left] of scrolls){node.scrollTop=top;node.scrollLeft=left;}
    return ghost;
  }
  function compactEckComposer(route){
    const input=route.page ? route.page.querySelector(
      '#chatView:not(.is-empty,.is-contact,.has-keyboard,.has-task-questionnaire) > #assistantComposer,' +
      '#directoryView[data-mode="chats"][data-eck-mvp-directory] .page-input-dock:not([hidden]) .page-input'
    ) : shell.querySelector('.final-eck-mvp-dock[data-visible]');
    if(!input || !input.getBoundingClientRect().width)return null;
    const style=getComputedStyle(input);
    if(style.visibility!=='visible' || Number(style.opacity)<.99)return null;
    return input;
  }
  function holdComposerInPlace(sourceRect,input){
    const inputRect=input?.getBoundingClientRect();
    if(!inputRect || !['x','y','width','height'].every(key=>Math.abs(inputRect[key]-sourceRect[key])<1))return null;
    const opacity=input.style.getPropertyValue('opacity'),priority=input.style.getPropertyPriority('opacity');
    input.style.setProperty('opacity','0','important');
    return ()=>input.style.setProperty('opacity',opacity,priority);
  }
  // The phone can reveal the live landing just like the interactive back swipe.
  // Retain the chat until it leaves the viewport, without cloning its computed styles.
  async function popPhoneThread(from,landing,change,control){
    const offset=releaseOffset;
    const previous=viewport.inert;
    moving=true;
    viewport.inert=true;
    stage.classList.add('is-eck-thread-pulling','is-native-slide');
    const timing={duration:225,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'};
    if(isTarget())window.SpotlightEckLanding?.restoreTargetLanding();
    const exit=from.page.animate([{translate:offset+'px 0'},{translate:'100% 0'}],timing);
    const enter=landing.animate([
      {translate:backOffset(offset/stage.offsetWidth),scale:offset?'1':'.94'},
      {translate:'0 0',scale:'1'}
    ],timing);
    const cancel=()=>{exit.cancel();enter.cancel();};
    window.addEventListener('spotlight-hub:navigation',cancel,{once:true});
    try{
      await Promise.allSettled([exit.finished,enter.finished]);
      if(exit.playState!=='finished' || route().page!==from.page || !stage.classList.contains('is-spotlight'))return;
      window.removeEventListener('spotlight-hub:navigation',cancel);
      change();
    }finally{
      window.removeEventListener('spotlight-hub:navigation',cancel);
      cancel();
      stage.classList.remove('is-eck-thread-pulling','is-native-slide');
      viewport.inert=previous;
      moving=false;
    }
    focusRoute(from,route(),true,control);
  }
  function navigateEckThread(change,control,back){
    if(moving)return;
    const from=route();
    if(!stage.classList.contains('is-spotlight') || back!==Boolean(from.page))return change();
    const swiping=back && releaseOffset>0;
    const target=phone || isTarget() || swiping;
    const animate=!reduce.matches;
    const landing=shell.querySelector('.final-eck');
    if(!back && (!target || !landing))return change();
    if(phone && back && animate && landing && !from.page.classList.contains('has-keyboard')){
      return popPhoneThread(from,landing,change,control);
    }
    const pushLive=animate && target && !back;
    const sourceInput=target && animate && !swiping ? compactEckComposer(from) : null;
    const sourceRect=sourceInput?.getBoundingClientRect();
    const ghost=animate && !pushLive?snapshot(from.page,{host:target?shell:viewport,omit:sourceInput}):null;
    const outgoing=pushLive?landing:ghost;
    const composer=sourceInput?snapshot(sourceInput):null;
    const motionClass=target?'is-native-slide':'is-eck-thread-return';
    if(outgoing)stage.classList.add(motionClass);
    if(pushLive)stage.classList.add('is-eck-thread-pushing');
    function resetPaint(){
      ghost?.remove();
      composer?.remove();
      if(outgoing)stage.classList.remove(motionClass);
      if(pushLive)stage.classList.remove('is-eck-thread-pushing');
    }
    try{change();}catch(error){resetPaint();throw error;}
    const to=route();
    if((back ? to.page : to.page?.id!=='chatView') || !stage.classList.contains('is-spotlight')){resetPaint();return;}
    const focusDestination=()=>{
      if(route().key===to.key && stage.classList.contains('is-spotlight'))focusRoute(from,to,back,control);
    };
    if(!outgoing){
      // Thread updates can replace the landing row at the next paint.
      if(back)requestAnimationFrame(focusDestination);else focusDestination();
      return;
    }
    const input=target?compactEckComposer(to):null;
    const releaseComposer=composer && holdComposerInPlace(sourceRect,input);
    const wasInert=viewport.inert;
    viewport.inert=true;
    moving=true;
    const animations=[];
    let finished=false;
    function finish(){
      if(finished)return;
      finished=true;
      resetPaint();
      animations.forEach(animation=>animation.cancel());
      releaseComposer?.();
      viewport.inert=wasInert;
      window.removeEventListener('spotlight-hub:navigation',finish);
      window.removeEventListener('spotlight-hub:eck-variant',finish);
      window.removeEventListener('resize',finish);
      moving=false;
    }
    try{
      if(target){
        const destination=to.page || landing;
        // Move the pages inside the fixed sheet clipping and keep coincident composers in place.
        const distance=stage.offsetWidth*(back?1:-.24);
        const departing=[{translate:releaseOffset+'px 0'},{translate:distance+'px 0'}];
        const arriving=[{translate:back?backOffset(releaseOffset/stage.offsetWidth):'100% 0'},{translate:'0 0'}];
        if(back && !swiping){
          Object.assign(arriving[0],{scale:'.94',filter:'brightness(.94)'});
          Object.assign(arriving[1],{scale:'1',filter:'brightness(1)'});
        }
        const timing={duration:back?225:245,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'};
        animations.push(outgoing.animate(departing,timing),destination.animate(arriving,timing));
        if(composer && !releaseComposer){
          animations.push(composer.animate([{...departing[0],opacity:1},{...departing[1],opacity:0}],timing));
        }
        if(back && !swiping && input && !releaseComposer)animations.push(input.animate([{opacity:0},{opacity:1}],timing));
      }else{
        animations.push(ghost.animate([
          {opacity:1,scale:'1',transformOrigin:'top center'},
          {opacity:0,scale:'.99',transformOrigin:'top center'}
        ],{duration:180,easing:'ease-out',fill:'both'}));
      }
      window.addEventListener('spotlight-hub:navigation',finish);
      window.addEventListener('spotlight-hub:eck-variant',finish);
      window.addEventListener('resize',finish);
      return Promise.all(animations.map(animation=>animation.finished)).then(()=>{
        finish();
        focusDestination();
      },finish);
    }catch(error){
      finish();
      throw error;
    }
  }
  // Headers always pull the entire section. Content yields to native scrolling
  // unless the gesture starts at the top and heads down.
  // Reuse the outgoing page captured on push for an interactive back preview.
  const sheetPreviews=[];
  let pull=null, releaseOffset=0;
  const backOffset=progress=>(-24*(1-progress))+'% 0';
  function clearPull(drag){
    if(drag.thread){
      drag.preview?.style.removeProperty('translate');
      stage.classList.remove('is-eck-thread-pulling');
    }else drag.preview?.remove();
    stage.classList.remove('is-eck-pulling','is-eck-sheet-push');
  }
  function beginPull(event,point){
    if(moving || pull || !(isMvp() || isTarget()) || !stage.classList.contains('is-spotlight'))return;
    const home=stage.classList.contains('is-subview') ? null : event.target.closest('.final-eck');
    const page=home || event.target.closest('.flow-view.is-active');
    const thread=page?.matches('#chatView:not(.is-contact,.is-empty,.has-task-questionnaire)');
    if(!page || (!home && !thread && !route().bankPage) || event.target.closest('input,textarea,select,[contenteditable],.flow-control,.final-eck-control,.eck-mvp-mail-filters'))return;
    const bounds=stage.getBoundingClientRect();
    const scale=bounds.width/stage.offsetWidth;
    const back=page.querySelector(':is(#directoryBack,#chatBack):not([hidden])');
    const edge=back && back.offsetWidth && point.clientX-bounds.left<=28*scale;
    // The sticky navbar lets events pass through, so use its visible bounds.
    const header=home?.querySelector('.final-eck-controls');
    const inHeader=header && point.clientY<=header.getBoundingClientRect().bottom;
    const scroll=home || event.target.closest('#directoryContent,#chatScroll');
    const canPullDown=!thread && (inHeader || !scroll || scroll.scrollTop<=1);
    if(!edge && !canPullDown)return;
    const travel=home ? (bounds.bottom-home.getBoundingClientRect().top)/scale : 0;
    pull={page,home,travel,back,edge,thread,canPullDown,x:point.clientX,y:point.clientY,id:point.identifier,scale,
      offset:0,last:performance.now(),speed:0};
  }
  function movePull(event,point){
    if(!pull || pull.id!==point.identifier)return;
    const dx=point.clientX-pull.x,dy=point.clientY-pull.y;
    if(!pull.active){
      if(Math.max(Math.abs(dx),Math.abs(dy))<5)return;
      if(!event.cancelable){pull=null;return;}
      if(pull.edge && dx>Math.abs(dy)){
        pull.horizontal=true;
        if(pull.thread){
          // Reveal the live landing at its saved scroll position, even under a thread opened via Chats.
          stage.classList.add('is-eck-thread-pulling');
          pull.preview=shell.querySelector('.final-eck');
        }else{
          stage.classList.add('is-eck-sheet-push');
          const preview=sheetPreviews.at(-1);
          if(preview){
            pull.preview=preview;
            preview.style.zIndex='99';
            shell.append(preview);
          }
        }
      }else if(pull.canPullDown && dy>Math.abs(dx)){
        stage.classList.add(pull.home?'is-eck-home-pulling':'is-eck-pulling');
      }else{pull=null;return;}
      pull.active=true;
    }
    if(event.cancelable)event.preventDefault();
    const offset=pull.horizontal ? Math.min(stage.offsetWidth,Math.max(0,dx/pull.scale)) : Math.max(0,dy/pull.scale);
    const now=performance.now();
    pull.speed=(offset-pull.offset)/Math.max(8,now-pull.last);
    pull.last=now;
    pull.offset=offset;
    if(pull.home){
      stage.style.setProperty('--eck-pull-progress',Math.min(1,offset/pull.travel));
      return;
    }
    pull.page.style.translate=pull.horizontal ? offset+'px 0' : '0 '+offset+'px';
    if(pull.preview)pull.preview.style.translate=backOffset(offset/stage.offsetWidth);
  }
  function endPull(cancel=false){
    const drag=pull;
    pull=null;
    if(!drag?.active)return;
    const {page,offset}=drag;
    const quick=performance.now()-drag.last<100 && drag.speed>.65 && offset>32;
    const commit=!cancel && (offset>=(drag.horizontal ? stage.offsetWidth*.30 : 90) || quick);
    if(drag.home){
      // Hand the current transform to the same CSS transition as the close button.
      void shell.offsetWidth;
      stage.classList.remove('is-eck-home-pulling');
      stage.style.removeProperty('--eck-pull-progress');
      if(commit)window.Spotlight.dismiss();
      return;
    }
    const start=page.style.translate;
    page.style.removeProperty('translate');
    if(commit){
      clearPull(drag);
      releaseOffset=offset;
      try{
        if(drag.thread)navigateEckThread(window.Spotlight.returnThreadToEck,drag.back,true);
        else (drag.horizontal ? drag.back : page.querySelector(sheetClose)).click();
      }finally{releaseOffset=0;}
    }else if(!reduce.matches && offset && !cancel){
      moving=true;
      const timing={duration:190,easing:'cubic-bezier(.22,.76,.2,1)'};
      const reset=page.animate([{translate:start},{translate:'0 0'}],timing);
      const rear=drag.preview?.animate([{translate:drag.preview.style.translate},{translate:backOffset(0)}],timing);
      reset.finished.catch(()=>{}).then(()=>{rear?.cancel();clearPull(drag);moving=false;});
    }else clearPull(drag);
  }
  shell.addEventListener('touchstart',event=>{
    if(event.touches.length===1)beginPull(event,event.touches[0]);else endPull(true);
  },{passive:true});
  shell.addEventListener('touchmove',event=>{
    if(event.touches.length===1)movePull(event,event.touches[0]);
  },{passive:false});
  shell.addEventListener('touchend',()=>endPull(),{passive:true});
  shell.addEventListener('touchcancel',()=>endPull(true),{passive:true});
  shell.addEventListener('mousedown',event=>{
    if(event.button===0)beginPull(event,event);
  });
  window.addEventListener('mousemove',event=>movePull(event,event));
  window.addEventListener('mouseup',()=>{
    if(!pull || pull.id!==undefined)return;
    if(pull.active && pull.home){
      // A drag that ends over the same card must not also activate that card.
      const blockClick=event=>{event.preventDefault();event.stopImmediatePropagation();};
      window.addEventListener('click',blockClick,{capture:true,once:true});
      setTimeout(()=>window.removeEventListener('click',blockClick,true),0);
    }
    endPull();
  });
  window.addEventListener('blur',()=>endPull(true));
  window.addEventListener('spotlight-hub:navigation',()=>endPull(true));
  shell.addEventListener('dragstart',event=>{if(pull)event.preventDefault();});

  function navigate(event,control,back,mvp){
    const buttonsMode=mvp && root.dataset.eckDisplay==='buttons';
    if(!stage.classList.contains('is-spotlight'))return;
    if(moving){
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    const from=route();
    const eckNavigation=mvp || (isTarget() && (control.closest('[data-eck-target-buttons]') || from.bankPage));
    const insideSheet=eckNavigation && from.bankPage && !control.matches(sheetClose) && !control.hidden;
    if(reduce.matches && !eckNavigation)return;
    if(buttonsMode && from.key==='main' && control.matches('[data-eck-action="chats"],[data-nav="threads"]'))return;
    if(back && !from.native && !(mvp && from.stackPage))return;
    if(control.matches('#chatView .flow-header h1') && !from.native)return;
    const aiThread=back?from.page?.matches('#chatView.is-pushed:not(.is-empty,.is-contact)'):control.matches('[data-ai-thread]');
    const sourceInput=mvp && aiThread && !reduce.matches?compactEckComposer(from):null;
    const composer=sourceInput?{source:sourceInput,rect:sourceInput.getBoundingClientRect()}:null;
    const startOffset=releaseOffset;
    const ghost=reduce.matches?null:insideSheet?snapshot(from.page,{host:shell}):snapshot(shell,{composer});
    if(ghost && startOffset)ghost.style.translate=insideSheet ? startOffset+'px 0' : '0 '+startOffset+'px';
    moving=true;
    requestAnimationFrame(()=>{
      const to=route();
      const stacked=eckNavigation && (from.bankPage || to.bankPage) && (from.key==='main' || to.key==='main');
      const nativePage=from.native || to.native || (mvp && (from.stackPage || to.stackPage));
      if(from.key===to.key || !nativePage || !stage.classList.contains('is-spotlight')){
        ghost?.remove();moving=false;return;
      }
      if(stacked)sheetPreviews.length=0;
      if(insideSheet && to.bankPage && back)sheetPreviews.pop();
      // Composer focus is kept live when returning to an already focused draft.
      if(!ghost || (eckNavigation && to.page?.classList.contains('has-keyboard'))){
        ghost?.remove();
        if(eckNavigation)focusRoute(from,to,back,control);
        moving=false;
        return;
      }
      const wasInert=viewport.inert;
      if(eckNavigation)viewport.inert=true;
      stage.classList.add('is-native-slide');
      const oldZ=shell.style.zIndex;shell.style.zIndex=back?'400':'402';
      const releaseComposer=composer?.copy && holdComposerInPlace(composer.rect,compactEckComposer(to));
      if(releaseComposer){
        positionSnapshot(composer.copy,composer.rect,stage.getBoundingClientRect());
        composer.copy.className='hub-native-snapshot';
        composer.copy.inert=true;
        composer.copy.setAttribute('aria-hidden','true');
        composer.copy.style.zIndex='403';
        viewport.append(composer.copy);
      }
      let animations;
      if(insideSheet && to.bankPage){
        // Push only the two pages inside the fixed rounded sheet.
        stage.classList.add('is-eck-sheet-push');
        ghost.style.clipPath='none';
        ghost.style.borderRadius='0';
        ghost.style.zIndex=back?'401':'99';
        if(!back)sheetPreviews.push(ghost);
        const timing={duration:back?225:270,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'};
        animations=[
          to.page.animate([{translate:back?backOffset(startOffset/stage.offsetWidth):'100% 0'},{translate:'0 0'}],timing),
          ghost.animate([{translate:startOffset+'px 0'},{translate:back?'100% 0':'-24% 0'}],timing)
        ];
      }else if(stacked){
        stage.classList.add('is-eck-stacking');
        // Both cards keep their own rounded edge as the front card covers the rear one.
        const style=getComputedStyle(stage);
        const edge=style.getPropertyValue('--final-eck-sheet-edge').trim();
        ghost.style.clipPath='inset('+edge+' 0 0 round 38px 38px 0 0)';
        const openingDuration=parseFloat(style.getPropertyValue('--final-eck-sheet-duration')) || 270;
        const timing={duration:back?225:openingDuration,easing:'cubic-bezier(.22,.76,.2,1)',fill:'both'};
        const front={translate:'0 0',scale:'1',filter:'brightness(1)',transformOrigin:'top center'};
        const raised={...front,translate:'0 100%'};
        const rear={...front,translate:'0 -6px',scale:'.94',filter:'brightness(.94)'};
        animations=[shell.animate(back?[rear,front]:[raised,front],timing),ghost.animate(back?[{...front,translate:'0 '+startOffset+'px'},raised]:[front,rear],timing)];
      }else{
        const timing={duration:mvp?(back?225:270):380,easing:'cubic-bezier(.32,.72,0,1)',fill:'both'};
        animations=[
          shell.animate([{translate:back?'-24% 0':'100% 0'},{translate:'0 0'}],timing),
          ghost.animate([{translate:'0 0'},{translate:back?'100% 0':'-24% 0'}],timing)
        ];
      }
      Promise.all(animations.map(a=>a.finished.catch(()=>{}))).then(()=>{
        ghost.remove();animations.forEach(a=>a.cancel());shell.style.zIndex=oldZ;
        if(releaseComposer){composer.copy.remove();releaseComposer();}
        if(eckNavigation)viewport.inert=wasInert;
        stage.classList.remove('is-native-slide','is-eck-stacking','is-eck-sheet-push');moving=false;
        if(eckNavigation && route().key===to.key && stage.classList.contains('is-spotlight'))focusRoute(from,to,back,control);
      });
    });
  }
  document.addEventListener('click',event=>{
    const mvp=isMvp();
    const selectors=mvp ? controls+','+mvpControls : isTarget() ? controls+','+targetControls : controls;
    const control=event.target.closest(mvp || isTarget() ? selectors+','+sheetClose : selectors);
    if(!control)return;
    if(phone && isMvp() && control.matches('.final-eck [data-ai-thread]'))return;
    if((isTarget() || (phone && isMvp())) && control.id==='chatBack' && window.Spotlight?.isEckThreadReturningHome?.())return;
    if(mvp && root.hasAttribute('data-eck-without-threads') &&
      control.matches('[data-eck-action="chats"], #chatView[data-eck-single-chat] #chatBack'))return;
    if(mvp && control.id==='directoryBack' && window.Spotlight?.isEckMvpHistoryReturningToFocus?.())return;
    // The composer handoff carries the keyboard and input before revealing Chats.
    if(mvp && control.matches('#chatView.is-active.is-empty.has-keyboard [data-nav="threads"]'))return;
    navigate(event,control,control.matches(backControls) || control.matches(sheetClose),mvp);
  },true);
  document.addEventListener('submit',event=>{
    if(!isMvp() || !event.target.matches('#directoryView.is-active form[data-eck-mail-draft]'))return;
    navigate(event,event.target,true,true);
  },true);
  window.SpotlightNativeNavigation={
    openEckThreadFromHome:(change,control)=>navigateEckThread(change,control,false),
    returnEckThreadHome:change=>navigateEckThread(change,document.getElementById('chatBack'),true)
  };
})();
