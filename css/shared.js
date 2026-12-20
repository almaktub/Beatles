'use strict';
const one = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function reveal(items,index) {
  items.forEach((node,i)=>node.hidden=i!==index);
}
if(one('.gallery')){
  let photo=0;
  const shots=all('.gallery figure');
  all('.gallery button').forEach((btn,i)=>btn.onclick=()=>{
    photo=(photo+(i?1:-1)+shots.length)%shots.length;
    reveal(shots,photo);
  });
  const photoArea=one('.photo');
  let swipe;
  photoArea.addEventListener('touchstart',e=>{
    swipe=e.touches.length===1&&e.target.closest('figure')?e.touches[0]:null;
  },{passive:true});
  photoArea.addEventListener('touchend',e=>{
    if(!swipe||e.touches.length)return;
    const dx=e.changedTouches[0].clientX-swipe.clientX;
    const dy=e.changedTouches[0].clientY-swipe.clientY;
    swipe=null;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.6)all('.gallery button')[dx<0?1:0].click();
  },{passive:true});
  all('.years button').forEach((btn,i)=>btn.onclick=()=>{
    all('.years button').forEach(b=>b.setAttribute('aria-pressed',b===btn));
    reveal(all('.event'),i);
  });
  const rack=one('.rack'), arrows=all('.shelf button');
  function edge(){
    arrows[0].disabled=rack.scrollLeft<2;
    arrows[1].disabled=rack.scrollWidth-rack.clientWidth-rack.scrollLeft<2;
  }
  arrows.forEach((btn,i)=>btn.onclick=()=>rack.scrollBy({left:(i?1:-1)*rack.clientWidth*.92,behavior:reduce.matches?'instant':'smooth'}));
  rack.addEventListener('scroll',edge);
  window.addEventListener('resize',edge);
  edge();
}
all('.flip-card').forEach(btn=>{
  btn.onclick=()=>{
    const shown=btn.getAttribute('aria-pressed')==='true';
    btn.setAttribute('aria-pressed',!shown);
    reveal([...btn.children],shown?0:1);
    btn.scrollTop=0;
    if(!reduce.matches)btn.animate([{transform:'rotateY(-35deg)',opacity:.35},{transform:'rotateY(0deg)',opacity:1}],{duration:260});
  };
});
if(one('#mixer')) startDesk();
// Some browsers can decode an audio file even when their media element
// cannot play a local blob URL. Only use in-memory decoding as a fallback.
async function decodeLocal(file){
  const Context=window.AudioContext||window.webkitAudioContext;
  if(!Context||file.size>64*1024*1024)throw Error('No local decoder');
  const ctx=new Context();
  let clip;
  try{clip=await ctx.decodeAudioData(await file.arrayBuffer())}
  catch(error){ctx.close();throw error}
  let source=null,offset=0,started=0;
  function begin(){
    source=ctx.createBufferSource();
    source.buffer=clip;
    source.connect(ctx.destination);
    started=ctx.currentTime;
    source.onended=()=>{source=null;player.onended?.()};
    source.start(0,offset);
  }
  const player={
    duration:clip.duration,
    get paused(){return !source},
    get currentTime(){return offset+(source?ctx.currentTime-started:0)},
    set currentTime(value){
      const wasPlaying=!!source;
      player.pause();offset=value;
      if(wasPlaying)begin();
    },
    async play(){await ctx.resume();if(!source&&ctx.state==='running')begin()},
    pause(){
      if(!source)return;
      offset=player.currentTime;
      source.onended=null;source.stop();source.disconnect();source=null;
    },
    dispose(){player.pause();ctx.close()}
  };
  return player;
}
function startDesk(){
  const catalog=window.discography, list=one('#songs'), select=one('#albumList'), query=one('#query');
  const browse=one('#browse'), compact=matchMedia('(max-width:760px)');
  function showTracks(open){
    browse.setAttribute('aria-expanded',String(open));
    browse.textContent=open?'Close':'Tracks';
    list.classList.toggle('expanded',open);
    if(open&&!query.value)centerTrack();
  }
  function centerTrack(){
    const current=list.querySelector('[aria-current]');
    if(current&&list.clientHeight)list.scrollTop=current.offsetTop-list.clientHeight*.45;
  }
  browse.onclick=()=>{
    const open=browse.getAttribute('aria-expanded')!=='true';
    showTracks(open);
    if(!open){query.value='';updateList(true)}
  };
  compact.addEventListener('change',()=>{
    showTracks(document.activeElement===query||list.contains(document.activeElement));
    centerTrack();
  });
  query.onfocus=()=>showTracks(true);
  query.onkeydown=e=>{
    if(e.key==='Escape'){query.value='';updateList(true);showTracks(false);query.blur()}
    if(e.key==='ArrowDown'){e.preventDefault();list.querySelector('a')?.focus()}
    if(e.key==='Enter'){e.preventDefault();list.querySelector('a')?.click()}
  };
  const pad=n=>String(n).padStart(2,'0');
  const clock=s=>Math.floor(s/60)+':'+pad(Math.floor(s%60));
  const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
  const band=['John Lennon','Paul McCartney','George Harrison','Ringo Starr'];
  const tone=n=>['john','paul','george','ringo'][band.indexOf(n)]||'guest';
  const short=n=>band.includes(n)?n.split(' ')[0]:n;
  const percent=(n,d)=>n*100/d+'%';
  let albumIndex,trackIndex,track,position=0,playing=false,frame,previous,audio,objectURL,loaded=false;
  let draw,seek,playBtn,slider;
  select.innerHTML=catalog.map((a,i)=>`<option value="${i}">${a.year} · ${escape(a.title)}</option>`).join('');
  function updateList(center=false){
    const key=norm(query.value);
    let out='';
    catalog.forEach((a,i)=>{
      if(!key && i!==albumIndex)return;
      let side='';
      a.songs.forEach((t,j)=>{
        if(key && !norm([a.title,t.title,...Object.entries(t.players).flat()].join(' ')).includes(key))return;
        if(!side&&key)out+=`<small>${escape(a.title)}</small>`;
        if(side!==t.side&&!key)out+=`<small>Side ${t.side}</small>`;
        side=t.side;
        const active=i===albumIndex&&j===trackIndex;
        out+=`<a href="#${i+1}/${j+1}/0" ${active?'aria-current="true"':''}><span>${pad(j+1)}</span>${escape(t.title)}<time>${clock(t.dur)}</time></a>`;
      });
    });
    list.innerHTML=out||'<p>No matches. Try “sitar” or “Ringo”.</p>';
    if(center)centerTrack();else list.scrollTop=0;
  }
  function jump(i,j){
    const hash=`#${i+1}/${j+1}/0`;
    if(location.hash===hash)route();else location.hash=hash;
  }
  select.onchange=()=>{query.value='';showTracks(false);jump(+select.value,0)};
  query.oninput=()=>{showTracks(true);updateList()};
  list.onclick=e=>{
    const a=e.target.closest('a');
    if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    if(a.hash===location.hash){e.preventDefault();seek(0)}
    if(compact.matches){
      query.blur();query.value='';showTracks(false);
      if(a.hash===location.hash)updateList(true);
      one('#mixer').focus({preventScroll:true});
      requestAnimationFrame(()=>one('.console').scrollIntoView({block:'start'}));
    }else if(e.detail===0)one('#mixer').focus();
  };
  function stop(){
    cancelAnimationFrame(frame);
    if(audio)audio.pause();
    playing=false;
    if(playBtn){playBtn.textContent=loaded?'▶ Play audio':'▶ Run guide';playBtn.setAttribute('aria-pressed','false')}
    one('#mixer').classList.remove('playing');
  }
  function release(){
    stop();
    if(audio?.dispose)audio.dispose();
    else if(audio){audio.onpause=audio.onended=audio.onerror=audio.onloadedmetadata=null;audio.removeAttribute('src');audio.load()}
    if(objectURL)URL.revokeObjectURL(objectURL);
    audio=objectURL=null;loaded=false;
  }
  function tick(now){
    if(!playing)return;
    position=loaded?audio.currentTime:position+(now-previous)/1000;
    previous=now;
    position=Math.min(position,+slider.max);
    draw();
    if(position>=+slider.max)stop();
    else frame=requestAnimationFrame(tick);
  }
  async function toggle(){
    if(playing){stop();return}
    if(position>=+slider.max)seek(0);
    if(loaded){
      const target=audio;
      try{await target.play()}catch{if(target===audio)one('#fileinfo').textContent='Playback failed. Try MP3 or WAV.';return}
      if(target!==audio||target.paused||playing)return;
    }
    playing=true;
    playBtn.textContent='Ⅱ Pause';
    playBtn.setAttribute('aria-pressed','true');
    one('#mixer').classList.add('playing');
    previous=performance.now();frame=requestAnimationFrame(tick);
  }
  function route(){
    let [ai,ti,start]=location.hash.slice(1).split('/').map(Number);
    const i=catalog[ai-1]?ai-1:11;
    const a=catalog[i], j=a.songs[ti-1]?ti-1:(i===11?15:0);
    if(i===albumIndex&&j===trackIndex){seek(start||0);updateList(true);return}
    const focusId=['prev','next'].includes(document.activeElement.id)?document.activeElement.id:null;
    release();
    albumIndex=i;trackIndex=j;track=a.songs[j];select.value=i;
    updateList(true);
    const back=one('#albumLink');
    back.href=`albums/${a.page}#track-${j+1}`;back.textContent='Album notes ↗';
    const {title,parts,cues,players,link,dur}=track;
    const points=[...new Set(cues.map(c=>c[0]))].sort((a,b)=>a-b);
    const lanes=new Map();
    cues.forEach(([s,e,p,r])=>{
      let key=p+'|'+r;
      if(!lanes.has(key))lanes.set(key,{p,r,regions:[]});
      lanes.get(key).regions.push([s,e]);
    });
    const rank=p=>band.includes(p)?band.indexOf(p):4;
    const rows=[...lanes.values()].sort((l,r)=>rank(l.p)-rank(r.p)||l.p.localeCompare(r.p));
    const describe=(s,e)=>clock(s)+' – '+clock(e);
    const segment=(s,e)=>`left:${percent(s,dur)};width:${percent(e-s,dur)}`;
    const bars=rows.map(({p,r,regions})=>`<div class="lane ${tone(p)}"><div class="who"><strong>${escape(short(p))}</strong><span>${escape(r)}</span></div><div class="rail">${regions.map(([s,e])=>`<button class="cue" data-start="${s}" data-end="${e}" style="${segment(s,e)}" title="${describe(s,e)} · ${escape(p+' · '+r)}" aria-label="${escape(p+' '+r)} ${describe(s,e)}"></button>`).join('')}</div></div>`).join('');
    const section=parts.map(([s,e,label])=>`<button class="part" data-start="${s}" data-end="${e}" style="${segment(s,e)}" title="${label} · ${describe(s,e)}" aria-label="${label} ${describe(s,e)}"><span>${label}</span></button>`).join('');
    const intro=i===11&&j===15?'Guitar turns estimated from nine two-bar phrases. ':'';
    one('#mixer').innerHTML=`<div class="tape"><a href="albums/${a.page}"><img src="images/sleeves/${i+1}.svg" alt="${escape(a.title)}"></a><div><small>${escape(a.title)} · ${pad(j+1)}</small><h2>${escape(title)}</h2></div></div>
    <div class="transport"><button id="play">▶ Run guide</button><strong id="timer"></strong><span> / <span id="length">${clock(dur)}</span></span><div class="switch"><button id="prev" aria-label="Previous song">←</button><button id="next" aria-label="Next song">→</button></div></div>
    <div id="board">
    ${points.length?'<div class="cueSteps"><button aria-label="Previous cue" title="Previous cue">‹</button><button aria-label="Next cue" title="Next cue">›</button></div>':''}
    <div class="ruler"><span>0:00</span><span>${clock(Math.floor(dur/2))}</span><span>${clock(dur)}</span></div>
    <input id="seek" type="range" aria-label="Seek within song" min="0" step="0.1" max="${dur}" value="0">
    <div class="sections" aria-label="Song sections">${section}</div>${bars}<div class="needle"><i></i></div></div>
    <div id="readout" aria-live="polite" aria-atomic="true"></div>
    <p class="hint">${cues.length?intro+'Bars mark listening windows. Gaps are unmapped.':'Credits only. No instrument timings available for this track.'}</p>
    <div class="audioLine"><button id="open">＋ Add audio</button><input type="file" id="audio" accept="audio/*" hidden><span id="fileinfo">Silent guide · Your file stays on this device.</span><button hidden id="detach" aria-label="Remove audio">×</button></div>`;
    const source=link.includes('wooster')?'College of Wooster':'Aaron Krerowicz';
    one('#credits').innerHTML=`<h3>On the recording</h3><dl>${Object.entries(players).map(([name,role])=>`<dt class="${tone(name)}">${escape(name)}</dt><dd>${escape(role)}</dd>`).join('')}</dl>
    <details class="sources"><summary>Sources & timing</summary><p>Credits and lengths follow <a href="${a.ref}">The Paul McCartney Project</a> with editorial corrections. Credits can differ between accounts. ${link?`Section times from <a href="${escape(link)}">${source}</a>. Colored bars suggest a part to follow in that section. A player may enter late or rest. Editions can differ. ${intro}`:'No section data for this track.'}${i===11&&j===15?'<a href="https://www.beatlesebooks.com/the-end">Solo order ↗</a>':''}</p></details>`;
    playBtn=one('#play');slider=one('#seek');
    const timer=one('#timer'),needle=one('.needle i'),readout=one('#readout'),blocks=all('#board button');
    let last='',lastSecond=-1;
    const steps=all('.cueSteps button');
    if(steps.length){
      steps[0].onclick=()=>seek([...points].reverse().find(n=>n<position-.05)??0);
      steps[1].onclick=()=>seek(points.find(n=>n>position+.05)??dur);
    }
    const fit=()=>blocks.filter(b=>b.classList.contains('part')).forEach(b=>{
      const label=b.firstElementChild;
      if(label)label.style.visibility=label.offsetWidth+3>b.clientWidth?'hidden':'visible';
    });
    window.onresize=fit;fit();
    draw=()=>{
      const t=Math.min(position,dur);
      slider.value=t;
      needle.style.left=percent(t,dur);
      if(Math.floor(t)===lastSecond)return;
      lastSecond=Math.floor(t);
      timer.textContent=clock(t);
      slider.setAttribute('aria-valuetext',clock(t));
      const part=parts.find(([s,e])=>s<=t&&t<e);
      const now=cues.filter(([s,e])=>s<=t&&t<e);
      const html=`<small>${t>=dur?'End':part?.[2]||'Guide'}</small>`+(now.map(([s,e,p,r])=>`<span class="${tone(p)}">${escape(short(p))} · ${escape(r)} <time>${describe(s,e)}</time></span>`).join('')||`<span>${t>=dur?'End of track':cues.length?'No cue marked here':'See credits below'}</span>`);
      if(html!==last){
        last=html;readout.innerHTML=html;
        blocks.forEach(b=>b.classList.toggle('on',+b.dataset.start<=t&&t<+b.dataset.end));
      }
    };
    seek=v=>{
      position=Math.max(0,Math.min(+slider.max,Number.isFinite(v)?v:0));
      if(loaded)audio.currentTime=Math.min(audio.duration,position);
      previous=performance.now();draw();
    };
    slider.oninput=()=>seek(+slider.value);
    slider.onkeydown=e=>{
      if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(position+(e.key==='ArrowRight'?1:-1)*(e.shiftKey?5:1))}
    };
    one('#board').onclick=e=>{
      const b=e.target.closest('[data-start]');
      if(b)seek(+b.dataset.start);
      else if(e.target.matches('.rail,.sections'))seek(e.offsetX/e.target.clientWidth*dur);
    };
    playBtn.onclick=toggle;
    function step(n){
      query.value='';
      let next=i,num=j+n;
      if(num<0){next=(i+catalog.length-1)%catalog.length;num=catalog[next].songs.length-1}
      if(num>=a.songs.length){next=(i+1)%catalog.length;num=0}
      showTracks(false);
      jump(next,num);
    }
    one('#prev').onclick=()=>step(-1);
    one('#next').onclick=()=>step(1);
    one('#mixer').onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.target===slider)return;
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();seek(position+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:1));
      }else if(e.key===' '&&e.target===one('#mixer')){e.preventDefault();toggle()}
    };
    const file=one('#audio'),info=one('#fileinfo'),detach=one('#detach');
    one('#open').onclick=()=>file.click();
    function remove(){
      release();slider.max=dur;file.value='';playBtn.textContent='▶ Run guide';
      info.textContent='Silent guide · Your file stays on this device.';detach.hidden=true;
      seek(position);
    }
    detach.onclick=remove;
    file.onchange=()=>{
      const item=file.files[0];if(!item)return;
      const from=position;
      remove();info.textContent='Reading local file…';detach.hidden=false;
      const media=new Audio();
      audio=media;objectURL=URL.createObjectURL(item);
      const ready=()=>{
        stop();
        loaded=true;detach.hidden=false;
        audio.onended=()=>{stop();seek(0)};
        info.textContent=item.name+(Math.abs(audio.duration-dur)>3?' · Length differs, check the mix.':'');
        playBtn.textContent='▶ Play audio';seek(from<audio.duration?from:0);
      };
      const fallback=async()=>{
        media.onloadedmetadata=media.onerror=media.onpause=null;
        stop();loaded=false;
        try{
          const decoded=await decodeLocal(item);
          if(audio!==media){decoded.dispose();return}
          URL.revokeObjectURL(objectURL);objectURL=null;
          audio=decoded;ready();
        }catch{
          if(audio!==media)return;
          remove();info.textContent='This file couldn’t play here. Try another file or run the silent guide.';
        }
      };
      media.onloadedmetadata=()=>Number.isFinite(media.duration)&&media.duration>0?ready():fallback();
      media.onerror=fallback;
      media.onpause=()=>{if(playing&&media===audio&&media.paused)stop()};
      media.preload='auto';media.src=objectURL;media.load();
    };
    seek(Number.isFinite(start)?start:(i===11&&j===15?19:0));
    if(focusId)one('#'+focusId).focus({preventScroll:true});
  }
  window.addEventListener('hashchange',route);
  window.addEventListener('pagehide',stop);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  route();
}
