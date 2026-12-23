// ---- Lead delivery: every form posts to info@kortexdata.in (FormSubmit) then shows the thank-you page ----
// Paste the Google Apps Script web-app URL here (see mail-endpoint/README.md). Leave empty to use the FormSubmit fallback.
const KX_MAIL_ENDPOINT = '';
window.kxSend = function (subject, fields, o) {
  o = o || {};
  const TO = 'info@kortexdata.in';
  const note = o.note, btn = o.btn;
  const payload = Object.assign({}, fields, {
    _subject: subject, _template: 'table', _captcha: 'false', _honey: '',
    _autoresponse: 'Thank you for contacting Kortex Data Park. We have received your message and our team will get back to you within 24 hours. For anything urgent, call +91 98765 43210 or write to info@kortexdata.in.',
    'Page': location.href
  });
  if (fields.Email) { payload._replyto = fields.Email; payload.email = fields.Email; delete payload.Email; }   // FormSubmit needs a lowercase 'email' field for the visitor autoreply
  if (btn) { btn.disabled = true; btn.style.opacity = '.7'; }
  try { sessionStorage.setItem('kxLead', JSON.stringify({ name: fields.Name || fields['First name'] || '', kind: o.kind || 'enquiry' })); } catch (e) {}
  const mailFallback = () => 'mailto:' + TO + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(Object.keys(fields).map(k => k + ': ' + fields[k]).join('\n'));
  const fail = () => {
    if (btn) { btn.disabled = false; btn.style.opacity = ''; }
    if (note) { note.innerHTML = 'We could not send your message just now. Please <a href="' + mailFallback() + '" style="text-decoration:underline;font-weight:600">email us directly</a> or call +91 98765 43210.'; note.style.color = '#b42318'; }
  };
  // Google mail endpoint (Apps Script → Gmail/Google Workspace SMTP). When set, leads are sent through the site owner's Google account.
  if (KX_MAIL_ENDPOINT) {
    const body = new URLSearchParams({ subject: subject, kind: o.kind || 'enquiry', replyTo: fields.Email || '', page: location.href, _honey: '', fields: JSON.stringify(fields) });
    const done = () => { if (o.inline) { o.inline(); if (btn) btn.disabled = false; } else location.href = 'thank-you.html?k=' + encodeURIComponent(o.kind || 'enquiry'); };
    return fetch(KX_MAIL_ENDPOINT, { method: 'POST', mode: 'no-cors', keepalive: true, body: body }).then(done).catch(fail);
  }
  // FormSubmit fallback (AJAX): send the lead, then land the visitor on OUR thank-you page
  // keepalive lets the request finish even while the browser moves on to the thank-you page
  let moved = false;
  const go = () => { if (moved) return; moved = true; if (o.inline) { o.inline(); if (btn) btn.disabled = false; } else location.href = 'thank-you.html?k=' + encodeURIComponent(o.kind || 'enquiry'); };
  const slow = setTimeout(go, 2500);   // never leave the visitor stuck on a greyed-out button if the mail service is slow
  return fetch('https://formsubmit.co/ajax/' + TO, {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' }, body: JSON.stringify(payload)
  }).then(r => r.json().catch(() => ({})).then(j => { if (!r.ok || j.success === 'false' || j.success === false) { console.warn('Form service said:', j.message || r.status); throw new Error('send failed'); } }))
    .then(() => { clearTimeout(slow); go(); }).catch(() => { clearTimeout(slow); if (!moved) fail(); });
};

{
  // Header shadow on scroll
  const header = document.querySelector('.site-header');
  const onScroll = () => header && header.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile navigation
  const mnav = document.getElementById('mnav');
  document.getElementById('menuBtn')?.addEventListener('click', () => mnav.classList.add('open'));
  document.getElementById('mnavClose')?.addEventListener('click', () => mnav.classList.remove('open'));
  mnav?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mnav.classList.remove('open')));

  // Reveal on scroll (also triggers bar charts inside revealed blocks)
  const rvObs = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    rvObs.unobserve(e.target);
  }), { threshold: .15 });
  document.querySelectorAll('.rv').forEach(el => rvObs.observe(el));

  // Solutions page: side navigation scroll-spy
  const sideLinks = [...document.querySelectorAll('.side-nav>a[href^="#"]')];
  if (sideLinks.length) {
    const spy = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      sideLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + e.target.id));
    }), { rootMargin: '-40% 0px -55% 0px' });
    sideLinks.forEach(l => { const t = document.querySelector(l.getAttribute('href')); t && spy.observe(t); });
  }

  // Partners page: audience filter
  const filterBtns = document.querySelectorAll('.filter button');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.toggle('on', b === btn));
    const f = btn.dataset.f;
    document.querySelectorAll('.path[data-group]').forEach(p => p.classList.toggle('hide', f !== 'all' && p.dataset.group !== f));
  }));

  // FAQ accordion
  document.querySelectorAll('.faq-q').forEach(q => q.addEventListener('click', () => {
    const item = q.parentElement, open = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => { i.classList.remove('open'); i.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
    if (!open) { item.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
  }));

  // Contact form: preselect enquiry type from ?type=..., then open email app on submit
  const form = document.getElementById('contactForm');
  if (form) {
    const type = new URLSearchParams(location.search).get('type');
    if (type) { const r = form.querySelector(`input[name="type"][value="${CSS.escape(type)}"]`); if (r) r.checked = true; }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form);
      kxSend('Kortex enquiry: ' + f.get('type'), {
        'Enquiry type': f.get('type'), 'Name': f.get('name'), 'Company': f.get('company'),
        'Email': f.get('email'), 'Phone': f.get('phone'), 'Message': f.get('message') || ''
      }, { note: document.getElementById('formNote'), btn: form.querySelector('[type=submit]'), kind: 'enquiry' });
    });
  }

  // Newsletter (front-end only)
  document.querySelectorAll('.f-news form').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault();
    const inp = f.querySelector('input[type=email]');
    if (!inp || !inp.checkValidity()) { inp && inp.focus(); return; }
    kxSend('Newsletter subscription', { 'Email': inp.value.trim() }, { btn: f.querySelector('button'), kind: 'newsletter',
      inline: () => { f.outerHTML = '<p style="color:#fcd435;margin:0">Thanks — you\'re subscribed.</p>'; } });
  }));

  // Footer year
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
}

// Home (Torus layout): slider arrows, tabs, newsletter
{
  const sl = document.getElementById('thSlider');
  if (sl) {
    const prev = document.getElementById('thPrev'), next = document.getElementById('thNext');
    const step = () => sl.querySelector('.th-card').offsetWidth + 20;
    prev.addEventListener('click', () => sl.scrollBy({ left: -step(), behavior: 'smooth' }));
    next.addEventListener('click', () => sl.scrollBy({ left: step(), behavior: 'smooth' }));
    const upd = () => { prev.disabled = sl.scrollLeft < 5; next.disabled = sl.scrollLeft + sl.clientWidth >= sl.scrollWidth - 5; };
    sl.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
  }
  document.querySelectorAll('.th-tabs button').forEach(b => b.addEventListener('click', () => {
    document.querySelectorAll('.th-tabs button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.th-panel').forEach(p => p.classList.toggle('on', p.id === b.dataset.t));
  }));
  document.querySelectorAll('.th-sub').forEach(f => f.addEventListener('submit', e => {
    e.preventDefault(); const inp = f.querySelector('input[type=email]'); if (inp && !inp.checkValidity()) { inp.focus(); return; }
    kxSend('Newsletter subscription', { 'Email': inp ? inp.value.trim() : '' }, { btn: f.querySelector('button'), kind: 'newsletter', inline: () => { f.outerHTML = '<p style="color:#fff;font-weight:500;margin:0">Thanks — you\'re subscribed!</p>'; } });
  }));
}

// Services page: side nav scroll-spy
{
  const links=[...document.querySelectorAll('.sv-nav>a')];
  if(links.length){
    const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)links.forEach(l=>l.classList.toggle('active',l.getAttribute('href')==='#'+e.target.id))}),{rootMargin:'-40% 0px -55% 0px'});
    links.forEach(l=>{const t=document.querySelector(l.getAttribute('href'));t&&spy.observe(t)});
  }
}

// Partners page: path filter
{
  const bs=document.querySelectorAll('.pt-filter button');
  bs.forEach(b=>b.addEventListener('click',()=>{
    bs.forEach(x=>x.classList.toggle('on',x===b));
    document.querySelectorAll('.pt-path').forEach(p=>p.classList.toggle('hide',b.dataset.f!=='all'&&p.dataset.group!==b.dataset.f));
  }));
}

// Home hero slider: autoplay, dots, arrows, swipe, keyboard, pause on hover
{
  const box=document.getElementById('hs');
  if(box){
    const slides=[...box.querySelectorAll('.hs-slide')], dots=[...box.querySelectorAll('.hs-dots button')];
    const DUR=6000; box.style.setProperty('--hs-dur',DUR+'ms');
    let i=0, t=null, left=DUR, started=0;
    const go=n=>{
      i=(n+slides.length)%slides.length;
      slides.forEach((s,k)=>{s.classList.toggle('on',k===i);s.setAttribute('aria-hidden',k!==i)});
      dots.forEach((d,k)=>{d.classList.remove('on');void d.offsetWidth;d.classList.toggle('on',k===i);d.setAttribute('aria-selected',k===i)});
      schedule(DUR);
    };
    const schedule=ms=>{clearTimeout(t);left=ms;started=Date.now();if(!box.classList.contains('paused'))t=setTimeout(()=>go(i+1),ms)};
    dots.forEach((d,k)=>d.addEventListener('click',()=>go(k)));
    box.querySelector('.hs-prev').addEventListener('click',()=>go(i-1));
    box.querySelector('.hs-next').addEventListener('click',()=>go(i+1));
    box.addEventListener('mouseenter',()=>{box.classList.add('paused');clearTimeout(t);left-=Date.now()-started});
    box.addEventListener('mouseleave',()=>{box.classList.remove('paused');schedule(Math.max(left,800))});
    box.tabIndex=0;
    box.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
    let x0=null;
    box.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
    box.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)go(dx<0?i+1:i-1);x0=null});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(t);else schedule(DUR)});
    go(0);
  }
}

// Home full-width slider
{
  const fs=document.getElementById('fs');
  if(fs){
    const track=fs.querySelector('.fs-track'), slides=[...fs.querySelectorAll('.fs-slide')], tabs=[...fs.querySelectorAll('.fs-tabs button')];
    const DUR=6500; fs.style.setProperty('--fs-dur',DUR+'ms');
    let i=0,t=null,left=DUR,st=0;
    const sched=ms=>{clearTimeout(t);left=ms;st=Date.now();if(!fs.classList.contains('paused'))t=setTimeout(()=>go(i+1),ms)};
    const go=n=>{
      i=(n+slides.length)%slides.length;
      track.style.transform=`translateX(-${i*100}%)`;
      slides.forEach((s,k)=>{s.classList.toggle('on',k===i);s.setAttribute('aria-hidden',k!==i);s.querySelectorAll('a').forEach(a=>a.tabIndex=k===i?0:-1)});
      tabs.forEach((b,k)=>{b.classList.remove('on');void b.offsetWidth;b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i)});
      sched(DUR);
    };
    tabs.forEach((b,k)=>b.addEventListener('click',()=>go(k)));
    fs.querySelector('.fs-prev').addEventListener('click',()=>go(i-1));
    fs.querySelector('.fs-next').addEventListener('click',()=>go(i+1));
    fs.addEventListener('mouseenter',()=>{fs.classList.add('paused');clearTimeout(t);left-=Date.now()-st});
    fs.addEventListener('mouseleave',()=>{fs.classList.remove('paused');sched(Math.max(left,800))});
    document.addEventListener('keydown',e=>{if(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;const r=fs.getBoundingClientRect();if(r.bottom<0)return;if(e.key==='ArrowRight')go(i+1);if(e.key==='ArrowLeft')go(i-1)});
    let x0=null;
    fs.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});
    fs.addEventListener('touchend',e=>{if(x0===null)return;const dx=e.changedTouches[0].clientX-x0;if(Math.abs(dx)>40)go(dx<0?i+1:i-1);x0=null});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)clearTimeout(t);else sched(DUR)});
    go(0);
  }
}

// Solutions option 2: tabbed explorer
{
  const tabs=[...document.querySelectorAll('.sx-tab')];
  if(tabs.length){
    const show=id=>{tabs.forEach(t=>{const on=t.dataset.t===id;t.classList.toggle('on',on);t.setAttribute('aria-selected',on)});document.querySelectorAll('.sx-panel').forEach(p=>p.classList.toggle('on',p.id===id))};
    tabs.forEach(t=>t.addEventListener('click',()=>{show(t.dataset.t);if(innerWidth<1024)t.scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'})}));
    document.querySelectorAll('[data-go]').forEach(a=>a.addEventListener('click',()=>show(a.dataset.go)));
    const h=location.hash.replace('#','');if(h&&document.getElementById('sx-'+h)){show('sx-'+h);setTimeout(()=>document.getElementById('sx').scrollIntoView({block:'start'}),60)}
  }
}

// Services option 2: accordion + overview cards
{
  const items=[...document.querySelectorAll('.s2-item')];
  if(items.length){
    const open=(el,scroll)=>{items.forEach(x=>{const on=x===el;x.classList.toggle('open',on);x.querySelector('.s2-q').setAttribute('aria-expanded',on)});if(scroll)setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'start'}),500)};
    items.forEach(x=>x.querySelector('.s2-q').addEventListener('click',()=>{x.classList.contains('open')?(x.classList.remove('open'),x.querySelector('.s2-q').setAttribute('aria-expanded',false)):open(x)}));
    document.querySelectorAll('[data-open]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();open(document.getElementById(a.dataset.open),true)}));
    const h=location.hash.replace('#','');const tgt=h&&(document.getElementById('s2-'+h)||document.getElementById(h));if(tgt&&tgt.classList.contains('s2-item'))open(tgt,true);
  }
}

// Home: Our solutions slider arrows
{
  const sl=document.getElementById('hsol');
  if(sl){
    const prev=document.querySelector('.hsol-prev'), next=document.querySelector('.hsol-next');
    const step=()=>{const c=sl.querySelector('.tile');return c?c.offsetWidth+14:300};
    prev.addEventListener('click',()=>sl.scrollBy({left:-step(),behavior:'smooth'}));
    next.addEventListener('click',()=>sl.scrollBy({left:step(),behavior:'smooth'}));
    const upd=()=>{prev.disabled=sl.scrollLeft<5;next.disabled=sl.scrollLeft+sl.clientWidth>=sl.scrollWidth-5};
    sl.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);upd();
  }
}

// Home newsletter
document.querySelectorAll('.nl-form').forEach(f=>f.addEventListener('submit',e=>{
  e.preventDefault();
  const inp=f.querySelector('input[type=email]');
  if(!inp.value||!inp.checkValidity()){f.classList.add('err');inp.focus();return}
  f.classList.remove('err');
  kxSend('Newsletter subscription',{'Email':inp.value.trim()},{btn:f.querySelector('button'),kind:'newsletter',inline:()=>{f.innerHTML='<p class="nl-msg">Thanks — you\'re subscribed! Look out for Kortex updates in your inbox.</p>';}});
}));

// GCC Connect form: check required fields, then open email app with the details
(function(){
  const g=document.getElementById('gccForm'); if(!g) return;
  g.addEventListener('submit',e=>{
    e.preventDefault();
    let bad=null;
    g.querySelectorAll('[required]').forEach(el=>{const ok=el.type==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()):!!el.value.trim();el.closest('.gc-f').classList.toggle('err',!ok);if(!ok&&!bad)bad=el;});
    const note=document.getElementById('gccNote');
    if(bad){note.textContent='Please fill in all required fields.';bad.focus();return;}
    const f=new FormData(g);
    kxSend('GCC Connect assessment: '+f.get('company'),{
      'Name':f.get('first')+' '+f.get('last'),'Email':f.get('email'),'Job title':f.get('title'),'Company':f.get('company'),
      'Country':f.get('country'),'Request a call':f.get('call')?'Yes':'No','Comments':f.get('comments')||''
    },{note:note,btn:g.querySelector('[type=submit]'),kind:'gcc'});
  });
  g.querySelectorAll('.gc-f [required]').forEach(el=>el.addEventListener('input',()=>el.closest('.gc-f').classList.remove('err')));
})();

// Top bar "Joint Venture": enquiry popup
{
  const links=document.querySelectorAll('[data-jv-call]');
  if(links.length){
    const d=document.createElement('dialog');
    d.className='jv-modal';
    d.setAttribute('aria-labelledby','jvTitle');
    const fld=(id,lbl,attrs,full)=>`<div class="fld${full?' full':''}"><label for="${id}">${lbl} *</label>${attrs}</div>`;
    d.innerHTML=`<form class="jv-box" novalidate>
      <button type="button" class="jv-x" aria-label="Close">&times;</button>
      <h2 id="jvTitle">Build Together With Kortex</h2>
      <p class="jv-lead">Share your project requirements and partnership model. Our team will explore the right next steps with you.</p>
      <div class="ct-fields jv-fields">
        ${fld('jv-name','Full Name','<input id="jv-name" name="name" required autocomplete="name">')}
        ${fld('jv-company','Company Name','<input id="jv-company" name="company" required autocomplete="organization">')}
        ${fld('jv-email','Email Address','<input id="jv-email" name="email" type="email" required autocomplete="email">')}
        ${fld('jv-phone','Phone Number','<input id="jv-phone" name="phone" type="tel" required autocomplete="tel">')}
        ${fld('jv-msg','Message','<textarea id="jv-msg" name="message" required placeholder="Type Message"></textarea>',1)}
      </div>
      <button type="submit" class="bn-btn jv-send">Submit <svg viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7"/></svg></button>
      <p class="jv-note" role="status"></p>
    </form>`;
    document.body.appendChild(d);
    const f=d.querySelector('form'), note=d.querySelector('.jv-note');
    const open=e=>{e.preventDefault();note.textContent='';f.querySelectorAll('.err').forEach(x=>x.classList.remove('err'));d.showModal();setTimeout(()=>f.name.focus(),50);};
    links.forEach(a=>a.addEventListener('click',open));
    d.querySelector('.jv-x').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close();});
    f.addEventListener('submit',e=>{
      e.preventDefault();
      let bad=null;
      f.querySelectorAll('input,textarea').forEach(el=>{
        let ok=el.value.trim()!=='';
        if(ok&&el.type==='email')ok=/^\S+@\S+\.\S+$/.test(el.value.trim());
        if(ok&&el.type==='tel')ok=el.value.replace(/\D/g,'').length>=10;
        el.classList.toggle('err',!ok); if(!ok&&!bad)bad=el;
      });
      if(bad){note.textContent='Please fill in all fields correctly.';bad.focus();return;}
      const v=k=>f[k].value.trim();
      kxSend('Joint Venture enquiry',{'Name':v('name'),'Company':v('company'),'Email':v('email'),'Phone':v('phone'),'Message':v('message')},{note:note,btn:f.querySelector('[type=submit]'),kind:'jv'});
    });
  }
}

// Partners page "Become a Partner": partner application popup
{
  const links=document.querySelectorAll('[data-partner-form]');
  if(links.length){
    const cats=['EPC & construction','Project services','Power & electrical','DC design & engineering','Cooling & mechanical','Connectivity & carriers','Networking & fibre','Monitoring','IT & servers','Security systems','Backup power','Fire & safety'];
    const d=document.createElement('dialog');
    d.className='jv-modal pa-modal';
    d.setAttribute('aria-labelledby','paTitle');
    const fld=(id,lbl,attrs,full)=>`<div class="fld${full?' full':''}"><label for="${id}">${lbl} *</label>${attrs}</div>`;
    d.innerHTML=`<form class="jv-box" novalidate>
      <button type="button" class="jv-x" aria-label="Close">&times;</button>
      <h2 id="paTitle">Partner Application</h2>
      <p class="jv-lead">Tell us about your company and the services you offer. Our team will get back to you.</p>
      <div class="ct-fields jv-fields">
        ${fld('pa-name','Full Name','<input id="pa-name" name="name" required autocomplete="name">')}
        ${fld('pa-company','Company Name','<input id="pa-company" name="company" required autocomplete="organization">')}
        ${fld('pa-email','Email Address','<input id="pa-email" name="email" type="email" required autocomplete="email">')}
        ${fld('pa-phone','Phone Number','<input id="pa-phone" name="phone" type="tel" required autocomplete="tel">')}
        ${fld('pa-type','Select Partner Type','<select id="pa-type" name="partner" required><option value="">Select partner type</option>'+cats.map(c=>`<option>${c.replace(/&/g,'&amp;')}</option>`).join('')+'</select>',1)}
        <div class="fld full"><label for="pa-msg">Message</label><textarea id="pa-msg" name="message" placeholder="Type Message"></textarea></div>
      </div>
      <button type="submit" class="bn-btn jv-send">Submit <svg viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7"/></svg></button>
      <p class="jv-note" role="status"></p>
    </form>`;
    document.body.appendChild(d);
    const f=d.querySelector('form'), note=d.querySelector('.jv-note');
    const open=e=>{e.preventDefault();note.textContent='';f.querySelectorAll('.err').forEach(x=>x.classList.remove('err'));d.showModal();setTimeout(()=>f.name.focus(),50);};
    links.forEach(a=>{a.addEventListener('click',open);if(a.tagName!=='A')a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')open(e);});});
    if(location.hash==='#become-partner') setTimeout(()=>open({preventDefault(){}}),300);
    d.querySelector('.jv-x').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close();});
    f.addEventListener('submit',e=>{
      e.preventDefault();
      let bad=null;
      f.querySelectorAll('[required]').forEach(el=>{
        let ok=el.value.trim()!=='';
        if(ok&&el.type==='email')ok=/^\S+@\S+\.\S+$/.test(el.value.trim());
        if(ok&&el.type==='tel')ok=el.value.replace(/\D/g,'').length>=10;
        el.classList.toggle('err',!ok); if(!ok&&!bad)bad=el;
      });
      if(bad){note.textContent='Please fill in all required fields correctly.';bad.focus();return;}
      const v=k=>f[k].value.trim();
      kxSend('Partner application: '+v('partner'),{'Name':v('name'),'Company':v('company'),'Email':v('email'),'Phone':v('phone'),'Partner type':v('partner'),'Message':v('message')},{note:note,btn:f.querySelector('[type=submit]'),kind:'partner'});
    });
  }
}

// Partners page "Discuss your project": project enquiry popup (image or button)
{
  const links=document.querySelectorAll('[data-project-form]');
  if(links.length){
    const d=document.createElement('dialog');
    d.className='jv-modal pj-modal';
    d.setAttribute('aria-labelledby','pjTitle');
    const fld=(id,lbl,attrs,full)=>`<div class="fld${full?' full':''}"><label for="${id}">${lbl} *</label>${attrs}</div>`;
    d.innerHTML=`<form class="jv-box" novalidate>
      <button type="button" class="jv-x" aria-label="Close">&times;</button>
      <h2 id="pjTitle">Discuss Your Project</h2>
      <div class="ct-fields jv-fields">
        ${fld('pj-name','Full Name','<input id="pj-name" name="name" required autocomplete="name">')}
        ${fld('pj-company','Company Name','<input id="pj-company" name="company" required autocomplete="organization">')}
        ${fld('pj-email','Email Address','<input id="pj-email" name="email" type="email" required autocomplete="email">')}
        ${fld('pj-phone','Phone Number','<input id="pj-phone" name="phone" type="tel" required autocomplete="tel">')}
        ${fld('pj-mw','MW Requirement','<select id="pj-mw" name="mw" required><option value="">Select MW requirement</option><option>10–20 MW</option><option>20–50 MW</option><option>50–100 MW</option><option>100+ MW</option></select>',1)}
        ${fld('pj-msg','Message','<textarea id="pj-msg" name="message" required placeholder="Tell us about your project"></textarea>',1)}
      </div>
      <button type="submit" class="bn-btn jv-send">Submit <svg viewBox="0 0 24 24"><path d="M5 12h14M13 5l7 7-7 7"/></svg></button>
      <p class="jv-note" role="status"></p>
    </form>`;
    document.body.appendChild(d);
    const f=d.querySelector('form'), note=d.querySelector('.jv-note');
    const open=e=>{e.preventDefault();note.textContent='';f.querySelectorAll('.err').forEach(x=>x.classList.remove('err'));d.showModal();setTimeout(()=>f.name.focus(),50);};
    links.forEach(a=>{
      a.addEventListener('click',open);
      if(a.tagName!=='A')a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')open(e);});
    });
    d.querySelector('.jv-x').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close();});
    f.addEventListener('submit',e=>{
      e.preventDefault();
      let bad=null;
      f.querySelectorAll('input,textarea,select').forEach(el=>{
        let ok=el.value.trim()!=='';
        if(ok&&el.type==='email')ok=/^\S+@\S+\.\S+$/.test(el.value.trim());
        if(ok&&el.type==='tel')ok=el.value.replace(/\D/g,'').length>=10;
        el.classList.toggle('err',!ok); if(!ok&&!bad)bad=el;
      });
      if(bad){note.textContent='Please fill in all fields correctly.';bad.focus();return;}
      const v=k=>f[k].value.trim();
      kxSend('Project enquiry: '+v('company'),{'Name':v('name'),'Company':v('company'),'Email':v('email'),'Phone':v('phone'),'MW requirement':v('mw'),'Message':v('message')},{note:note,btn:f.querySelector('[type=submit]'),kind:'project'});
    });
  }
}

// Solutions page (mobile): turn the tabbed explorer into a +/- accordion
{
  const panels=[...document.querySelectorAll('.sx-panels .sx-panel')];
  if(panels.length){
    const heads=panels.map(p=>{
      const tab=document.querySelector(`.sx-tab[data-t="${p.id}"]`);
      const b=document.createElement('button');
      b.type='button'; b.className='sx-acc'; b.setAttribute('aria-controls',p.id); b.setAttribute('aria-expanded','false');
      b.innerHTML=`<span class="sx-n">${tab?tab.querySelector('.sx-n').textContent:''}</span><span class="sx-tt"><b>${tab?tab.querySelector('.sx-tt b').innerHTML:p.querySelector('h2').innerHTML}</b>${tab&&tab.querySelector('.sx-tt small')?`<small>${tab.querySelector('.sx-tt small').innerHTML}</small>`:''}</span><i aria-hidden="true"></i>`;
      p.parentNode.insertBefore(b,p);
      return b;
    });
    const set=(p,open)=>{p.classList.toggle('acc-open',open);heads[panels.indexOf(p)].setAttribute('aria-expanded',open);heads[panels.indexOf(p)].classList.toggle('on',open)};
    heads.forEach((b,i)=>b.addEventListener('click',()=>{
      const p=panels[i], open=!p.classList.contains('acc-open');
      panels.forEach(x=>set(x,false)); set(p,open);
      if(open) setTimeout(()=>b.scrollIntoView({behavior:'smooth',block:'start'}),60);
    }));
    const h=location.hash.replace('#',''); const start=document.getElementById('sx-'+h)||panels[0];
    if(panels.includes(start)) set(start,true);
  }
}

// Inner pages: "Back" link in front of the breadcrumb (previous page, or Home if there is none),
// plus a copy of the breadcrumb that sticks under the header once the banner scrolls away
{
  const crumbs=document.querySelector('.ab-crumbs');
  if(crumbs && !document.body.classList.contains('fs-home')){
    const goBack=e=>{
      let same=false; try{same=document.referrer && new URL(document.referrer).origin===location.origin && document.referrer!==location.href;}catch(_){}
      if(same && history.length>1){e.preventDefault();history.back();}
    };
    const a=document.createElement('a');
    a.href='index.html'; a.className='crumb-back'; a.setAttribute('aria-label','Back to previous page');
    a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 5l-7 7 7 7"/></svg>Back';
    const sep=document.createElement('span'); sep.className='crumb-sep'; sep.setAttribute('aria-hidden','true'); sep.textContent='|';
    crumbs.prepend(a,sep);
    a.addEventListener('click',goBack);

    const header=document.querySelector('.site-header');
    if(header){
      const bar=document.createElement('div'); bar.className='crumb-bar'; bar.setAttribute('aria-hidden','true');
      const w=document.createElement('div'); w.className='wrap';
      const copy=crumbs.cloneNode(true); copy.className='crumbs crumb-bar-in'; copy.removeAttribute('aria-label');
      copy.querySelectorAll('a').forEach(x=>x.tabIndex=-1);
      copy.querySelector('.crumb-back')?.addEventListener('click',goBack);
      w.appendChild(copy); bar.appendChild(w); header.appendChild(bar);
      const tick=()=>{
        const hb=header.getBoundingClientRect().bottom - (bar.classList.contains('on')?bar.offsetHeight:0);
        const on=crumbs.getBoundingClientRect().bottom < hb;
        if(on!==bar.classList.contains('on')){bar.classList.toggle('on',on);bar.setAttribute('aria-hidden',String(!on));copy.querySelectorAll('a').forEach(x=>x.tabIndex=on?0:-1);}
      };
      window.addEventListener('scroll',tick,{passive:true}); window.addEventListener('resize',tick); tick();
    }
  }
}

// All pages: back-to-top button
{
  const b=document.createElement('button');
  b.type='button'; b.className='to-top'; b.setAttribute('aria-label','Back to top');
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
  document.body.appendChild(b);
  const tick=()=>b.classList.toggle('show',window.scrollY>600);
  window.addEventListener('scroll',tick,{passive:true}); tick();
  b.addEventListener('click',()=>window.scrollTo({top:0,behavior:'smooth'}));
}

// Team page: arrow in the photo opens the member's full profile beside their card (other cards hide)
{
  const grid=document.querySelector('.tm-grid'), panel=grid&&grid.querySelector('.tm-detail');
  if(grid&&panel){
    const cards=[...grid.querySelectorAll('.tm-card')];
    let cur=null;
    const close=()=>{
      if(!cur)return; const btn=cur.querySelector('.tm-open');
      grid.classList.remove('tm-detail-on'); cards.forEach(c=>c.classList.remove('on')); panel.hidden=true; panel.innerHTML='';
      btn.setAttribute('aria-expanded','false'); btn.setAttribute('aria-label','View profile'); btn.focus(); cur=null;
    };
    const open=c=>{
      const bio=c.querySelector('.tm-bio'); if(!bio)return;
      if(cur)cards.forEach(x=>x.classList.remove('on'));
      cur=c; c.classList.add('on'); grid.classList.add('tm-detail-on');
      panel.innerHTML='<button type="button" class="tm-detail-x" aria-label="Close profile">&times;</button>'+bio.innerHTML;
      panel.querySelectorAll('a[href]').forEach(a=>{a.target='_blank';a.rel='noopener';});
      panel.hidden=false;
      const btn=c.querySelector('.tm-open'); btn.setAttribute('aria-expanded','true'); btn.setAttribute('aria-label','Close profile');
      panel.querySelector('.tm-detail-x').addEventListener('click',close);
      const y=grid.getBoundingClientRect().top+scrollY-130; if(Math.abs(scrollY-y)>40) window.scrollTo({top:y,behavior:'smooth'});
      panel.querySelector('h3')?.setAttribute('tabindex','-1'); panel.querySelector('h3')?.focus({preventScroll:true});
    };
    cards.forEach(c=>{
      const btn=c.querySelector('.tm-open'); if(!btn)return;
      btn.addEventListener('click',e=>{e.stopPropagation(); cur===c?close():open(c);});
      c.querySelector('.tm-ph,.tm-photo img')?.addEventListener('click',()=>btn.click());
      c.querySelector('.tm-info h3')?.addEventListener('click',()=>btn.click());
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
  }
}

// Popup forms: custom dropdown for <select> (phones otherwise show a full-screen picker)
{
  const enhance=sel=>{
    if(sel.dataset.cs)return; sel.dataset.cs='1';
    const wrap=document.createElement('div'); wrap.className='cs';
    sel.parentNode.insertBefore(wrap,sel); wrap.appendChild(sel);
    sel.classList.add('cs-native'); sel.setAttribute('aria-hidden','true'); sel.tabIndex=-1;
    const btn=document.createElement('button'); btn.type='button'; btn.className='cs-btn';
    btn.id=(sel.id||'cs')+'-btn'; btn.setAttribute('aria-haspopup','listbox'); btn.setAttribute('aria-expanded','false');
    const lbl=sel.id&&document.querySelector(`label[for="${sel.id}"]`); if(lbl){lbl.htmlFor=btn.id;}
    const list=document.createElement('ul'); list.className='cs-list'; list.setAttribute('role','listbox'); list.tabIndex=-1;
    const ph=[...sel.options].find(o=>o.value==='');
    const opts=[...sel.options].filter(o=>o.value!=='');
    opts.forEach((o,i)=>{const li=document.createElement('li');li.setAttribute('role','option');li.dataset.v=o.value;li.textContent=o.textContent;li.id=btn.id+'-o'+i;list.appendChild(li);});
    wrap.append(btn,list);
    let act=-1;
    const items=()=>[...list.children];
    const paint=()=>{const o=sel.options[sel.selectedIndex];btn.textContent=o&&o.value?o.textContent:(ph?ph.textContent:'Select');btn.classList.toggle('ph',!(o&&o.value));items().forEach(li=>li.setAttribute('aria-selected',String(li.dataset.v===sel.value)));};
    const hi=i=>{act=i;items().forEach((li,j)=>li.classList.toggle('act',j===i));const li=items()[i];if(li){btn.setAttribute('aria-activedescendant',li.id);li.scrollIntoView({block:'nearest'});}};
    const open=()=>{wrap.classList.add('open');btn.setAttribute('aria-expanded','true');hi(Math.max(0,opts.findIndex(o=>o.value===sel.value)));};
    const close=()=>{wrap.classList.remove('open');btn.setAttribute('aria-expanded','false');btn.removeAttribute('aria-activedescendant');};
    const pick=i=>{const li=items()[i];if(!li)return;sel.value=li.dataset.v;sel.classList.remove('err');sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}));paint();close();btn.focus();};
    btn.addEventListener('click',()=>wrap.classList.contains('open')?close():open());
    list.addEventListener('click',e=>{const li=e.target.closest('li');if(li)pick(items().indexOf(li));});
    list.addEventListener('mousemove',e=>{const li=e.target.closest('li');if(li){const i=items().indexOf(li);if(i!==act){act=i;items().forEach((x,j)=>x.classList.toggle('act',j===i));}}});
    btn.addEventListener('keydown',e=>{
      const n=items().length, isOpen=wrap.classList.contains('open');
      if(e.key==='ArrowDown'){e.preventDefault();isOpen?hi(Math.min(n-1,act+1)):open();}
      else if(e.key==='ArrowUp'){e.preventDefault();isOpen?hi(Math.max(0,act-1)):open();}
      else if(e.key==='Enter'||e.key===' '){if(isOpen){e.preventDefault();pick(act);}}
      else if(e.key==='Escape'&&isOpen){e.preventDefault();e.stopPropagation();close();}
      else if(e.key==='Tab'){close();}
    });
    document.addEventListener('click',e=>{if(!wrap.contains(e.target))close();});
    sel.addEventListener('focus',()=>btn.focus());
    sel.form&&sel.form.addEventListener('reset',()=>setTimeout(paint));
    const dlg=sel.closest('dialog'); if(dlg) new MutationObserver(()=>{if(!dlg.open)close();paint();}).observe(dlg,{attributes:true,attributeFilter:['open']});
    paint();
  };
  document.querySelectorAll('.jv-box select, .gc-f select').forEach(enhance);
  // GCC form: the whole grey field opens the list, not just the text
  document.querySelectorAll('.gc-f.gc-sel').forEach(f=>f.addEventListener('click',e=>{
    const btn=f.querySelector('.cs-btn'); if(!btn||e.target.closest('.cs'))return; e.preventDefault(); e.stopPropagation(); btn.click(); btn.focus();
  }));
}

// News page: highlight the section tab that is in view
{
  const tabs=[...document.querySelectorAll('.nw-tabs a:not([hidden])')];
  if(tabs.length){
    const secs=tabs.map(a=>document.querySelector(a.getAttribute('href'))).filter(Boolean);
    const bar=document.querySelector('.nw-tabs-wrap'); let lock=0;
    const set=id=>tabs.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+id));
    const tick=()=>{if(Date.now()<lock)return;const line=(bar?bar.getBoundingClientRect().bottom:200)+80;let cur=secs[0];secs.forEach(s=>{if(s.getBoundingClientRect().top<line)cur=s;});
      if(innerHeight+scrollY>=document.documentElement.scrollHeight-4)cur=secs[secs.length-1];set(cur.id);};
    tabs.forEach(a=>a.addEventListener('click',()=>{set(a.getAttribute('href').slice(1));lock=Date.now()+900;}));
    window.addEventListener('scroll',tick,{passive:true}); tick();
  }
}

// Article pages: "copy link" share button
document.querySelectorAll('[data-copy-link]').forEach(a=>a.addEventListener('click',e=>{
  e.preventDefault();
  const done=()=>{a.setAttribute('aria-label','Link copied');a.style.background='#fcd435';setTimeout(()=>{a.style.background='';a.setAttribute('aria-label','Copy link');},1500);};
  if(navigator.clipboard)navigator.clipboard.writeText(location.href).then(done,done);else done();
}));

// Article pages: real LinkedIn / X share links for the current page
document.querySelectorAll('.ar-share a').forEach(a=>{
  const u=encodeURIComponent(location.href), t=encodeURIComponent(document.title);
  const l=a.getAttribute('aria-label')||'';
  if(l.includes('LinkedIn')) a.href='https://www.linkedin.com/sharing/share-offsite/?url='+u;
  else if(l.includes('X')) a.href='https://twitter.com/intent/tweet?url='+u+'&text='+t;
  else return;
  a.target='_blank'; a.rel='noopener';
});

// News page: keep the Articles / Press Releases / Blogs tabs visible below the header and the sticky breadcrumb bar
{
  const tw=document.querySelector('.nw-tabs-wrap'), hdr=document.querySelector('.site-header');
  if(tw&&hdr){
    const place=()=>{
      const bar=hdr.querySelector('.crumb-bar');
      const extra=bar&&bar.classList.contains('on')?bar.scrollHeight:0;
      tw.style.top=(hdr.offsetHeight+extra)+'px';
      document.querySelectorAll('.nw-sec').forEach(s=>s.style.scrollMarginTop=(hdr.offsetHeight+extra+tw.offsetHeight-40)+'px');
    };
    window.addEventListener('scroll',place,{passive:true}); window.addEventListener('resize',place); place();
  }
}

// Press photo-gallery page: lightbox
{
  const lb=document.querySelector('.pg-lb'), items=[...document.querySelectorAll('.pg-item')];
  if(lb&&items.length){
    const img=lb.querySelector('img'), cap=lb.querySelector('figcaption'); let i=0, last=null;
    const show=k=>{i=(k+items.length)%items.length;const src=items[i].querySelector('img');img.src=src.src;img.alt=src.alt;cap.textContent=`Photo ${i+1} of ${items.length}`;};
    const open=k=>{last=document.activeElement;show(k);lb.hidden=false;document.documentElement.style.overflow='hidden';lb.querySelector('.pg-x').focus();};
    const close=()=>{lb.hidden=true;document.documentElement.style.overflow='';last&&last.focus();};
    items.forEach((b,k)=>b.addEventListener('click',()=>open(k)));
    lb.querySelector('.pg-x').addEventListener('click',close);
    lb.querySelector('.pg-prev').addEventListener('click',()=>show(i-1));
    lb.querySelector('.pg-next').addEventListener('click',()=>show(i+1));
    lb.addEventListener('click',e=>{if(e.target===lb)close();});
    document.addEventListener('keydown',e=>{if(lb.hidden)return;if(e.key==='Escape')close();if(e.key==='ArrowLeft')show(i-1);if(e.key==='ArrowRight')show(i+1);});
  }
}

// News page: India / Global sub-tabs inside DC News
{
  const bar=document.querySelector('.nw-sub');
  if(bar){
    const btns=[...bar.querySelectorAll('[role=tab]')];
    const show=b=>{btns.forEach(x=>{const on=x===b;x.classList.toggle('on',on);x.setAttribute('aria-selected',String(on));x.tabIndex=on?0:-1;document.getElementById(x.getAttribute('aria-controls')).hidden=!on;});};
    btns.forEach((b,i)=>{b.addEventListener('click',()=>show(b));b.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const n=btns[(i+(e.key==='ArrowRight'?1:-1)+btns.length)%btns.length];show(n);n.focus();}});});
    btns.forEach((x,i)=>x.tabIndex=i?-1:0);
  }
}

// Services page: tiles open the service details in a popup (desktop); mobile keeps the accordion
{
  const tiles=document.querySelectorAll('.b2 [data-svc]');
  if(tiles.length){
    const d=document.createElement('dialog');
    d.className='jv-modal sv-modal';
    d.innerHTML='<div class="jv-box"><button type="button" class="jv-x" aria-label="Close">&times;</button><div class="sv-body"></div></div>';
    document.body.appendChild(d);
    const body=d.querySelector('.sv-body');
    const show=k=>{
      const it=document.getElementById('s2-'+k); if(!it) return false;
      const q=it.querySelector('.s2-q');
      body.innerHTML='<div class="sv-head">'+q.querySelector('.sv-ic').outerHTML+'<h2>'+q.querySelector('.s2-t').textContent+'</h2>'+q.querySelector('.s2-f').outerHTML+'</div>';
      body.appendChild(it.querySelector('.s2-in').cloneNode(true));
      d.showModal(); return true;
    };
    tiles.forEach(t=>t.addEventListener('click',e=>{e.preventDefault();show(t.dataset.svc)}));
    d.querySelector('.jv-x').addEventListener('click',()=>d.close());
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    const h=location.hash.replace('#','');
    if(h&&matchMedia('(min-width:761px)').matches&&document.getElementById('s2-'+h)) setTimeout(()=>show(h),250);
  }
}
