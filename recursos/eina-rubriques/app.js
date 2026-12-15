/* Rúbriques i fulls de control · CEP de Formentera
   Eina comuna del claustre: criteris oficials > instrument > full per imprimir i Excel de control.
   Tot passa dins el navegador. No hi ha servidor, ni API, ni registre. */
(function () {
  'use strict';
  const PRI = window.CURRICULUM || [];
  const INF = window.CURRICULUM_INF || [];
  const KEY = 'cep-eina-avaluacio-v2';
  const OLDKEY = 'cep-rubriques-v1';

  /* ---------- constants ---------- */
  const TIPUS = {
    rubrica: { nom: 'Rúbrica', quan: 'Per a produccions: textos, treballs, projectes. Quatre nivells descrits per a cada element.' },
    escala: { nom: 'Escala de valoració', quan: "Per observar mentre passa: lectura en veu alta, exposicions orals. De l'1 al 4, sense descriptors llargs." },
    llista: { nom: 'Llista de control', quan: 'Per comprovar si hi és o no: passes d\'un procediment, presentació, hàbits, autonomia.' },
    obs: { nom: "Full d'observació", quan: 'Assolit, en procés o no assolit, en verd, groc i vermell. Un full per infant o un per a tot el grup.' },
  };
  const N4 = ['En inici', 'En procés', 'Assolit', 'Assolit amb autonomia'];
  const L2 = ['Sí', 'No'], L3 = ['Ho fa', 'Ho intenta', 'Encara no'];
  const OB = ['Assolit', 'En procés', 'No assolit'];
  const OBC = ['c-v', 'c-g', 'c-r'];
  const OBX = ['E3F2E5', 'FFF3C4', 'FBE3E1'];
  const RES = ['IN', 'SU', 'BÉ', 'NT', 'EX'];
  /* colors per element, com la rúbrica de català de la v1: etiqueta fosca i nivells del més clar al més intens */
  const PALETTES = [
    { id: 'blau', nom: 'Blau', d: '12306B', t: ['F1F4FA', 'DCE6F5', 'C3D5EE', 'A8C2E6'] },
    { id: 'verd', nom: 'Verd', d: '1E5B3A', t: ['EFF6F1', 'D5EADB', 'B7DBC3', '94C8A8'] },
    { id: 'taronja', nom: 'Taronja', d: '9A4A0B', t: ['FFF4E8', 'FFE0BF', 'FFCB94', 'F7B167'] },
    { id: 'violeta', nom: 'Violeta', d: '4B2A85', t: ['F4F0FA', 'E2D8F2', 'CDBCE8', 'B49CDB'] },
    { id: 'turquesa', nom: 'Turquesa', d: '0F6B6B', t: ['EBF6F6', 'CFE8E8', 'AFD8D8', '8CC6C6'] },
    { id: 'rosa', nom: 'Rosa', d: '8F2557', t: ['FBEFF4', 'F5D5E4', 'EDB8D1', 'E29BBD'] },
    { id: 'carmesi', nom: 'Carmesí', d: 'A32A2A', t: ['FCEFEF', 'F6D3D3', 'EEB2B2', 'E48F8F'] },
    { id: 'gris', nom: 'Gris', d: '3C4650', t: ['F3F4F6', 'E1E4E8', 'CCD1D7', 'B3BAC3'] },
  ];
  const palOk = (id) => PALETTES.some((p) => p.id === id);
  const pal = (d) => PALETTES.find((p) => p.id === d.color) || PALETTES[Math.max(0, M.items.indexOf(d)) % PALETTES.length];
  const nouColor = () => (PALETTES.find((p) => !M.items.some((d) => d.color === p.id)) || PALETTES[M.items.length % PALETTES.length]).id;
  function posaColors() { M.items.forEach((d, i) => { if (!palOk(d.color)) d.color = PALETTES[i % PALETTES.length].id; }); }
  const CICLE = { 1: 'Primer cicle', 2: 'Segon cicle', 3: 'Tercer cicle' };

  /* ---------- utilitats ---------- */
  const $ = (s) => document.querySelector(s);
  const el = (t, a = {}, ...k) => {
    const e = document.createElement(t);
    for (const [x, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (x === 'class') e.className = v;
      else if (x === 'text') e.textContent = v;
      else if (x.startsWith('on')) e.addEventListener(x.slice(2), v);
      else e.setAttribute(x, v === true ? '' : v);
    }
    k.flat().forEach((c) => c != null && c !== false && e.append(c));
    return e;
  };
  const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return isFinite(n) && n >= 0 ? n : 0; };
  const fmt = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const pad = (n) => String(n).padStart(2, '0');
  const gestib = (caN) => { const [a, b] = String(caN).split('.'); return 'CE ' + pad(a) + ' · CA ' + pad(b); };
  const nrm = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const curta = (s, n) => { const w = String(s).split(/\s+/); const r = w.slice(0, n).join(' '); return w.length > n ? r.replace(/[,;:.]$/, '') + '…' : r; };
  const cur = () => (M.etapa === 'inf' ? INF : PRI);
  const etapaNom = () => (M.etapa === 'inf' ? 'Educació infantil' : 'Educació primària');
  const decret = () => (M.etapa === 'inf' ? 'Decret 40/2025' : 'Decret 41/2025');
  const numeric = () => M.etapa === 'pri' && M.tipus !== 'obs';

  /* ---------- model ---------- */
  function buit() {
    return {
      v: 2, etapa: 'pri', area: 'cat', cicle: 2, tipus: 'rubrica',
      titol: '', centre: '', grup: '', tasca: '',
      n4: N4.slice(), llista3: false,
      valors: { n4: [2.5, 5, 7.5, 10], l2: [10, 0], l3: [10, 5, 0] },
      llindars: [5, 6, 7, 9],
      items: [], alumnes: '',
    };
  }
  let M = buit();

  function neteja(x) {
    const m = buit();
    if (!x || typeof x !== 'object') return m;
    const s = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
    if (x.dims && !x.items) { /* projecte de la versió anterior (creador de rúbriques v1) */
      m.titol = s(x.titol, 200); m.centre = s(x.centre, 200); m.grup = s(x.subtitol, 200);
      if (Array.isArray(x.nivells) && x.nivells.length === 4) m.n4 = x.nivells.map((v, i) => s(v, 60) || N4[i]);
      const tot = x.dims.reduce((a, d) => a + num(d && d.pes), 0) || 1;
      m.items = x.dims.slice(0, 20).map((d) => ({ k: '', ref: s(d.ref, 80), codi: '', crit: s(d.crit, 4000), x: [], nom: s(d.nom, 160), color: palOk(d.color) ? d.color : '', pes: Math.round(num(d.pes) / tot * 1000) / 10, descs: [0, 1, 2, 3].map((i) => s(Array.isArray(d.descs) ? d.descs[i] : '', 700)) }));
      m.items.forEach((d, i) => { if (!d.color) d.color = PALETTES[i % PALETTES.length].id; });
      return m;
    }
    if (['pri', 'inf'].includes(x.etapa)) m.etapa = x.etapa;
    m.area = s(x.area, 20) || m.area; m.cicle = [1, 2, 3].includes(x.cicle) ? x.cicle : m.cicle;
    if (TIPUS[x.tipus]) m.tipus = x.tipus;
    m.titol = s(x.titol, 200); m.centre = s(x.centre, 200); m.grup = s(x.grup, 200); m.tasca = s(x.tasca, 400);
    if (Array.isArray(x.n4) && x.n4.length === 4) m.n4 = x.n4.map((v, i) => s(v, 60) || N4[i]);
    m.llista3 = !!x.llista3;
    if (x.valors) ['n4', 'l2', 'l3'].forEach((k) => { if (Array.isArray(x.valors[k]) && x.valors[k].length === m.valors[k].length) m.valors[k] = x.valors[k].map((v) => Math.min(10, num(v))); });
    if (Array.isArray(x.llindars) && x.llindars.length === 4) m.llindars = x.llindars.map((v) => Math.min(10, num(v)));
    m.items = (Array.isArray(x.items) ? x.items : []).slice(0, 20).map((d) => ({
      k: s(d.k, 40), ref: s(d.ref, 80), codi: s(d.codi, 40), crit: s(d.crit, 4000), x: Array.isArray(d.x) ? d.x.slice(0, 30).map((t) => s(t, 800)) : [],
      nom: s(d.nom, 160), color: palOk(d.color) ? d.color : '', pes: num(d.pes), descs: [0, 1, 2, 3].map((i) => s(Array.isArray(d.descs) ? d.descs[i] : '', 700)),
    }));
    m.items.forEach((d, i) => { if (!d.color) d.color = PALETTES[i % PALETTES.length].id; });
    m.alumnes = s(x.alumnes, 6000);
    return m;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) { /* navegador sense memòria local */ } }
  function load() {
    try {
      const s = localStorage.getItem(KEY); if (s) { M = neteja(JSON.parse(s)); return; }
      const o = localStorage.getItem(OLDKEY); if (o) M = neteja(JSON.parse(o));
    } catch (e) { M = buit(); }
  }

  const nivells = () => (M.tipus === 'obs' ? OB : M.tipus === 'llista' ? (M.llista3 ? L3 : L2) : M.n4);
  const valors = () => (M.tipus === 'llista' ? (M.llista3 ? M.valors.l3 : M.valors.l2) : M.valors.n4);
  const totalPes = () => M.items.reduce((a, d) => a + num(d.pes), 0);
  const resultat = (n) => { const t = M.llindars; return n < t[0] ? 'IN' : n < t[1] ? 'SU' : n < t[2] ? 'BÉ' : n < t[3] ? 'NT' : 'EX'; };
  function repartPes() {
    const n = M.items.length; if (!n) return;
    const base = Math.floor(1000 / n) / 10; let rest = Math.round((100 - base * n) * 10) / 10;
    M.items.forEach((d) => { d.pes = base; });
    if (rest) M.items[M.items.length - 1].pes = Math.round((base + rest) * 10) / 10;
  }
  function trobaCA(k) {
    const [et, a, c, n] = k.split('|');
    const src = et === 'inf' ? INF : PRI;
    const ar = src.find((x) => x.a === a && String(x.c) === c); if (!ar) return null;
    for (const ce of ar.ces) { const ca = ce.ca.find((y) => y.n === n); if (ca) return { ar, ce, ca }; }
    return null;
  }
  function itemDeCA(k) {
    const f = trobaCA(k); if (!f) return null;
    const et = k.split('|')[0];
    return { k, ref: 'CA ' + f.ca.n, codi: gestib(f.ca.n), crit: f.ca.t, x: f.ca.x || [], area: f.ar.an, cic: et === 'inf' ? 'Segon cicle d\'infantil' : CICLE[f.ar.c], nom: curta(f.ca.t, 7), pes: 0, descs: ['', '', '', ''] };
  }

  /* ---------- columna de cada pas: número gran i icona a l'esquerra ---------- */
  const ICO = {
    1: '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 6h20l8 8v28H10z"/><path d="M30 6v8h8"/><path d="M16 22l3 3 6-6"/><path d="M16 32l3 3 6-6"/><path d="M29 23h4M29 33h4"/></svg>',
    2: '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="9" width="36" height="30" rx="3"/><path d="M6 18h36M18 9v30M26 18v21M34 18v21"/><path d="M10 26h4M10 33h4"/></svg>',
    3: '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6h20v12"/><rect x="6" y="18" width="36" height="16" rx="3"/><path d="M14 28h20v14H14z"/><path d="M19 34h10M19 38h6"/><circle cx="36" cy="24" r="1.4" fill="currentColor"/></svg>',
  };
  const PASNOM = { 1: 'Criteris', 2: 'Instrument', 3: 'Imprimir i descarregar' };
  function marc(z, n) {
    const cos = el('div', { class: 'cos' }); cos.append(...Array.from(z.childNodes));
    const ic = el('div', { class: 'ico' }); ic.innerHTML = ICO[n];
    z.classList.add('pas'); z.append(el('div', { class: 'lat', 'aria-hidden': 'true' }, el('div', { class: 'pn', text: 'Pas' }), el('div', { class: 'num', text: String(n) }), ic, el('div', { class: 'pl', text: PASNOM[n] })), cos);
  }

  /* ---------- pas 1: criteris ---------- */
  let cerca = '';
  function pas1() {
    const z = $('#pas1'); z.replaceChildren();
    z.append(el('h2', { id: 't1' }, 'Trieu els criteris d\'avaluació'),
      el('p', { class: 'sub', text: 'Marqueu els criteris que voleu avaluar. Cada criteri marcat passa a ser un element de l\'instrument. El codi és el mateix que surt al GestIB.' }));
    const seg = el('div', { class: 'seg', role: 'group', 'aria-label': 'Etapa' });
    [['inf', 'Infantil (3-6 anys)'], ['pri', 'Primària']].forEach(([v, t]) => seg.append(el('button', { type: 'button', 'aria-pressed': String(M.etapa === v), text: t, onclick: () => {
      if (M.etapa === v) return;
      if (M.items.some((d) => d.k) && !confirm('Canviar d\'etapa treu els criteris marcats de l\'instrument. Voleu continuar?')) return;
      M.etapa = v; M.items = M.items.filter((d) => !d.k); M.area = cur()[0].a; M.cicle = cur()[0].c;
      if (v === 'inf' && M.tipus === 'rubrica' && !M.items.length) M.tipus = 'obs';
      save(); tot();
    } })));
    const areas = []; cur().forEach((x) => { if (!areas.some((a) => a.a === x.a)) areas.push(x); });
    if (!areas.some((a) => a.a === M.area)) M.area = areas[0].a;
    const sa = el('select', { id: 'sel-area' });
    areas.forEach((a) => sa.append(el('option', { value: a.a, text: a.an, selected: a.a === M.area })));
    sa.addEventListener('change', () => { M.area = sa.value; const cs = cur().filter((x) => x.a === M.area).map((x) => x.c); if (!cs.includes(M.cicle)) M.cicle = cs[0]; save(); pas1(); });
    const cs = cur().filter((x) => x.a === M.area).map((x) => x.c);
    if (!cs.includes(M.cicle)) M.cicle = cs[0];
    const sc = el('select', { id: 'sel-cicle', disabled: M.etapa === 'inf' });
    if (M.etapa === 'inf') sc.append(el('option', { value: 2, text: 'Segon cicle (P3, P4 i P5)' }));
    else cs.forEach((c) => sc.append(el('option', { value: c, text: CICLE[c] + (c === 1 ? ' (1r i 2n)' : c === 2 ? ' (3r i 4t)' : ' (5è i 6è)'), selected: c === M.cicle })));
    sc.addEventListener('change', () => { M.cicle = +sc.value; save(); pas1(); });
    const q = el('input', { type: 'text', id: 'cerca-ca', placeholder: 'Per exemple: lectura, escriptura, oral, problemes', autocomplete: 'off' });
    q.value = cerca;
    q.addEventListener('input', () => { cerca = q.value; llista(); });
    z.append(el('label', { text: 'Etapa' }), seg,
      el('div', { class: 'row' }, el('div', {}, el('label', { for: 'sel-area', text: 'Àrea' }), sa), el('div', {}, el('label', { for: 'sel-cicle', text: 'Cicle' }), sc), el('div', {}, el('label', { for: 'cerca-ca', text: 'Cerca una paraula (opcional)' }), q)),
      el('div', { id: 'llista-ca' }), el('div', { class: 'triats', id: 'triats', 'aria-live': 'polite' }));
    llista(); triats(); marc(z, 1);
  }
  function llista() {
    const z = $('#llista-ca'); z.replaceChildren();
    const ar = cur().find((x) => x.a === M.area && x.c === M.cicle); if (!ar) return;
    const qq = nrm(cerca.trim());
    let vist = 0;
    ar.ces.forEach((ce) => {
      const cas = ce.ca.filter((ca) => !qq || nrm(ca.t + ' ' + (ca.x || []).join(' ')).includes(qq));
      if (!cas.length) return;
      const d = el('details', { class: 'ce', open: !!qq || ar.ces.length <= 3 || M.items.some((it) => it.k && it.k.split('|')[3].split('.')[0] === String(ce.n) && it.k.startsWith(M.etapa + '|' + M.area + '|' + M.cicle + '|')) });
      d.append(el('summary', {}, el('b', { text: 'Competència específica ' + ce.n + '. ' }), curta(ce.t, 22)));
      cas.forEach((ca) => {
        const k = [M.etapa, M.area, M.cicle, ca.n].join('|');
        const id = 'ca-' + k.replace(/[|.]/g, '-');
        const cb = el('input', { type: 'checkbox', id, checked: M.items.some((it) => it.k === k) });
        cb.addEventListener('change', () => {
          if (cb.checked) { if (M.items.length >= 20) { cb.checked = false; alert('Màxim 20 elements per instrument.'); return; } M.items.push(Object.assign(itemDeCA(k), { color: nouColor() })); repartPes(); }
          else { M.items = M.items.filter((it) => it.k !== k); repartPes(); }
          save(); triats(); pas2(); preview();
        });
        d.append(el('div', { class: 'ca' }, cb, el('label', { for: id }, el('span', { class: 'codi', text: gestib(ca.n) }), el('span', { class: 'codi alt', text: 'CA ' + ca.n }), ca.t)));
        if (ca.x && ca.x.length) d.append(el('details', { class: 'acl' }, el('summary', { text: 'Aclariments orientatius (' + ca.x.length + ')' }), el('ul', {}, ca.x.map((t) => el('li', { text: t })))));
        vist++;
      });
      z.append(d);
    });
    if (!vist) z.append(el('p', { class: 'note', text: 'Cap criteri d\'aquesta àrea i cicle conté «' + cerca + '». Proveu una altra paraula o canvieu d\'àrea.' }));
    if (M.etapa === 'inf') z.append(el('p', { class: 'note', text: 'Infantil: hi ha els criteris del segon cicle (3-6 anys) del Decret 40/2025. Els aclariments orientatius d\'infantil encara no s\'hi han carregat: consulteu-los al Decret.' }));
  }
  function triats() {
    const z = $('#triats'); if (!z) return;
    const n = new Set(M.items.filter((d) => d.k).map((d) => d.k)).size;
    z.replaceChildren(el('b', { text: n ? n + (n === 1 ? ' criteri triat. ' : ' criteris triats. ') : 'Encara no heu triat cap criteri. ' }),
      n ? 'Ara, al pas 2, escriviu l\'instrument.' : 'També podeu començar amb un exemple, al pas 2.');
  }

  /* ---------- pas 2: instrument ---------- */
  function field(lbl, val, fn, o = {}) {
    const id = 'f' + Math.random().toString(36).slice(2, 8);
    const i = o.area ? el('textarea', { id, rows: o.rows || 2, placeholder: o.ph || '' }) : el('input', { id, type: o.type || 'text', placeholder: o.ph || '' });
    if (o.step) i.step = o.step; if (o.min != null) i.min = o.min; if (o.max != null) i.max = o.max;
    i.value = val == null ? '' : val;
    i.addEventListener('input', () => { fn(i.value); save(); preview(); if (o.after) o.after(); });
    return el('div', { class: o.cls || '' }, el('label', { for: id, text: lbl }), i);
  }
  function pas2() {
    const z = $('#pas2'); z.replaceChildren();
    z.append(el('h2', { id: 't2' }, 'Feu l\'instrument'),
      el('p', { class: 'sub', text: 'Trieu quin instrument us convé. Cada un serveix per a una cosa: no cal fer rúbriques de tot.' }));
    const tp = el('div', { class: 'tipus', role: 'radiogroup', 'aria-label': 'Tipus d\'instrument' });
    Object.entries(TIPUS).forEach(([k, t]) => {
      const id = 'tp-' + k;
      const r = el('input', { type: 'radio', name: 'tipus', id, value: k, checked: M.tipus === k });
      r.addEventListener('change', () => { M.tipus = k; save(); pas2(); preview(); pas3(); });
      tp.append(el('div', {}, r, el('label', { for: id }, el('b', { text: t.nom }), el('span', { text: t.quan }))));
    });
    z.append(tp, galeria());
    if (M.tipus === 'rubrica') z.append(el('p', { class: 'note', text: 'Per als dictats, Miguel Ángel Tirado desaconsella la rúbrica: els errors es marquen damunt el text i l\'alumne treballa amb ells. Per a la lectura en veu alta i les exposicions orals proposa una escala de valoració (acta de la reunió amb el CEP, 11/12/2026).' }));
    if (M.etapa === 'inf' && M.tipus !== 'obs') z.append(el('p', { class: 'warn', text: 'A infantil els resultats s\'expressen en termes qualitatius (Ordre 29/2025, art. 8.3 i 9.3). L\'eina no hi calcula notes.' }));

    z.append(el('div', { class: 'row' },
      field('Títol', M.titol, (v) => { M.titol = v; }, { ph: TIPUS[M.tipus].nom + ' de …' }),
      field('Centre', M.centre, (v) => { M.centre = v; }, { ph: 'CEIP …' }),
      field('Curs i grup', M.grup, (v) => { M.grup = v; }, { ph: M.etapa === 'inf' ? 'P4 A' : '4t A' })),
    field('Tasca o situació que s\'avalua (opcional)', M.tasca, (v) => { M.tasca = v; }, { ph: 'Per exemple: lectura en veu alta d\'un text de la biblioteca d\'aula' }));

    if (M.tipus === 'rubrica' || M.tipus === 'escala') {
      z.append(el('label', { text: 'Noms dels quatre nivells (del més baix al més alt)' }));
      const r = el('div', { class: 'row' });
      M.n4.forEach((n, i) => { const x = el('input', { type: 'text', 'aria-label': 'Nivell ' + (i + 1) }); x.value = n; x.addEventListener('input', () => { M.n4[i] = x.value; save(); preview(); }); r.append(x); });
      z.append(r, el('p', { class: 'note', text: 'Proposta: feu servir els mateixos noms a tot el centre. Així l\'alumnat i les famílies entenen el mateix a cada àrea.' }));
    }
    if (M.tipus === 'llista') {
      const id = 'l3';
      const c = el('input', { type: 'checkbox', id, checked: M.llista3 });
      c.addEventListener('change', () => { M.llista3 = c.checked; save(); preview(); pas3(); });
      z.append(el('div', { class: 'ca', style: 'border-left-color:var(--blau)' }, c, el('label', { for: id, text: 'Tres opcions (Ho fa · Ho intenta · Encara no) en lloc de Sí · No. Recull el «ho intenta», que es perd amb el sí o no.' })));
    }

    const items = el('div', { id: 'items' });
    if (!M.items.length) items.append(el('p', { class: 'buit', text: 'Encara no hi ha cap element. Marqueu criteris al pas 1, afegiu-ne un de lliure o carregau un exemple.' }));
    M.items.forEach((d, k) => items.append(itemBox(d, k)));
    z.append(items);
    const tp2 = numeric() ? totalPes() : 100;
    if (numeric() && M.items.length && Math.abs(tp2 - 100) > 0.05) z.append(el('p', { class: 'warn', text: 'Els pesos sumen ' + fmt(tp2) + ' %. Han de sumar 100 %.' }));
    z.append(el('div', { class: 'actions' },
      el('button', { type: 'button', text: '+ Afegeix un element sense criteri', onclick: () => { if (M.items.length >= 20) return; M.items.push({ k: '', ref: '', codi: '', crit: '', x: [], nom: '', color: nouColor(), pes: 0, descs: ['', '', '', ''] }); repartPes(); save(); pas2(); preview(); } }),
      numeric() ? el('button', { type: 'button', text: 'Reparteix els pesos a parts iguals', onclick: () => { repartPes(); save(); pas2(); preview(); } }) : null,
      el('button', { type: 'button', text: 'Mira els exemples', onclick: () => { const g = $('#galeria'); if (g) { g.open = true; g.scrollIntoView({ behavior: 'smooth', block: 'start' }); } } }),
      el('button', { type: 'button', text: 'Comença de nou', onclick: () => { if (!confirm('S\'esborrarà l\'instrument d\'aquest navegador. Si el voleu guardar, primer descarregau-lo (pas 3). Continuar?')) return; const e = M.etapa; M = buit(); M.etapa = e; if (e === 'inf') { M.area = INF[0].a; M.tipus = 'obs'; } save(); tot(); } })));

    // prompt per a la IA
    const out = el('textarea', { class: 'prompt', rows: 12, readonly: true, 'aria-label': 'Prompt per a la IA', style: 'display:none' });
    const msg = el('div', { class: 'msg', role: 'status' });
    const cp = el('button', { type: 'button', class: 'pri', text: 'Copia el prompt', style: 'display:none', onclick: () => copia(out.value, msg) });
    z.append(el('details', { class: 'adv' }, el('summary', { text: 'Voleu que una IA us proposi el text? Prepareu-li el prompt' }),
      el('p', { class: 'note', text: 'L\'eina no fa servir cap IA. Prepara instruccions amb el text oficial dels criteris perquè la vostra IA (Gemini, Copilot, ChatGPT…) proposi descriptors sense inventar-se res. No hi poseu mai noms d\'alumnes.' }),
      el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Prepara el prompt', onclick: () => {
        if (!M.items.length) { msg.textContent = 'Primer marqueu algun criteri al pas 1.'; return; }
        out.value = prompt(); out.style.display = ''; cp.style.display = ''; msg.textContent = 'Prompt preparat. Copieu-lo i enganxeu-lo a la vostra IA. Després copiau aquí el que us agradi.';
      } }), cp), out, msg));

    if (numeric()) z.append(equivalencies());
    marc(z, 2);
  }
  function itemBox(d, k) {
    const P = pal(d);
    const box = el('div', { class: 'item', style: 'border-left-color:#' + P.d });
    const mv = (dir) => { const j = k + dir; [M.items[k], M.items[j]] = [M.items[j], M.items[k]]; save(); pas2(); preview(); };
    box.append(el('div', { class: 'top' },
      el('strong', {}, 'Element ' + (k + 1) + ' ', d.codi ? el('span', { class: 'codi', text: d.codi }) : null, d.ref ? el('span', { class: 'codi alt', text: d.ref }) : null),
      el('span', {},
        el('button', { type: 'button', class: 'sm', text: '↑', 'aria-label': 'Puja l\'element ' + (k + 1), disabled: k === 0, onclick: () => mv(-1) }), ' ',
        el('button', { type: 'button', class: 'sm', text: '↓', 'aria-label': 'Baixa l\'element ' + (k + 1), disabled: k === M.items.length - 1, onclick: () => mv(1) }), ' ',
        el('button', { type: 'button', class: 'sm', text: 'Treu', onclick: () => { M.items.splice(k, 1); repartPes(); save(); tot(); } }))));
    if (d.crit) box.append(el('details', {}, el('summary', { text: 'Text oficial del criteri (' + decret() + ')' }), el('p', { text: d.crit }), d.x && d.x.length ? el('p', { text: 'Aclariments orientatius:\n· ' + d.x.join('\n· ') }) : null));
    const lbl = M.tipus === 'llista' ? 'Què es comprova (frase que es pugui respondre amb sí o no)' : M.tipus === 'obs' ? 'Aprenentatge que s\'observa' : 'Nom curt de l\'element';
    const r = el('div', { class: 'row' }, field(lbl, d.nom, (v) => { d.nom = v; }, { cls: '', ph: M.tipus === 'llista' ? 'Posa punt al final de cada frase.' : 'Per exemple: Entonació i pauses' }));
    if (!d.k) r.append(field('Referent (opcional)', d.ref, (v) => { d.ref = v; d.codi = /^CA\s*\d+\.\d+$/i.test(v.trim()) ? gestib(v.trim().replace(/^CA\s*/i, '')) : ''; }, { ph: 'CA 2.1' }));
    if (numeric()) r.append(el('div', { style: 'max-width:150px;min-width:120px' }, field('Pes (%)', d.pes, (v) => { d.pes = num(v); }, { type: 'number', step: '0.5', min: 0, max: 100, after: avisPes })));
    box.append(r);
    const sw = el('div', { class: 'sw', role: 'group', 'aria-label': 'Color de l\'element ' + (k + 1) }, el('span', { text: 'Color' }));
    PALETTES.forEach((p) => sw.append(el('button', { type: 'button', class: 'c', style: 'background:#' + p.d, title: p.nom, 'aria-label': p.nom, 'aria-pressed': String(P.id === p.id), onclick: () => { d.color = p.id; save(); pas2(); preview(); } })));
    box.append(sw);
    if (M.tipus === 'rubrica') {
      const g = el('div', { class: 'descs' });
      d.descs.forEach((t, i) => { const f = field((i + 1) + ' · ' + (M.n4[i] || ''), t, (v) => { d.descs[i] = v; }, { area: true, rows: 3 }); const ta = f.querySelector('textarea'); if (ta) ta.style.background = '#' + P.t[i]; g.append(f); });
      box.append(g);
    } else if (M.tipus === 'escala') {
      box.append(field('Què s\'ha de mirar (opcional, una línia)', d.descs[0], (v) => { d.descs[0] = v; }, { ph: 'Per exemple: respecta els punts i les comes i canvia el to a les preguntes' }));
    }
    return box;
  }
  function avisPes() {
    const z = $('#pas2'); let w = z.querySelector('.warn.pes');
    const t = totalPes();
    if (Math.abs(t - 100) > 0.05) { if (!w) { w = el('p', { class: 'warn pes' }); $('#items').after(w); } w.textContent = 'Els pesos sumen ' + fmt(t) + ' %. Han de sumar 100 %.'; }
    else if (w) w.remove();
  }
  function equivalencies() {
    const box = el('details', { class: 'adv' }, el('summary', { text: 'Equivalències per al GestIB (0 a 10) i resultat IN, SU, BÉ, NT, EX' }));
    box.append(el('p', { class: 'note', text: 'El GestIB demana un valor de 0 a 10 per a cada criteri quan el claustre ha triat ponderar els criteris. Aquí decidiu quin valor correspon a cada nivell. L\'Ordre 28/2025 deixa la decisió al claustre (art. 10.1) i fixa que el resultat de l\'àrea s\'expressa com a IN, SU, BÉ, NT o EX (art. 10.4), però no fixa cap equivalència numèrica: els valors d\'aquí són una proposta. Acordau-los a tot el centre.' }));
    const g = el('div', { class: 'eq' });
    const vs = valors(), ns = nivells();
    ns.forEach((n, i) => g.append(field(n, vs[i], (v) => { vs[i] = Math.min(10, num(v)); }, { type: 'number', step: '0.5', min: 0, max: 10 })));
    box.append(el('label', { text: 'Valor de cada nivell al GestIB' }), g);
    const h = el('div', { class: 'eq' });
    ['SU a partir de', 'BÉ a partir de', 'NT a partir de', 'EX a partir de'].forEach((t, i) => h.append(field(t, M.llindars[i], (v) => { M.llindars[i] = Math.min(10, num(v)); }, { type: 'number', step: '0.1', min: 0, max: 10 })));
    box.append(el('label', { text: 'Punts de tall del resultat (per davall del primer: IN)' }), h);
    return box;
  }
  function prompt() {
    const T = TIPUS[M.tipus].nom.toLowerCase();
    const L = [];
    L.push('Ets un assessor pedagògic d\'' + etapaNom().toLowerCase() + ' a les Illes Balears. Ajuda\'m a redactar una ' + T + '.');
    if (M.tipus === 'rubrica') L.push('La rúbrica té quatre nivells, del més baix al més alt: ' + M.n4.join(', ') + '. Redacta un descriptor per a cada element i nivell.');
    if (M.tipus === 'escala') L.push('És una escala de valoració de l\'1 al 4 (' + M.n4.join(', ') + '). Per a cada element, escriu en una línia què ha d\'observar el docent.');
    if (M.tipus === 'llista') L.push('És una llista de control. Converteix cada element en una frase observable que es pugui respondre amb ' + (M.llista3 ? '«ho fa», «ho intenta» o «encara no»' : '«sí» o «no»') + '.');
    if (M.tipus === 'obs') L.push('És un full d\'observació (assolit, en procés, no assolit). Escriu, per a cada criteri, entre dos i quatre aprenentatges observables propis de l\'edat, en frases curtes.');
    L.push('');
    L.push('CONTEXT');
    L.push('Etapa: ' + etapaNom() + '. Curs: ' + (M.grup || '[el docent l\'indicarà]') + '.');
    L.push('Tasca o situació que s\'avalua: ' + (M.tasca.trim() || '[el docent la descriurà aquí]'));
    L.push('');
    L.push('ELEMENTS I CRITERIS D\'AVALUACIÓ (text oficial del ' + decret() + '; no els canviïs ni n\'afegeixis d\'altres)');
    M.items.forEach((d, i) => {
      L.push((i + 1) + '. ' + (d.nom || 'Element sense nom') + (d.ref ? ' · ' + d.ref + (d.codi ? ' (' + d.codi + ' al GestIB)' : '') : ''));
      if (d.crit) L.push('   Criteri: ' + d.crit);
      if (d.x && d.x.length) { L.push('   Aclariments orientatius oficials:'); d.x.forEach((t) => L.push('   - ' + t)); }
    });
    L.push('');
    L.push('NORMES');
    L.push('1. Parteix només dels criteris i aclariments d\'aquest text. Si et falta una dada, pregunta-la; no te la inventis.');
    L.push('2. Escriu conductes observables, en positiu, amb frases de 25 paraules com a màxim.');
    if (M.tipus === 'rubrica') L.push('3. Els quatre nivells han de ser graduals: cada nivell s\'ha de diferenciar del següent en un sol aspecte clar. No facis servir només adverbis (poc, bastant, molt).');
    L.push('4. No citis lleis ni articles de memòria. No incloguis noms ni dades personals de cap alumne.');
    L.push('5. No decideixis pesos, punts ni notes: això ho decideix el docent o el claustre.');
    L.push('6. Escriu en català estàndard, variant balear, amb un llenguatge que entenguin l\'alumnat i les famílies.');
    L.push('');
    L.push('FORMAT');
    L.push(M.tipus === 'rubrica' ? 'Una taula amb una fila per element i quatre columnes, una per nivell.' : 'Una llista numerada amb el mateix ordre dels elements.');
    L.push('Al final, tres coses que el docent ha de revisar abans d\'usar-la amb l\'alumnat.');
    return L.join('\n');
  }

  /* ---------- exemples ---------- */
  let galObert = null;
  const EXS = [
    { tp: 'rubrica', t: 'Rúbrica d\'escriptura', s: 'Primer cicle, català, CA 5.1 i 9.2. Cinc elements amb quatre nivells descrits, cada un d\'un color.', f: () => exEscriptura() },
    { tp: 'escala', t: 'Escala de lectura en veu alta', s: 'Segon cicle, català, CA 7.1. Quatre elements de l\'1 al 4, per marcar mentre l\'alumne llegeix.', f: () => exLectura() },
    { tp: 'llista', t: 'Llista de control: revisa el text', s: 'Segon cicle, català, CA 5.1 i 9.2. Sis comprovacions: ho fa, ho intenta o encara no.', f: () => exLlista() },
    { tp: 'obs', t: 'Full d\'observació d\'infantil', s: 'P5, Comunicació i representació de la realitat, CA 3.1 i 4.2. Assolit, en procés o no assolit.', f: () => exInfantil() },
  ];
  function galeria() {
    const d = el('details', { class: 'galeria', id: 'galeria', open: galObert == null ? !M.items.length : galObert }, el('summary', {}, el('b', { text: 'Un exemple de cada instrument' }), el('span', { text: 'Obriu-ne un i canviau el que vulgueu' })));
    const g = el('div', { class: 'exs' });
    EXS.forEach((x, n) => {
      const cols = el('div', { class: 'mini mini-' + x.tp, 'aria-hidden': 'true' });
      const files = x.tp === 'obs' ? 4 : x.tp === 'llista' ? 4 : x.tp === 'escala' ? 4 : 5;
      for (let r = 0; r < files; r++) {
        const P = PALETTES[r % PALETTES.length]; const row = el('div', { class: 'mr' }, el('i', { style: 'background:#' + P.d }));
        if (x.tp === 'rubrica') P.t.forEach((c) => row.append(el('i', { style: 'background:#' + c })));
        else if (x.tp === 'escala') [0, 1, 2, 3].forEach((c) => row.append(el('i', { class: 'o', style: 'background:#' + P.t[c] + ';color:#' + P.d })));
        else if (x.tp === 'llista') [0, 1, 2].forEach(() => row.append(el('i', { class: 'q', style: 'background:#' + P.t[1] + ';color:#' + P.d })));
        else ['var(--vbg)', 'var(--gbg)', 'var(--rbg)'].forEach((c) => row.append(el('i', { class: 'q', style: 'background:' + c })));
        cols.append(row);
      }
      g.append(el('div', { class: 'ex' }, el('span', { class: 'tag', text: TIPUS[x.tp].nom }), cols, el('b', { text: x.t }), el('span', { class: 'ds', text: x.s }),
        el('button', { type: 'button', class: n === 0 ? 'pri' : '', text: 'Obre aquest exemple', onclick: () => { if (M.items.length && !confirm('Se substituirà l\'instrument actual. Continuar?')) return; M = neteja(x.f()); save(); tot(); $('#items').scrollIntoView({ behavior: 'smooth', block: 'start' }); } })));
    });
    d.append(g, el('p', { class: 'note', text: 'Són exemples per començar, no instruments acordats. L\'equip de cicle els ha de revisar i, si pot, validar (vegeu el full «Doble correcció» de l\'Excel).' }));
    d.addEventListener('toggle', () => { galObert = d.open; });
    return d;
  }
  const conCA = (k, o) => Object.assign(itemDeCA(k), o);
  function exLectura() {
    const k = 'pri|cat|2|7.1';
    return { v: 2, etapa: 'pri', area: 'cat', cicle: 2, tipus: 'escala', titol: 'Lectura en veu alta', centre: '', grup: '3r', tasca: 'Lectura en veu alta d\'un text adequat al curs', items: [
      conCA(k, { nom: 'Precisió', pes: 25, descs: ['Llegeix les paraules tal com són, sense canviar-ne, saltar-ne ni afegir-ne.', '', '', ''] }),
      conCA(k, { nom: 'Fluïdesa i ritme', pes: 25, descs: ['Llegeix agrupant paraules amb sentit, sense aturades ni repeticions.', '', '', ''] }),
      conCA(k, { nom: 'Pronunciació i dicció', pes: 25, descs: ['Pronuncia amb claredat i amb un volum que se sent a tota la classe.', '', '', ''] }),
      conCA(k, { nom: 'Entonació i pauses', pes: 25, descs: ['Respecta els punts i les comes i canvia el to a les preguntes i exclamacions.', '', '', ''] }),
    ] };
  }
  function exEscriptura() {
    const a = 'pri|cat|1|5.1', b = 'pri|cat|1|9.2';
    return { v: 2, etapa: 'pri', area: 'cat', cicle: 1, tipus: 'rubrica', titol: 'Escriptura en català', centre: 'CEIP Sant Ferran de ses Roques', grup: '2n', tasca: 'Text breu a partir d\'una pauta', items: [
      conCA(a, { nom: 'Grafies i fonemes', pes: 20, descs: ['Confon moltes grafies i fonemes i necessita ajuda constant.', 'Relaciona grafies i fonemes en paraules conegudes, amb errors en les noves.', 'Relaciona correctament grafies i fonemes en la majoria de paraules.', 'Ho fa correctament també en paraules noves, sense ajuda.'] }),
      conCA(a, { nom: 'Puntuació i majúscules', pes: 20, descs: ['No usa punt ni majúscules, o només amb model davant.', 'Posa punt o majúscula a vegades, amb recordatori.', 'Usa majúscula a l\'inici, després de punt i en noms propis, i el punt, gairebé sempre.', 'Ho fa amb regularitat i comença a usar la coma, l\'admiració i la interrogació.'] }),
      conCA(a, { nom: 'Presentació', pes: 20, descs: ['El text és difícil de llegir o desordenat.', 'Es llegeix amb esforç: espais, línies o marges irregulars.', 'Presentació clara, neta i ordenada.', 'Presentació clara, neta i ordenada, i la cuida per iniciativa pròpia.'] }),
      conCA(a, { nom: 'Producció a partir de pautes', pes: 30, descs: ['No arriba a produir un text, o només còpia.', 'Produeix frases soltes seguint la pauta amb ajuda.', 'Produeix un text coherent que segueix la pauta i comunica el que es demana.', 'El text és coherent, comunica amb claredat i va més enllà de la pauta.'] }),
      conCA(b, { nom: 'Revisió acompanyada', pes: 10, descs: ['No revisa.', 'Revisa només si el mestre li ho indica pas a pas.', 'Revisa amb una pauta i corregeix algun error.', 'Revisa i corregeix amb la pauta i en proposa de pròpia.'] }),
    ] };
  }
  function exLlista() {
    const a = 'pri|cat|2|5.1', b = 'pri|cat|2|9.2';
    return { v: 2, etapa: 'pri', area: 'cat', cicle: 2, tipus: 'llista', llista3: true, titol: 'Revisa el teu text', centre: '', grup: '4t', tasca: 'Revisió d\'un text propi abans de passar-lo en net', items: [
      conCA(a, { nom: 'El text té un títol que diu de què va.', pes: 15 }),
      conCA(a, { nom: 'Comença cada frase amb majúscula.', pes: 15 }),
      conCA(a, { nom: 'Posa punt al final de cada frase.', pes: 15 }),
      conCA(a, { nom: 'Separa en paràgrafs l\'inici, el desenvolupament i el final.', pes: 20 }),
      conCA(b, { nom: 'Rellegeix el text sencer abans de donar-lo.', pes: 15 }),
      conCA(b, { nom: 'Corregeix les paraules de les quals dubta amb el diccionari o el mur de paraules.', pes: 20 }),
    ] };
  }
  function exInfantil() {
    const a = 'inf|cr|2|3.1', b = 'inf|cr|2|4.2';
    return { v: 2, etapa: 'inf', area: 'cr', cicle: 2, tipus: 'obs', titol: 'Llenguatge oral i escrit', centre: '', grup: 'P5', tasca: 'Observació a l\'assemblea i als racons', items: [
      conCA(a, { nom: 'Explica una vivència amb frases completes.' }),
      conCA(a, { nom: 'Fa servir paraules noves treballades a l\'aula.' }),
      conCA(b, { nom: 'Escriu el seu nom sense model.' }),
      conCA(b, { nom: 'Escriu paraules conegudes fent correspondre so i lletra.' }),
    ] };
  }

  /* ---------- vista prèvia i impressió ---------- */
  function capcalera(s) {
    s.append(el('div', { class: 'fe', text: [M.centre, etapaNom(), M.grup].filter(Boolean).join(' · ') }), el('h3', { text: M.titol || TIPUS[M.tipus].nom }));
    if (M.tasca) s.append(el('div', { class: 'peu2', text: 'Tasca: ' + M.tasca }));
  }
  function refTxt(d) { return [d.codi, d.ref].filter(Boolean).join(' · '); }
  function fullIndividual() {
    const s = el('div', { class: 'full' }); capcalera(s);
    s.append(el('div', { class: 'dades' }, el('span', { text: M.etapa === 'inf' ? 'Infant:' : 'Alumne/a:' }), el('span', { text: 'Data:' }), numeric() ? el('span', { text: 'Docent:' }) : el('span', { text: 'Trimestre:' })));
    const ns = nivells();
    const t = el('table', { class: 't' }); const hr = el('tr', {}, el('th', { text: 'Element' }));
    if (M.tipus === 'rubrica') ns.forEach((n, i) => hr.append(el('th', { text: (i + 1) + ' · ' + n })));
    else ns.forEach((n, i) => hr.append(el('th', { class: M.tipus === 'obs' ? OBC[i] : '', style: 'width:' + (M.tipus === 'escala' ? 11 : 13) + '%;text-align:center', text: M.tipus === 'escala' ? (i + 1) + ' · ' + n : n })));
    if (M.tipus !== 'rubrica') hr.append(el('th', { text: 'Observacions' }));
    t.append(el('thead', {}, hr));
    const tb = el('tbody');
    if (!M.items.length) tb.append(el('tr', {}, el('td', { colspan: ns.length + 2, class: 'buit', text: 'Encara no hi ha elements.' })));
    M.items.forEach((d) => {
      const P = pal(d);
      const tr = el('tr', {}, el('td', { class: 'el pint', style: 'background:#' + P.d + ';color:#fff' }, el('b', { text: d.nom || '(sense nom)' }), el('small', { text: [refTxt(d), numeric() ? 'Pes ' + fmt(num(d.pes)) + ' %' : ''].filter(Boolean).join(' · ') }), M.tipus === 'escala' && d.descs[0] ? el('div', { text: d.descs[0] }) : null));
      if (M.tipus === 'rubrica') d.descs.forEach((x, i) => tr.append(el('td', { style: 'background:#' + P.t[i] }, el('div', { class: x ? '' : 'buit', text: x || '…' }), el('div', { style: 'text-align:right;font-size:16px;font-weight:700;color:#' + P.d, text: '○' }))));
      else { ns.forEach((n, i) => tr.append(el('td', { class: 'mk ' + (M.tipus === 'obs' ? OBC[i] : ''), style: M.tipus === 'obs' ? null : 'background:#' + P.t[M.tipus === 'escala' ? i : 1] + ';color:#' + P.d, text: M.tipus === 'escala' ? '○' : '□' }))); tr.append(el('td', { style: M.tipus === 'obs' ? null : 'background:#' + P.t[0] })); }
      tb.append(tr);
    });
    t.append(tb); s.append(t);
    const peu = [];
    if (numeric()) peu.push('Resultat:  ○ IN   ○ SU   ○ BÉ   ○ NT   ○ EX');
    peu.push('Criteris: ' + decret() + (M.etapa === 'inf' ? ' (BOIB núm. 102, de 2/08/2025)' : ' (BOIB núm. 103, de 4/08/2025)') + '. Codis com al GestIB. Eina comuna del CEP de Formentera.');
    s.append(el('div', { class: 'peu2', text: peu.join('      ') }));
    return s;
  }
  const llistaAlumnes = () => M.alumnes.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 60);
  const sigla = (n) => (M.tipus === 'obs' ? ['A', 'EP', 'NA'][OB.indexOf(n)] : M.tipus === 'llista' ? (M.llista3 ? ['F', 'I', 'N'][L3.indexOf(n)] : ['S', 'N'][L2.indexOf(n)]) : n);
  function fullGrup() {
    const s = el('div', { class: 'full' }); capcalera(s);
    const ns = nivells();
    const llegenda = M.tipus === 'rubrica' || M.tipus === 'escala' ? ns.map((n, i) => (i + 1) + ' = ' + n).join(' · ') : ns.map((n) => sigla(n) + ' = ' + n).join(' · ');
    s.append(el('div', { class: 'dades' }, el('span', { text: 'Data:' }), el('span', { text: 'Docent:' }), el('b', { style: 'border:0', text: 'Escriviu: ' + llegenda })));
    const t = el('table', { class: 't grup' }); const hr = el('tr', {}, el('th', { text: M.etapa === 'inf' ? 'Infant' : 'Alumne/a' }));
    M.items.forEach((d, i) => hr.append(el('th', { style: 'background:#' + pal(d).d, text: (i + 1) + '. ' + curta(d.nom || 'Element', 6) + (d.codi ? ' (' + d.codi + ')' : '') })));
    if (numeric()) hr.append(el('th', { text: 'Resultat' }));
    hr.append(el('th', { text: 'Observacions' }));
    t.append(el('thead', {}, hr));
    const tb = el('tbody'); const al = llistaAlumnes(); const n = al.length || 25;
    for (let i = 0; i < n; i++) { const tr = el('tr', {}, el('td', { class: 'nom', text: al[i] || '' })); M.items.forEach(() => tr.append(el('td', {}))); if (numeric()) tr.append(el('td', {})); tr.append(el('td', {})); tb.append(tr); }
    t.append(tb); s.append(t);
    s.append(el('div', { class: 'peu2', text: 'Criteris: ' + decret() + '. Codis com al GestIB. Eina comuna del CEP de Formentera.' }));
    return s;
  }
  function preview() { const pv = $('#pv'); if (!pv) return; pv.replaceChildren(fullIndividual()); }
  function imprimeix(quin) {
    const p = $('#print'); p.replaceChildren(quin === 'grup' ? fullGrup() : fullIndividual());
    window.print();
  }

  /* ---------- pas 3: sortides ---------- */
  function pas3() {
    const z = $('#pas3'); z.replaceChildren();
    z.append(el('h2', { id: 't3' }, 'Imprimiu-lo o descarregau-lo'),
      el('p', { class: 'sub', text: 'Trieu el que us va bé. Tot surt amb els mateixos noms i codis, faceu servir el programa que faceu servir.' }));
    const ta = el('textarea', { id: 'alumnes', rows: 4, placeholder: 'Un nom per línia. Podeu copiar la columna de noms del GestIB o de l\'Additio.' });
    ta.value = M.alumnes; ta.addEventListener('input', () => { M.alumnes = ta.value; save(); });
    z.append(el('label', { for: 'alumnes', text: M.etapa === 'inf' ? 'Llista d\'infants (opcional)' : 'Llista d\'alumnes (opcional)' }), ta,
      el('p', { class: 'note', text: 'Els noms només es fan servir per omplir el full del grup i l\'Excel en aquest ordinador. No surten d\'aquí. No els enganxeu mai a una IA.' }));
    const msg = el('div', { class: 'msg', role: 'status', id: 'msg3' });
    const g = el('div', { class: 'sortides' });
    const o = (t, s, b) => g.append(el('div', { class: 'sortida' }, el('b', { text: t }), el('span', { text: s }), b));
    const btn = (t, f, pri) => el('button', { type: 'button', class: pri ? 'pri' : '', text: t, onclick: () => { if (!M.items.length) { msg.textContent = 'Primer afegiu algun element a l\'instrument (pas 1 o 2).'; return; } f(); } });
    o('Full per a cada alumne', 'Per imprimir o desar en PDF. Un full amb l\'instrument i espai per marcar.', btn('Imprimeix o desa en PDF', () => imprimeix('ind'), true));
    o('Full de control del grup', 'Una graella amb tot el grup: una fila per alumne i una columna per element. Per marcar a mà a classe.', btn('Imprimeix el full del grup', () => imprimeix('grup')));
    o('Excel de control', numeric() ? 'Registre del grup amb desplegables, nota de 0 a 10 i resultat IN-EX calculats, un full amb els valors per criteri per passar al GestIB i un full de doble correcció.' : 'Registre del grup amb desplegables i colors, recompte per element i un full de doble correcció. Sense notes.', btn('Descarrega l\'Excel', excel, true));
    o('Per a l\'Additio o un altre quadern', 'Text de la rúbrica ordenat (criteris, pesos i nivells) per copiar-lo o pujar-lo al quadern digital que useu.', el('div', { class: 'actions', style: 'margin:0' }, btn('Copia el text', () => copia(textQuadern(), msg)), btn('CSV', () => baixa(nomFitxer() + '.csv', csv(), 'text/csv;charset=utf-8'))));
    o('Compartir amb el cicle', 'Deseu l\'instrument en un fitxer i compartiu-lo (Drive del centre, correu). Qui l\'obri aquí el tendrà igual.', el('div', { class: 'actions', style: 'margin:0' }, btn('Desa l\'instrument', () => baixa(nomFitxer() + '.json', JSON.stringify(Object.assign({}, M, { alumnes: '' }), null, 1), 'application/json')), obre()));
    z.append(g, msg);
    z.append(el('p', { class: 'note', text: 'GestIB: no importa instruments des d\'un fitxer. Al full «Per al GestIB» de l\'Excel hi ha el valor de cada criteri, amb el mateix codi (CE 00 · CA 00), per copiar-lo. Additio: el text es pot enganxar a l\'opció de crear rúbriques amb IA; no hem comprovat cap altre format d\'importació.' }));
    marc(z, 3);
  }
  function obre() {
    const f = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none' });
    f.addEventListener('change', async () => {
      const x = f.files[0]; if (!x) return;
      try { M = neteja(JSON.parse(await x.text())); save(); tot(); $('#msg3').textContent = 'Instrument obert: ' + (M.titol || x.name); } catch (e) { $('#msg3').textContent = 'Aquest fitxer no és un instrument d\'aquesta eina.'; }
      f.value = '';
    });
    return el('span', {}, el('button', { type: 'button', text: 'Obre un instrument', onclick: () => f.click() }), f);
  }
  const nomFitxer = () => (M.titol || TIPUS[M.tipus].nom).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 60) || 'instrument';
  function baixa(nom, data, tipus) {
    const b = data instanceof Blob ? data : new Blob([data], { type: tipus });
    const a = el('a', { href: URL.createObjectURL(b), download: nom }); document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    const m = $('#msg3'); if (m) m.textContent = 'Descarregat: ' + nom;
  }
  function copia(text, msgEl) {
    const ok = () => { msgEl.textContent = 'Copiat. Ara enganxau-lo on el necessiteu.'; };
    const fb = () => { const t = el('textarea', { style: 'position:fixed;left:-9999px' }); t.value = text; document.body.append(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { msgEl.textContent = 'No s\'ha pogut copiar.'; } t.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fb); else fb();
  }
  function textQuadern() {
    const ns = nivells(), vs = valors(); const L = [];
    L.push(TIPUS[M.tipus].nom + ': ' + (M.titol || '') + (M.grup ? ' (' + M.grup + ')' : ''));
    if (M.centre) L.push('Centre: ' + M.centre);
    L.push('Nivells, del més alt al més baix: ' + ns.map((n, i) => n + (numeric() ? ' (' + fmt(vs[i]) + ')' : '')).reverse().join(', ') + (M.tipus === 'llista' || M.tipus === 'obs' ? '' : ''));
    L.push('');
    M.items.forEach((d, i) => {
      L.push('Criteri ' + (i + 1) + ': ' + (d.nom || '') + (refTxt(d) ? ' [' + refTxt(d) + ']' : '') + (numeric() ? ' · Pes ' + fmt(num(d.pes)) + ' %' : ''));
      if (M.tipus === 'rubrica') [3, 2, 1, 0].forEach((j) => L.push('  ' + M.n4[j] + ': ' + (d.descs[j] || '')));
      if (M.tipus === 'escala' && d.descs[0]) L.push('  Què s\'observa: ' + d.descs[0]);
    });
    L.push('');
    L.push('Criteris: ' + decret() + '. Codis com al GestIB. Eina comuna del CEP de Formentera.');
    return L.join('\n');
  }
  function csv() {
    const q = (v) => '"' + String(v).replace(/"/g, '""') + '"';
    const ns = nivells();
    const cap = ['Element', 'Codi GestIB', 'Referent'].concat(numeric() ? ['Pes (%)'] : []).concat(M.tipus === 'rubrica' ? ns : M.tipus === 'escala' ? ['Què s\'observa'] : []);
    const rows = [cap].concat(M.items.map((d) => [d.nom, d.codi, d.ref].concat(numeric() ? [fmt(num(d.pes))] : []).concat(M.tipus === 'rubrica' ? d.descs : M.tipus === 'escala' ? [d.descs[0]] : [])));
    return '﻿' + rows.map((r) => r.map(q).join(';')).join('\r\n');
  }

  /* ---------- Excel (ExcelJS) ---------- */
  const COL = (n) => { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; };
  async function excel() {
    const msg = $('#msg3');
    if (!window.ExcelJS) { msg.textContent = 'L\'Excel encara s\'està carregant. Proveu-ho d\'aquí a un moment.'; return; }
    msg.textContent = 'Preparant l\'Excel…';
    const wb = construeixExcel(window.ExcelJS);
    const buf = await wb.xlsx.writeBuffer();
    baixa(nomFitxer() + '.xlsx', new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  }
  function construeixExcel(ExcelJS) {
    const wb = new ExcelJS.Workbook(); wb.creator = 'CEP de Formentera';
    const NAVY = 'FF12306B', INK = 'FF0E1B38', LINE = 'FF9AA6BF', SOFT = 'FFEEF2F9';
    const brd = { top: { style: 'thin', color: { argb: LINE } }, left: { style: 'thin', color: { argb: LINE } }, bottom: { style: 'thin', color: { argb: LINE } }, right: { style: 'thin', color: { argb: LINE } } };
    const head = (c) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: INK } }; c.alignment = { wrapText: true, vertical: 'middle' }; c.border = brd; };
    const title = (ws, t, sub) => { ws.getCell('A1').value = t; ws.getCell('A1').font = { bold: true, size: 16, color: { argb: NAVY } }; ws.getCell('A2').value = sub; ws.getCell('A2').font = { color: { argb: 'FF3F4F73' } }; };
    const ns = nivells(), vs = valors(), num_ = numeric();
    const al = llistaAlumnes(); const nAl = Math.max(al.length, 30);
    const sub = [M.centre, etapaNom(), M.grup, TIPUS[M.tipus].nom].filter(Boolean).join(' · ');
    const nItems = M.items.length;

    // 1. Com s'usa
    const w0 = wb.addWorksheet('Com s\'usa');
    title(w0, M.titol || TIPUS[M.tipus].nom, sub);
    const ins = [
      '1. Full «Registre»: escriviu o enganxeu els noms a la columna A i trieu el nivell de cada element al desplegable.',
      num_ ? '2. La nota (0 a 10) i el resultat (IN, SU, BÉ, NT, EX) es calculen sols. Les cel·les buides no compten (per exemple, si un alumne no ha fet la tasca).' : '2. A infantil no es calculen notes: el resultat és qualitatiu (Ordre 29/2025, art. 9.3). A baix del registre hi ha el recompte de cada element.',
      num_ ? '3. Full «Per al GestIB»: un valor de 0 a 10 per criteri, amb el mateix codi que el GestIB (CE 00 · CA 00), per copiar-lo. Si un criteri surt a més d\'un element, en fa la mitjana ponderada. El full «Valors» té el valor de cada element.' : '3. Full «Instrument»: el text complet per imprimir o compartir.',
      num_ ? '4. Full «Equivalències»: el valor de cada nivell i els punts de tall. Són una proposta: ho decideix el claustre (Ordre 28/2025, art. 10.1 i 10.4).' : '4. Podeu canviar colors i amplades sense por: les fórmules no depenen d\'això.',
      '5. Full «Doble correcció»: dues persones avaluen els mateixos alumnes amb aquest instrument. Si la correlació arriba a 0,6 l\'instrument comença a ser útil; l\'objectiu és 0,8 (proposta de Miguel Ángel Tirado, reunió amb el CEP de l\'11/12/2026).',
      'Aquest fitxer s\'ha fet amb l\'eina comuna del CEP de Formentera. Criteris: ' + decret() + '. No el pengeu amb noms d\'alumnes a cap lloc públic ni a cap IA.',
    ];
    ins.forEach((t, i) => { const c = w0.getCell('A' + (4 + i)); c.value = t; c.alignment = { wrapText: true, vertical: 'top' }; w0.getRow(4 + i).height = 36; });
    w0.getColumn(1).width = 120;

    // 2. Instrument
    const w1 = wb.addWorksheet('Instrument');
    title(w1, M.titol || TIPUS[M.tipus].nom, sub + (M.tasca ? ' · Tasca: ' + M.tasca : ''));
    const capI = ['Element', 'Codi GestIB', 'Referent'].concat(num_ ? ['Pes (%)'] : []).concat(M.tipus === 'rubrica' ? M.n4.map((n, i) => (i + 1) + ' · ' + n) : M.tipus === 'escala' ? ['Què s\'observa'] : []).concat(['Criteri oficial (' + decret() + ')']);
    const r1 = w1.getRow(4); capI.forEach((t, i) => { const c = r1.getCell(i + 1); c.value = t; head(c); }); r1.height = 30;
    M.items.forEach((d, j) => {
      const vals = [d.nom, d.codi, d.ref].concat(num_ ? [num(d.pes)] : []).concat(M.tipus === 'rubrica' ? d.descs : M.tipus === 'escala' ? [d.descs[0]] : []).concat([d.crit]);
      const P = pal(d), d0 = num_ ? 4 : 3;
      const r = w1.getRow(5 + j); vals.forEach((v, i) => { const c = r.getCell(i + 1); c.value = v; c.alignment = { wrapText: true, vertical: 'top' }; c.border = brd;
        if (i === 0) { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + P.d } }; }
        else if (M.tipus === 'rubrica' && i >= d0 && i < d0 + 4) c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + P.t[i - d0] } }; });
    });
    capI.forEach((t, i) => { w1.getColumn(i + 1).width = i === 0 ? 26 : i === 1 ? 16 : i === 2 ? 10 : t === 'Pes (%)' ? 8 : 40; });

    // 3. Equivalències (primària)
    let eqRef = null;
    if (num_) {
      const w4 = wb.addWorksheet('Equivalències');
      title(w4, 'Equivalències per al GestIB', 'Proposta editable. Ho decideix el claustre: Ordre 28/2025, art. 10.1 (sistema de qualificació) i art. 10.4 (IN, SU, BÉ, NT, EX).');
      ['Nivell', 'Valor (0-10)'].forEach((t, i) => head(w4.getRow(4).getCell(i + 1)) || (w4.getRow(4).getCell(i + 1).value = t));
      w4.getCell('A4').value = 'Nivell'; w4.getCell('B4').value = 'Valor (0-10)';
      const codes = M.tipus === 'rubrica' || M.tipus === 'escala' ? [1, 2, 3, 4] : ns;
      codes.forEach((c, i) => { w4.getCell('A' + (5 + i)).value = c; w4.getCell('B' + (5 + i)).value = vs[i]; w4.getCell('C' + (5 + i)).value = ns[i]; [1, 2, 3].forEach((k) => { w4.getRow(5 + i).getCell(k).border = brd; }); });
      const last = 4 + codes.length;
      eqRef = { a: "Equivalències!$A$5:$A$" + last, b: "Equivalències!$B$5:$B$" + last };
      w4.getCell('A11').value = 'Resultat'; w4.getCell('B11').value = 'A partir de'; head(w4.getCell('A11')); head(w4.getCell('B11'));
      w4.getCell('A12').value = 'IN'; w4.getCell('B12').value = 0;
      ['SU', 'BÉ', 'NT', 'EX'].forEach((r, i) => { w4.getCell('A' + (13 + i)).value = r; w4.getCell('B' + (13 + i)).value = M.llindars[i]; });
      for (let i = 12; i <= 16; i++) { w4.getCell('A' + i).border = brd; w4.getCell('B' + i).border = brd; }
      w4.getColumn(1).width = 16; w4.getColumn(2).width = 14; w4.getColumn(3).width = 26;
    }

    // 4. Registre
    const w2 = wb.addWorksheet('Registre', { views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }] });
    title(w2, 'Registre del grup · ' + (M.titol || TIPUS[M.tipus].nom), sub);
    const leg = M.tipus === 'rubrica' || M.tipus === 'escala' ? 'Escriviu o triau: ' + M.n4.map((n, i) => (i + 1) + ' = ' + n).join(' · ') : 'Triau al desplegable: ' + ns.join(' · ');
    w2.getCell('A3').value = leg; w2.getCell('A3').font = { italic: true, color: { argb: 'FF3F4F73' } };
    const rH = w2.getRow(4); const rP = w2.getRow(5);
    rH.getCell(1).value = M.etapa === 'inf' ? 'Infant' : 'Alumne/a'; head(rH.getCell(1)); rP.getCell(1).value = num_ ? 'Pes (%)' : ''; rP.getCell(1).font = { bold: true };
    M.items.forEach((d, j) => { const c = rH.getCell(2 + j); c.value = (d.codi ? d.codi + '\n' : '') + (d.nom || 'Element ' + (j + 1)); head(c); c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + pal(d).d } }; if (num_) { rP.getCell(2 + j).value = num(d.pes); rP.getCell(2 + j).font = { bold: true }; } w2.getColumn(2 + j).width = 16; });
    rH.height = 60;
    const cN = 2 + nItems, cR = 3 + nItems, cO = num_ ? 4 + nItems : 2 + nItems;
    if (num_) { rH.getCell(cN).value = 'Nota (0-10)'; head(rH.getCell(cN)); rH.getCell(cR).value = 'Resultat'; head(rH.getCell(cR)); w2.getColumn(cN).width = 11; w2.getColumn(cR).width = 10; }
    rH.getCell(cO).value = 'Observacions'; head(rH.getCell(cO)); w2.getColumn(cO).width = 36; w2.getColumn(1).width = 30;
    const f0 = 6, fN = f0 + nAl - 1;
    const llistaDV = M.tipus === 'rubrica' || M.tipus === 'escala' ? '"1,2,3,4"' : '"' + ns.join(',') + '"';
    for (let i = 0; i < nAl; i++) {
      const r = w2.getRow(f0 + i); r.getCell(1).value = al[i] || null; r.getCell(1).border = brd;
      for (let j = 0; j < nItems; j++) {
        const c = r.getCell(2 + j); c.border = brd; c.alignment = { horizontal: 'center' };
        c.dataValidation = { type: 'list', allowBlank: true, formulae: [llistaDV], showErrorMessage: true, errorTitle: 'Valor no vàlid', error: 'Triau un valor del desplegable.' };
      }
      if (num_) {
        const rr = f0 + i, gl = 'Valors!';
        r.getCell(cN).value = { formula: gl + COL(cN - 1) + rr }; r.getCell(cR).value = { formula: gl + COL(cR - 1) + rr }; r.getCell(cN).numFmt = '0.0';
        [cN, cR].forEach((k) => { r.getCell(k).border = brd; r.getCell(k).font = { bold: true }; r.getCell(k).alignment = { horizontal: 'center' }; });
      }
      r.getCell(cO).border = brd;
    }
    if (nItems) {
      const rng = 'B' + f0 + ':' + COL(nItems) + fN;
      if (M.tipus === 'obs') OB.forEach((n, i) => w2.addConditionalFormatting({ ref: rng, rules: [{ type: 'containsText', operator: 'containsText', text: n, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FF' + OBX[i] } } } }] }));
      if (!num_) { /* recompte per element */
        const base = fN + 2;
        ns.forEach((n, i) => {
          const r = w2.getRow(base + i); r.getCell(1).value = 'Total «' + n + '»'; r.getCell(1).font = { bold: true };
          for (let j = 0; j < nItems; j++) { const L = COL(1 + j); r.getCell(2 + j).value = { formula: 'COUNTIF(' + L + f0 + ':' + L + fN + ',"' + n + '")' }; r.getCell(2 + j).alignment = { horizontal: 'center' }; }
        });
      }
    }

    // 5. Valors de cada element (0-10) i, després, per criteri per al GestIB (primària)
    if (num_) {
      const w3 = wb.addWorksheet('Valors', { views: [{ state: 'frozen', xSplit: 1, ySplit: 5 }] });
      title(w3, 'Valor de cada element (0 a 10)', 'Es calcula sol a partir del full «Registre» i del full «Equivalències». No cal tocar res.');
      const h = w3.getRow(4), p = w3.getRow(5);
      h.getCell(1).value = 'Alumne/a'; head(h.getCell(1)); p.getCell(1).value = 'Pes (%)'; p.getCell(1).font = { bold: true };
      M.items.forEach((d, j) => { const c = h.getCell(2 + j); c.value = (d.codi || d.ref || 'Element ' + (j + 1)) + '\n' + (d.nom || ''); head(c); p.getCell(2 + j).value = { formula: 'Registre!' + COL(1 + j) + '5' }; p.getCell(2 + j).font = { bold: true }; w3.getColumn(2 + j).width = 16; });
      h.getCell(cN).value = 'Nota (0-10)'; head(h.getCell(cN)); h.getCell(cR).value = 'Resultat'; head(h.getCell(cR)); h.height = 60;
      w3.getColumn(1).width = 30; w3.getColumn(cN).width = 11; w3.getColumn(cR).width = 10;
      const vr = 'B5:' + COL(nItems) + '5';
      for (let i = 0; i < nAl; i++) {
        const rr = f0 + i, r = w3.getRow(rr);
        r.getCell(1).value = { formula: 'IF(Registre!A' + rr + '="","",Registre!A' + rr + ')' };
        for (let j = 0; j < nItems; j++) {
          const src = 'Registre!' + COL(1 + j) + rr;
          r.getCell(2 + j).value = { formula: 'IF(' + src + '="","",IFERROR(INDEX(' + eqRef.b + ',MATCH(' + src + ',' + eqRef.a + ',0)),""))' };
          r.getCell(2 + j).numFmt = '0.0'; r.getCell(2 + j).alignment = { horizontal: 'center' }; r.getCell(2 + j).border = brd;
        }
        const rg = 'B' + rr + ':' + COL(nItems) + rr, nC = COL(cN - 1) + rr;
        r.getCell(cN).value = { formula: 'IF(COUNT(' + rg + ')=0,"",SUMPRODUCT(' + rg + ',' + vr + ')/SUMPRODUCT(--ISNUMBER(' + rg + '),' + vr + '))' };
        r.getCell(cN).numFmt = '0.0';
        r.getCell(cR).value = { formula: 'IF(' + nC + '="","",IF(' + nC + '<Equivalències!$B$13,"IN",IF(' + nC + '<Equivalències!$B$14,"SU",IF(' + nC + '<Equivalències!$B$15,"BÉ",IF(' + nC + '<Equivalències!$B$16,"NT","EX")))))' };
        [cN, cR].forEach((k) => { r.getCell(k).border = brd; r.getCell(k).font = { bold: true }; r.getCell(k).alignment = { horizontal: 'center' }; });
      }
    }

    if (num_) {
      const grups = []; /* un grup per codi de criteri: el GestIB vol un valor per criteri */
      M.items.forEach((d, j) => { const key = d.codi || d.ref || ('Element ' + (j + 1)); let g = grups.find((x) => x.key === key); if (!g) { g = { key, codi: d.codi, ref: d.ref, js: [] }; grups.push(g); } g.js.push(j); });
      const w6 = wb.addWorksheet('Per al GestIB', { views: [{ state: 'frozen', xSplit: 1, ySplit: 4 }] });
      title(w6, 'Per al GestIB: un valor de 0 a 10 per criteri', 'Si un criteri surt a més d\'un element, aquí en teniu la mitjana ponderada. Copiau cada columna al criteri del GestIB amb el mateix codi.');
      const h = w6.getRow(4); h.getCell(1).value = 'Alumne/a'; head(h.getCell(1));
      grups.forEach((g, k) => { const c = h.getCell(2 + k); c.value = g.key + (g.codi && g.ref ? '\n(' + g.ref + ')' : ''); head(c); w6.getColumn(2 + k).width = 15; });
      h.height = 44; w6.getColumn(1).width = 30;
      for (let i = 0; i < nAl; i++) {
        const rr = f0 + i, r = w6.getRow(rr - 1);
        r.getCell(1).value = { formula: 'IF(Registre!A' + rr + '="","",Registre!A' + rr + ')' }; r.getCell(1).border = brd;
        grups.forEach((g, k) => {
          const cells = g.js.map((j) => 'Valors!' + COL(1 + j) + rr), ws_ = g.js.map((j) => 'Valors!' + COL(1 + j) + '$5');
          const nume = cells.map((c, t) => 'N(' + c + ')*' + ws_[t]).join('+'), den = cells.map((c, t) => 'ISNUMBER(' + c + ')*' + ws_[t]).join('+');
          const c = r.getCell(2 + k);
          c.value = { formula: 'IF((' + den + ')=0,"",(' + nume + ')/(' + den + '))' }; c.numFmt = '0.0'; c.alignment = { horizontal: 'center' }; c.border = brd;
        });
      }
    }

    // 6. Doble correcció
    const w5 = wb.addWorksheet('Doble correcció');
    title(w5, 'Doble correcció: aquest instrument mesura igual en mans de dues persones?', 'Dues persones avaluen els mateixos alumnes (com a mínim 10) amb aquest instrument, sense parlar-ne. Escriviu el total de cada una.');
    w5.getCell('A4').value = 'Correlació (Pearson)'; w5.getCell('A4').font = { bold: true };
    w5.getCell('B4').value = { formula: 'IF(COUNT(B8:B' + (7 + nAl) + ')<3,"",CORREL(B8:B' + (7 + nAl) + ',C8:C' + (7 + nAl) + '))' }; w5.getCell('B4').numFmt = '0.00'; w5.getCell('B4').font = { bold: true, size: 14 };
    w5.getCell('C4').value = { formula: 'IF(B4="","Cal omplir com a mínim tres alumnes",IF(B4>=0.8,"Fiable: objectiu assolit",IF(B4>=0.6,"Comença a ser útil: ajustau-lo fins a 0,8","Cal revisar l\'instrument: descriptors poc clars o nivells que no es distingeixen")))' };
    w5.getCell('A5').value = 'Referència: a partir de 0,6 l\'instrument comença a ser útil; l\'objectiu és 0,8. Si no s\'hi arriba, s\'ajusta (sovint una rúbrica acaba convertida en una escala més senzilla). Proposta de Miguel Ángel Tirado, reunió amb el CEP de Formentera, 11/12/2026.';
    w5.getCell('A5').alignment = { wrapText: true }; w5.mergeCells('A5:E5'); w5.getRow(5).height = 44;
    ['Alumne/a', 'Persona 1', 'Persona 2', 'Diferència'].forEach((t, i) => { const c = w5.getRow(7).getCell(i + 1); c.value = t; head(c); });
    for (let i = 0; i < nAl; i++) {
      const rr = 8 + i, r = w5.getRow(rr);
      r.getCell(1).value = al[i] || null;
      r.getCell(4).value = { formula: 'IF(AND(ISNUMBER(B' + rr + '),ISNUMBER(C' + rr + ')),ABS(B' + rr + '-C' + rr + '),"")' };
      [1, 2, 3, 4].forEach((k) => { r.getCell(k).border = brd; });
    }
    w5.getColumn(1).width = 30; [2, 3, 4].forEach((k) => { w5.getColumn(k).width = 13; }); w5.getColumn(5).width = 40;
    /* ordre de les pestanyes: primer el que es fa servir cada dia */
    ['Com s\'usa', 'Registre', 'Per al GestIB', 'Instrument', 'Doble correcció', 'Valors', 'Equivalències'].forEach((n, i) => { const w = wb.getWorksheet(n); if (w) w.orderNo = i; });
    return wb;
  }

  /* ---------- arrencada ---------- */
  function tot() { posaColors(); pas1(); pas2(); pas3(); preview(); }
  load();
  if (M.etapa === 'inf' && !INF.some((x) => x.a === M.area)) M.area = INF[0].a;
  tot();
  window.EinaAvaluacio = { model: () => M, neteja, construeixExcel, textQuadern, csv, fullGrup, fullIndividual };
})();
