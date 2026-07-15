// Counter animation
function animateCounters(){
  document.querySelectorAll('[data-count]').forEach(el=>{
    const target=parseFloat(el.dataset.count);
    const suffix=el.dataset.suffix||'';
    const dec=el.dataset.dec||0;
    const duration=1300,steps=50,inc=target/steps;
    let s=0,cur=0;
    const t=setInterval(()=>{
      s++;cur=Math.min(inc*s,target);
      el.textContent=(dec?cur.toFixed(dec):Math.round(cur)).toLocaleString()+suffix;
      if(s>=steps)clearInterval(t);
    },duration/steps);
  });
}
// Intersection observer for counters
const co=new IntersectionObserver(entries=>{
  entries.forEach(e=>{if(e.isIntersecting&&!e.target.dataset.done){e.target.dataset.done=1;animateCounterEl(e.target);}});
},{threshold:.5});
function animateCounterEl(el){
  const target=parseFloat(el.dataset.count);
  const suffix=el.dataset.suffix||'';
  const duration=1300,steps=50,inc=target/steps;
  let s=0;
  const t=setInterval(()=>{
    s++;const cur=Math.min(inc*s,target);
    el.textContent=Math.round(cur).toLocaleString()+suffix;
    if(s>=steps)clearInterval(t);
  },duration/steps);
}
document.querySelectorAll('[data-count]').forEach(el=>co.observe(el));

// Scroll reveal
const ro=new IntersectionObserver(entries=>{
  entries.forEach((e,i)=>{if(e.isIntersecting)setTimeout(()=>e.target.classList.add('visible'),i*70);});
},{threshold:.12});
document.querySelectorAll('.fade-up,.tl-item').forEach(el=>ro.observe(el));

// Flip cards
document.querySelectorAll('.flip-card').forEach(c=>c.addEventListener('click',()=>c.classList.toggle('flipped')));

// Personnel panel toggle
document.querySelectorAll('.tc-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    const open=btn.getAttribute('aria-expanded')==='true';
    btn.setAttribute('aria-expanded',String(!open));
    btn.nextElementSibling.classList.toggle('tc-open',!open);
  });
});

// Tab switcher (home page)
window.showPanel=function(id,btn){
  document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  const p=document.getElementById('p-'+id);if(p)p.classList.add('active');
  btn.classList.add('active');
};
