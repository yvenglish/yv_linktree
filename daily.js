(() => {
  'use strict';
  if (window.YVGlossary) return;
  let current = null;
  let note;
  const close = () => {
    if (!current) return;
    current.setAttribute('aria-expanded', 'false');
    current.removeAttribute('aria-describedby');
    note.hidden = true;
    current = null;
  };
  function position() {
    if (!current || !note) return;
    if (!current.isConnected) { close(); return; }
    const r = current.getBoundingClientRect();
    const width = document.documentElement.clientWidth;
    const height = document.documentElement.clientHeight;
    if (r.bottom < 0 || r.top > height) { close(); return; }
    const mid = r.left + r.width / 2;
    const left = Math.max(10, Math.min(mid - note.offsetWidth / 2, width - note.offsetWidth - 10));
    const above = r.top - note.offsetHeight - 9 >= 8;
    note.style.left = left + 'px';
    note.style.top = (above ? r.top - note.offsetHeight - 9 : r.bottom + 9) + 'px';
    note.style.setProperty('--yv-arrow', Math.max(10, Math.min(mid-left, note.offsetWidth-10)) + 'px');
    note.dataset.side = above ? 'top' : 'bottom';
  }
  function open(btn) {
    if (!note) {
      note = document.createElement('span');
      note.className = 'yv-word-tip';
      note.id = 'yv-glossary-tip';
      note.setAttribute('role','tooltip');
      note.setAttribute('aria-live','polite');
      document.body.append(note);
    }
    current = btn;
    btn.setAttribute('aria-expanded','true');
    btn.setAttribute('aria-describedby',note.id);
    const theme = getComputedStyle(btn);
    note.style.setProperty('--yv-tip-bg', theme.getPropertyValue('--yv-bubble').trim() || '#240746');
    note.style.setProperty('--yv-tip-fg', theme.getPropertyValue('--yv-bubble-ink').trim() || '#fffdf8');
    note.textContent = btn.dataset.yvMeaning;
    note.hidden = false;
    position();
  }
  document.addEventListener('click', e => {
    const btn = e.target instanceof Element && e.target.closest('button.yv-word[data-yv-meaning]');
    const old = current;
    close();
    if (btn && btn !== old) open(btn);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.addEventListener('focusin', e => { if (current && e.target !== current) close(); });
  window.addEventListener('resize', position, { passive:true });
  window.addEventListener('scroll', position, { passive:true, capture:true });
  function word(label, meaning) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'yv-word';
    btn.textContent = label;
    btn.dataset.yvMeaning = meaning;
    btn.setAttribute('aria-expanded','false');
    return btn;
  }
  function render(text) {
    const result = document.createDocumentFragment();
    const pattern = /\[([^\]\n]+)\]\(([^()\n]+)\)/g;
    let index = 0;
    for (const match of text.matchAll(pattern)) {
      result.append(text.slice(index, match.index), word(match[1], match[2]));
      index = match.index + match[0].length;
    }
    result.append(text.slice(index));
    return result;
  }
  window.YVGlossary = Object.freeze({word, render, close});
  const data = {
    en: {
      lang:'en', title:'At the checkout',
      lines:['Cashier: Your total is [thirty dollars](trinta dólares).','Nina: Sorry, did you say thirteen or thirty?','Cashier: Thirty. The smaller bottle costs thirteen.','Nina: Can I get the smaller one [instead](no lugar desta)?'],
      question:'Which bottle costs thirteen dollars?', options:['The larger bottle.','The smaller bottle.','Both bottles.'],
      success:'Isso! “The smaller bottle costs thirteen.”', fail:'Ainda não. Procure no diálogo qual garrafa custa thirteen.'
    },
    es: {
      lang:'es-ES', title:'¿Sale del andén cuatro?',
      lines:['Lucía: Perdone, ¿el tren a Valencia sale del [andén](plataforma) cuatro?','Empleado: No, sale del seis.','Lucía: ¿Y [a qué hora sale](a que horas sai)?','Empleado: A las seis y veinte.'],
      question:'¿De qué andén sale el tren a Valencia?', options:['Del cuatro.','Del seis.','Del ocho.'],
      success:'Isso! “Sale del seis.”', fail:'Ainda não. Leia de novo a primeira resposta do funcionário.'
    }
  };
  const ui = {
    pt: ['Experimente sem login','Seu primeiro Daily','Toque nas expressões destacadas para ver a tradução e responda no fim.','Inglês','Espanhol','Quer praticar com acompanhamento?','Agendar diagnóstico gratuito'],
    es: ['Pruébalo sin iniciar sesión','Tu primer Daily','Toca las expresiones destacadas para ver la traducción y responde al final.','Inglés','Español','¿Quieres practicar con acompañamiento?','Reservar un diagnóstico gratuito']
  };
  document.querySelectorAll('[data-yv-daily]').forEach(root => {
    let language = 'en';
    const exerciseSwitch = root.querySelector('.yv-sample-switch');
    const read = root.querySelector('[data-yv-reading]');
    const title = root.querySelector('[data-yv-title]');
    const q = root.querySelector('[data-yv-question]');
    const answers = root.querySelector('[data-yv-answers]');
    const feedback = root.querySelector('[data-yv-feedback]');
    const switches = [...root.querySelectorAll('[data-yv-language]')];
    const selectedSiteLanguage = () => {
      const selected = document.querySelector('[data-site-lang].active');
      return selected?.dataset.siteLang === 'es' || (!selected && document.documentElement.lang.startsWith('es')) ? 'es' : 'pt';
    };
    const draw = () => {
      const d = data[language], site = selectedSiteLanguage();
      exerciseSwitch.setAttribute('aria-label', site === 'es' ? 'Idioma del ejercicio' : 'Idioma do exercício');
      root.dataset.yvExerciseLang = language;
      root.querySelectorAll('[data-yv-ui]').forEach(el => {el.textContent=ui[site][Number(el.dataset.yvUi)];});
      [read,title,q,answers].forEach(el => el.lang = d.lang);
      title.textContent = d.title;
      q.textContent = d.question;
      read.replaceChildren(...d.lines.map(line => {const p=document.createElement('p'); p.append(render(line)); return p;}));
      feedback.textContent = '';
      switches.forEach(el => el.setAttribute('aria-pressed',String(el.dataset.yvLanguage===language)));
      answers.replaceChildren(...d.options.map((label,i) => {
        const b = document.createElement('button');
        b.className = 'yv-sample-option';
        b.type = 'button';
        b.textContent = label;
        b.addEventListener('click',() => {
          answers.querySelectorAll('button').forEach(el=>el.removeAttribute('data-state'));
          b.dataset.state = i === 1 ? 'correct' : 'wrong';
          const spanish = selectedSiteLanguage() === 'es';
          feedback.textContent = spanish ? (i === 1 ? '¡Correcto!' : 'Todavía no. Vuelve a leer el diálogo.') : (i === 1 ? d.success : d.fail);
        });
        return b;
      }));
    };
    switches.forEach(el=>el.addEventListener('click',()=>{language=el.dataset.yvLanguage; draw();}));
    const siteSwitches = document.querySelectorAll('[data-site-lang]');
    const watch = new MutationObserver(()=>{const site=selectedSiteLanguage(); if (site!==root.dataset.yvSiteLang){root.dataset.yvSiteLang=site; if(site==='es')language='es'; draw();}});
    siteSwitches.forEach(el=>watch.observe(el,{attributes:true,attributeFilter:['class']}));
    watch.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    root.dataset.yvSiteLang = selectedSiteLanguage();
    if(root.dataset.yvSiteLang==='es')language='es';
    draw();
  });
})();
