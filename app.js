const S = SITE, main = document.querySelector('main'), nav = document.querySelector('nav');
const tabs = {about:'About the Author', studio:'Reading Studio', text:'Full Play', before:'Before Reading', lenses:'Critical Lenses'};
const esc = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const clean = s => s.toLowerCase().replace(/[^a-z]+/g,' ').trim();
const lines = PLAY_TEXT.replace(/\r/g,'').trim().split('\n');
const ready = !lines[0].startsWith('PASTE');

// Join lines so a phrase can be found even when it wraps onto the next line.
function find(phrase, from=0, to=lines.length){
  let all='', at=[];
  for(let n=from;n<to;n++){const c=clean(lines[n]); if(!c) continue; for(const ch of c+' '){all+=ch; at.push(n);}}
  const p=clean(phrase), i=all.indexOf(p);
  return i<0 ? null : [at[i], at[i+p.length-1]];
}
// Section starts: "## 1", "## 2"... lines if present, otherwise the "start" words.
const label = /^\s*$|^\s*(##.*|[A-Z][A-Z :]{3,}.*|strophe.*|antistrophe.*|systema.*|epode)\s*$/;
const starts = S.sections.map((s,k)=>{
  let n = lines.findIndex(l=>l.trim()==='## '+(k+1));
  if(n<0){const f=find(s.start); if(!f) return -1; n=f[0]; while(n>0 && label.test(lines[n-1])) n--;}
  return n;
});
function range(k){
  if(starts[k]<0) return null;
  const later = starts.filter(n=>n>starts[k]);
  return [starts[k], later.length?Math.min(...later):lines.length];
}
const show = (a,b) => '<div class="lines">'+lines.slice(a,b).map((l,i)=>/^## /.test(l)?'':`<div class="l" data-n="${a+i}"><i>${a+i+1}</i><span>${esc(l)}</span></div>`).join('')+'</div>';
const missing = 'The play has not been added yet. Paste it into play-text.js.';

let read = []; try{read = JSON.parse(localStorage.getItem('antigone-read'))||[]}catch(e){}
let cur = 0, hide = false;

// Original artwork: the same Theban landscape, with one emblem for each section.
const emblems = [
 'M-45 40v-55q20-25 40 0v55M5 40v-55q20-25 40 0v55','M0 -45v85M-30 -20q30 40 60 0M-18 -45h36',
 'M-45 10q45 50 90 0zM0 10v-60l35 45z','M-45 40q45-110 90 0M-20 40l20-45 20 45',
 'M-25 40l10-70h30l10 70zM-15 -30q15-20 30 0','M0 40v-80M0 -10l-35-30M0 10l35-30M0 -25l20-25',
 'M-50 -20h35v60M50 -20h-35v60','M0 40q-90-55-25-80q20-5 25 20q5-25 25-20q65 25-25 80',
 'M-45 40v-45q45-60 90 0v45zM-12 40v-30h24v30','M-40 40v-80M-13 40v-80M14 40v-80M41 40v-80M-50 -10h100',
 'M-50 0q25-35 50 0q25-35 50 0M-25 30q12-20 25 0q12-20 25 0','M0 40v-60M0 -20q-30-35 0-35t0 35M-30 10q30 20 60 0',
 'M-40 40h80M-25 40v-60h50v60M0 -20q-25-25 0-40q25 15 0 40'];
const art = k => `<figure><svg viewBox="0 0 800 340" role="img" aria-label="Drawing for this section"><rect width="800" height="340" fill="#2b3a36"/><circle cx="${90+k*52}" cy="80" r="34" fill="#e8c9a0"/><path d="M0 270q200-70 420-10t380-20v100H0z" fill="#a4613f"/><path d="M0 315q260-45 800 0v25H0z" fill="#6f3d2b"/><path transform="translate(400 195) scale(1.6)" d="${emblems[k]}" fill="none" stroke="#f3eadb" stroke-width="4" stroke-linecap="round"/></svg><figcaption>Original illustration for this site</figcaption></figure>`;
const span = k => { const r=range(k); return r ? `Lines ${r[0]+1}–${r[1]}` : `Part ${k+1}`; };

const views = {
  about: ()=>S.about,
  text: ()=>'<h2>Full play</h2>'+(ready?'<p>Translation: R. C. Jebb. Line numbers count the lines of this copy, not the Greek original.</p>'+show(0,lines.length):`<p>${missing}</p>`),
  before: ()=>'<h2>Before reading</h2>'+S.people.map(p=>`<div class="who"><svg viewBox="0 0 100 100" role="img" aria-label="Mask for ${p[0]}"><path d="M30 35q20-12 40 0q2 32-20 45q-22-13-20-45M39 45h7M54 45h7M43 62q7 ${p[0]==='Creon'?-6:5} 14 0"/><path d="${p[2]}"/></svg><p><b>${p[0]}.</b> ${p[1]}</p></div>`).join('')+'<h3>Form, and what to watch for</h3><ul>'+S.form.map(f=>`<li>${f}</li>`).join('')+'</ul>',
  lenses: ()=>'<h2>Critical lenses</h2>'+S.lenses.map(l=>`<h3>${l[0]}</h3><p>${l[1]}</p><p class="q">${l[2]}</p>`).join(''),
  studio: ()=>{
    const s=S.sections[cur], r=range(cur), done=read.includes(cur), last=S.sections.length-1;
    const step=(k,t,on)=>`<button data-go="${k}" ${on?'':'disabled'}>${t}</button>`;
    return `<p class="kicker">Reading studio</p><h2>Kinship, law, burial.</h2><p>Read one section closely. Follow its words, choices and conflicts into discussion.</p>
    <div class="bar"><p>${last+1} sections · ${read.length} read</p><button id="unread" ${read.length>last?'disabled':''}>Next unread →</button></div>
    <div class="studio"><aside><h3>Section library</h3><label><input type="checkbox" id="hide" ${hide?'checked':''}> Hide read sections</label>`
    + S.sections.map((x,k)=>hide&&read.includes(k)&&k!==cur?'':`<button data-go="${k}" aria-current="${k===cur}"><small>${span(k)}${read.includes(k)?' · ✓ read':''}</small>${x.t}</button>`).join('')
    + `</aside><article><div class="pager">${step(cur-1,'← Previous',cur>0)}<span>${cur+1} / ${last+1}</span>${step(cur+1,'Next →',cur<last)}</div>
    <p class="pill">${span(cur)}</p><h3>${s.t}</h3><p class="intro">${s.i}</p>${art(cur)}<p>Select a phrase to highlight its lines:</p><div class="notes">`
    + s.notes.map((n,k)=>`<button data-note="${k}" aria-pressed="false">${n[0].replace('Dana','Danae')}</button>`).join('')
    + '</div><p id="say" aria-live="polite"></p>'
    + (!ready?`<p>${missing}</p>`:r?show(...r):'<p>This section was not found. Add a line reading ## '+(cur+1)+' before it in play-text.js.</p>')
    + `<p class="q">${s.q}</p><div class="pager">${step(cur-1,'← Previous',cur>0)}<button id="mark" aria-pressed="${done}">${done?'Read ✓':'Mark as read'}</button>${step(cur+1,'Next →',cur<last)}</div></article></div>`;
  }
};
function render(){
  const id = views[location.hash.slice(1)] ? location.hash.slice(1) : 'studio';
  nav.innerHTML = Object.entries(tabs).map(([k,v])=>`<a href="#${k}" ${k===id?'aria-current="page"':''}>${v}</a>`).join('');
  main.innerHTML = id==='studio' ? views[id]() : '<div class="read">'+views[id]()+'</div>';
}
main.addEventListener('click', e=>{
  const b=e.target.closest('button'); if(!b) return;
  if(b.dataset.go){cur=+b.dataset.go; render(); main.querySelector('.pager').scrollIntoView();}
  else if(b.id==='mark'){
    read = read.includes(cur) ? read.filter(k=>k!==cur) : [...read,cur];
    try{localStorage.setItem('antigone-read',JSON.stringify(read))}catch(e){}
    const y=scrollY; render(); scrollTo(0,y);
  } else if(b.id==='unread'){
    const n=S.sections.length; for(let i=1;i<=n;i++){const k=(cur+i)%n; if(!read.includes(k)){cur=k;break;}} render();
  } else if(b.dataset.note){
    const [words,why]=S.sections[cur].notes[b.dataset.note], r=range(cur), hit=ready&&r&&find(words,...r);
    main.querySelectorAll('[data-note]').forEach(x=>x.setAttribute('aria-pressed',x===b));
    main.querySelectorAll('.l').forEach(l=>l.classList.toggle('hit',!!hit&&l.dataset.n>=hit[0]&&l.dataset.n<=hit[1]));
    main.querySelector('#say').textContent = why + (ready&&!hit?' (Phrase not found in this translation.)':'');
    if(hit) main.querySelector('.hit').scrollIntoView({block:'center'});
  }
});
main.addEventListener('change', e=>{if(e.target.id==='hide'){hide=e.target.checked; render();}});
addEventListener('hashchange', render); render();
