/* Criteris del currículum i consulta de les normes d'avaluació.
   No és una IA: no genera respostes. Cerca dins el text oficial i prepara
   instruccions perquè la IA del docent respongui només amb aquest text.
   Cap dada surt del navegador. */
(function () {
  const CUR = window.CURRICULUM || [];
  const NOR = window.NORMATIVA || [];
  const root = document.getElementById('cur');
  if (!root || !CUR.length || !NOR.length) return;

  const el = (t, a = {}, ...k) => {
    const e = document.createElement(t);
    for (const [x, v] of Object.entries(a)) {
      if (v == null || v === false) continue;
      if (x === 'class') e.className = v;
      else if (x === 'text') e.textContent = v;
      else if (x.startsWith('on')) e.addEventListener(x.slice(2), v);
      else e.setAttribute(x, v === true ? '' : v);
    }
    k.flat().forEach((c) => c != null && e.append(c));
    return e;
  };
  const nrm = (s) => s.split('').map((c) => c.normalize('NFD')[0]).join('').toLowerCase();
  const CICLE = { 1: 'primer cicle', 2: 'segon cicle', 3: 'tercer cicle' };
  const AREES = [];
  CUR.forEach((x) => { if (!AREES.some((a) => a.a === x.a)) AREES.push({ a: x.a, an: x.an }); });

  let tab = 'cri';
  const sel = new Map();           // criteris triats: clau -> {x, ce, ca}
  let area = 'cat', cicle = 1;
  let tasca = '';
  let normFiltre = 'primaria';
  let query = '';
  let resultats = [];              // [{n,u,score}]
  let titolResultats = '';
  const marcats = new Set();       // fragments de normativa inclosos al prompt
  let pregunta = '';
  let mostraTot = false;

  /* ---------- utilitats ---------- */
  function copia(text, msgEl) {
    const ok = () => { msgEl.textContent = 'Copiat. Enganxeu-ho a la vostra IA.'; };
    const fallback = () => {
      const t = el('textarea', { style: 'position:fixed;left:-9999px' });
      t.value = text; document.body.append(t); t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { msgEl.textContent = 'No s\'ha pogut copiar. Seleccioneu el text i copieu-lo a mà.'; }
      t.remove();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
    else fallback();
  }
  const clau = (x, c, ca) => `${x.a}|${x.c}|${ca.n}`;
  const curta = (s, n) => {
    const w = s.split(/\s+/); const r = w.slice(0, n).join(' ');
    return w.length > n ? r.replace(/[,;:.]$/, '') + '…' : r;
  };
  const ref = (u) => `${u.n.id}, art. ${u.u.a}${u.u.p ? '.' + u.u.p : ''}`;

  /* ---------- pestanya 1: criteris ---------- */
  function criteris() {
    const box = el('div', {});
    const xs = CUR.filter((x) => x.a === area);
    if (!xs.some((x) => x.c === cicle)) cicle = xs[0].c;
    const cur = xs.find((x) => x.c === cicle);

    const sa = el('select', { id: 'sel-area', 'aria-label': 'Àrea' });
    AREES.forEach((a) => { const o = el('option', { value: a.a, text: a.an }); if (a.a === area) o.selected = true; sa.append(o); });
    sa.addEventListener('change', () => { area = sa.value; draw(); });
    const sc = el('select', { id: 'sel-cicle', 'aria-label': 'Cicle' });
    xs.forEach((x) => { const o = el('option', { value: x.c, text: CICLE[x.c][0].toUpperCase() + CICLE[x.c].slice(1) }); if (x.c === cicle) o.selected = true; sc.append(o); });
    sc.addEventListener('change', () => { cicle = +sc.value; draw(); });
    box.append(el('div', { class: 'row' }, el('div', {}, el('label', { for: 'sel-area', text: 'Àrea' }), sa), el('div', {}, el('label', { for: 'sel-cicle', text: 'Cicle' }), sc)));
    if (area === 'valors') box.append(el('p', { class: 'note', text: 'Educació en valors cívics i ètics només té currículum al tercer cicle.' }));

    cur.ces.forEach((ce) => {
      const d = el('details', { class: 'ce' });
      d.append(el('summary', {}, el('b', { text: 'CE ' + ce.n + ' · ' }), ce.t));
      ce.ca.forEach((ca) => {
        const k = clau(cur, ce, ca);
        const cb = el('input', { type: 'checkbox', id: 'c-' + k });
        cb.checked = sel.has(k);
        cb.addEventListener('change', () => { if (cb.checked) sel.set(k, { x: cur, ce, ca }); else sel.delete(k); resum(); });
        const row = el('div', { class: 'ca' },
          el('label', { for: 'c-' + k, class: 'calab' }, cb, el('span', {}, el('b', { text: 'CA ' + ca.n + ' ' }), ca.t)));
        if (ca.x.length) row.append(el('details', { class: 'acl' }, el('summary', { text: 'Aclariments orientatius (' + ca.x.length + ')' }), el('ul', {}, ca.x.map((t) => el('li', { text: t })))));
        d.append(row);
      });
      d.open = true;
      box.append(d);
    });
    box.append(el('p', { class: 'note', text: 'Text dels criteris i dels aclariments: Currículum d\'educació primària, Conselleria d\'Educació i Universitats (Decret 41/2025, BOIB núm. 103, de 4/08/2025). Copiat dels documents Word oficials de la web de la Conselleria. En cas de dubte, val el que hi diu la font.' }));
    return box;
  }

  function resum() {
    const z = root.querySelector('#sel-resum');
    if (!z) return;
    z.replaceChildren();
    const n = sel.size;
    z.append(el('b', { text: n ? n + (n === 1 ? ' criteri triat' : ' criteris triats') : 'Cap criteri triat' }));
    if (n) {
      const ul = el('ul', { class: 'chips' });
      sel.forEach((v, k) => ul.append(el('li', {}, el('span', { text: 'CA ' + v.ca.n + ' · ' + v.x.an + ' · ' + CICLE[v.x.c] }), el('button', { type: 'button', class: 'sm', 'aria-label': 'Treu CA ' + v.ca.n, text: '×', onclick: () => { sel.delete(k); const c = root.querySelector('[id="c-' + k + '"]'); if (c) c.checked = false; resum(); } }))));
      z.append(ul);
    }
    const bar = root.querySelector('#acc-cri');
    if (bar) bar.querySelectorAll('button').forEach((b) => { b.disabled = !n; });
  }

  function promptRubrica() {
    const app = window.RubricApp;
    const niv = app ? app.model().nivells.join(', ') : 'En inici, En procés, Assolit, Assolit amb autonomia';
    const L = [];
    L.push('Ets un assessor pedagògic d\'educació primària a les Illes Balears. Redacta els descriptors d\'una rúbrica d\'avaluació amb quatre nivells: ' + niv + '.');
    L.push('');
    L.push('CONTEXT');
    L.push('Tasca o producció que s\'avalua: ' + (tasca.trim() || '[el docent la descriurà aquí]'));
    L.push('');
    L.push('CRITERIS D\'AVALUACIÓ (text oficial del Decret 41/2025; no els canviïs ni n\'afegeixis d\'altres)');
    let i = 1;
    sel.forEach((v) => {
      L.push(i++ + '. CA ' + v.ca.n + ' (' + v.x.an + ', ' + CICLE[v.x.c] + '): ' + v.ca.t);
      if (v.ca.x.length) { L.push('   Aclariments orientatius oficials:'); v.ca.x.forEach((t) => L.push('   - ' + t)); }
    });
    L.push('');
    L.push('NORMES DE REDACCIÓ');
    L.push('1. Parteix només dels criteris i aclariments d\'aquest text. Si et falta una dada, pregunta-la; no te la inventis.');
    L.push('2. Escriu cada descriptor com una conducta observable en la producció de l\'alumne, en positiu, amb frases de 25 paraules com a màxim.');
    L.push('3. Els quatre nivells han de ser graduals: cada nivell s\'ha de diferenciar del següent en un sol aspecte clar.');
    L.push('4. No citis lleis, articles ni dades de memòria. Només el que et dono aquí.');
    L.push('5. No incloguis noms ni dades personals de cap alumne.');
    L.push('6. No decideixis pesos, punts, notes ni punts de tall: això ho decideix el docent o el claustre.');
    L.push('');
    L.push('FORMAT DE SORTIDA');
    L.push('Una taula amb una fila per criteri i quatre columnes, una per nivell. Després, una llista curta del que el docent ha de revisar abans d\'usar la rúbrica.');
    return L.join('\n');
  }

  function accionsCri() {
    const msg = el('div', { class: 'msg', role: 'status', id: 'msg-cri' });
    const out = el('textarea', { id: 'prompt-cri', rows: 10, readonly: true, 'aria-label': 'Prompt per a la IA', style: 'display:none' });
    const cp = el('button', { type: 'button', class: 'pri', text: 'Copia el prompt', style: 'display:none', onclick: () => copia(out.value, msg) });
    const bar = el('div', { class: 'actions', id: 'acc-cri' },
      el('button', { type: 'button', class: 'pri', text: 'Afegeix a la rúbrica', onclick: () => {
        const app = window.RubricApp;
        if (!app) { msg.textContent = 'L\'editor encara no ha carregat. Proveu-ho d\'aquí a un moment.'; return; }
        const list = [];
        sel.forEach((v) => {
          const crit = ['CA ' + v.ca.n + ' (' + v.x.an + ', ' + CICLE[v.x.c] + '): ' + v.ca.t].concat(v.ca.x.length ? ['Aclariments orientatius:'].concat(v.ca.x.map((t) => '- ' + t)) : []).join('\n');
          list.push({ nom: 'CA ' + v.ca.n + ' · ' + curta(v.ca.t, 6), ref: 'CA ' + v.ca.n, crit });
        });
        const n = app.add(list);
        msg.textContent = n < list.length ? 'S\'han afegit ' + n + ' criteris. L\'editor admet un màxim de 12 dimensions.' : 'Afegit: ' + n + (n === 1 ? ' dimensió' : ' dimensions') + ' a l\'editor. Poseu-hi el nom que vulgueu i escriviu els descriptors, o genereu el prompt per a la vostra IA.';
      } }),
      el('button', { type: 'button', text: 'Prepara el prompt per a la meva IA', onclick: () => {
        out.value = promptRubrica(); out.style.display = ''; cp.style.display = ''; out.scrollIntoView({ block: 'nearest' });
        msg.textContent = 'Prompt preparat. Copieu-lo i enganxeu-lo a la vostra IA.';
      } }),
      el('button', { type: 'button', text: 'Esborra la selecció', onclick: () => { sel.clear(); draw(); } }));
    const tw = el('div', {}, el('label', { for: 'tasca', text: 'Tasca o producció que s\'avalua (opcional, va dins el prompt)' }));
    const ti = el('input', { type: 'text', id: 'tasca', placeholder: 'Per exemple: text de cinc línies sobre una excursió' });
    ti.value = tasca; ti.addEventListener('input', () => { tasca = ti.value; });
    tw.append(ti);
    return el('div', {}, el('div', { class: 'sel', id: 'sel-resum' }), tw, bar, out, el('div', { class: 'actions' }, cp), msg,
      el('p', { class: 'note', text: 'Pesos i punts: l\'art. 10.1 de l\'Ordre 28/2025 deixa que el claustre triï entre una sola qualificació per àrea o ponderar cada criteri, i l\'art. 2.5 diu que els criteris són referents que no s\'han de qualificar obligatòriament amb nota o percentatge. Feu servir els pesos de l\'eina només si el vostre claustre ha triat ponderar.' }));
  }

  /* ---------- pestanya 2: normes d'avaluació ---------- */
  const TEMES = [
    ['Escala de qualificació (IN, SU, BÉ, NT, EX)', [['Ordre 28/2025', '10', '4'], ['Ordre 28/2025', '10', '5'], ['Decret 41/2025', '14', '2'], ['Decret 41/2025', '14', '3']], 'primaria'],
    ['Cal posar nota o percentatge a cada criteri?', [['Ordre 28/2025', '2', '5'], ['Ordre 28/2025', '10', '1'], ['Decret 41/2025', '13', '3']], 'primaria'],
    ['Sessions d\'avaluació', [['Ordre 28/2025', '7', '2'], ['Ordre 28/2025', '8', '2'], ['Ordre 28/2025', '9', '1'], ['Ordre 28/2025', '9', '3']], 'primaria'],
    ['Instruments d\'avaluació', [['Ordre 28/2025', '3', '4'], ['Ordre 28/2025', '2', '10'], ['Decret 41/2025', '13', '7']], 'primaria'],
    ['Informar alumnes i famílies dels criteris', [['Ordre 28/2025', '2', '5'], ['Ordre 28/2025', '21', '1'], ['Ordre 28/2025', '21', '2'], ['Ordre 28/2025', '21', '4']], 'primaria'],
    ['Alumnat amb NESE i ACS', [['Ordre 28/2025', '4', '3'], ['Ordre 28/2025', '4', '4'], ['Ordre 28/2025', '4', '5'], ['Ordre 28/2025', '10', '8'], ['Ordre 28/2025', '10', '9']], 'primaria'],
    ['Competències clau i informe de final de cicle', [['Ordre 28/2025', '10', '12'], ['Ordre 28/2025', '10', '13'], ['Decret 41/2025', '14', '5']], 'primaria'],
    ['Promoció i permanència', [['Ordre 28/2025', '11', '1'], ['Ordre 28/2025', '11', '3'], ['Ordre 28/2025', '11', '5'], ['Ordre 28/2025', '11', '6'], ['Decret 41/2025', '15', '2']], 'primaria'],
    ['Reclamacions', [['Ordre 28/2025', '22', '2'], ['Ordre 28/2025', '22', '3'], ['Ordre 28/2025', '22', '5'], ['Ordre 28/2025', '22', '8']], 'primaria'],
    ['Conservar proves i treballs', [['Ordre 28/2025', '23', '1'], ['Ordre 28/2025', '23', '2']], 'primaria'],
    ['Infantil: observació i criteris', [['Ordre 29/2025', '2', '6'], ['Ordre 29/2025', '2', '7'], ['Ordre 29/2025', '9', '1'], ['Ordre 29/2025', '9', '3']], 'infantil'],
    ['Infantil: informe i famílies', [['Ordre 29/2025', '12', '4'], ['Ordre 29/2025', '13', '7'], ['Ordre 29/2025', '13', '8'], ['Ordre 29/2025', '13', '9']], 'infantil'],
  ];
  const trobaU = (id, a, p) => { const n = NOR.find((x) => x.id === id); const u = n && n.u.find((v) => String(v.a) === a && v.p === p); return u ? { n, u } : null; };
  const STOP = new Set(['els', 'les', 'per', 'que', 'del', 'dels', 'amb', 'una', 'uns', 'unes', 'com', 'quan', 'qui', 'quin', 'quina', 'quins', 'quines', 'han', 'ha', 'hi', 'es', 'son', 'cal', 'puc', 'pot', 'poden', 'sobre', 'aquest', 'aquesta', 'dins', 'sense', 'tot', 'tots', 'fer', 'pels', 'las', 'los', 'del', 'este']);

  let DF = null, NU = 0;
  const SIN = { examen: ['proves'], examens: ['proves'], prova: ['proves'], guardar: ['conservar'], guardem: ['conservar'], arxivar: ['conservar'], nota: ['qualificacio'], notes: ['qualificacions'], suspendre: ['insuficient'], suspens: ['insuficient'], aprovar: ['superats', 'superades'], repetir: ['permanencia', 'romandre'], repeticio: ['permanencia'], repeteix: ['permanencia', 'romandre'], families: ['pares'], familia: ['pares'], pares: ['families'], boletin: ['informe'], butlleti: ['informe'], butlletins: ['informe'], queixa: ['reclamacio'], recurs: ['recurs'], sessio: ['sessions'], junta: ['sessions'], mestre: ['docents'], professor: ['docents'], professors: ['docents'], mestres: ['docents'], docent: ['docents', 'mestre'], alumnat: ['alumnes'], estudiants: ['alumnes'], nens: ['alumnes'], rubrica: ['rubriques'], rubriques: ['rubrica'] };
  const nuStem = (s) => s.length >= 8 ? s.slice(0, -3) : s.length >= 6 ? s.slice(0, -2) : s.length >= 5 ? s.slice(0, -1) : s;
  function dfDe(ss) {
    if (!DF) { DF = new Map(); NU = 0; NOR.forEach((n) => n.u.forEach(() => { NU++; })); }
    const k = ss.join('|'); if (DF.has(k)) return DF.get(k);
    let c = 0;
    NOR.forEach((n) => n.u.forEach((u) => { const w = nrm(u.x).split(/[^a-z0-9]+/); if (ss.some((s) => w.some((x) => x.startsWith(s)))) c++; }));
    DF.set(k, c); return c;
  }

  function cerca(q) {
    const toks = nrm(q).split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !STOP.has(t));
    if (!toks.length) return [];
    // cada paraula pot tenir sinònims; una paraula que no surt enlloc del text no es pot exigir
    const grups = toks.map((t) => [nuStem(t)].concat((SIN[t] || []).map(nuStem)));
    const info = grups.map((g) => { const d = dfDe(g); return { g, d, comu: d / NU > 0.3, buida: d === 0 }; });
    const req = info.filter((x) => !x.comu && !x.buida).length;
    if (!req && info.every((x) => x.buida)) return [];
    const out = [];
    NOR.forEach((n, ni) => {
      if (normFiltre !== 'totes' && n.data !== normFiltre) return;
      n.u.forEach((u, ui) => {
        const tit = nrm(u.t), words = nrm(u.x).split(/[^a-z0-9]+/);
        let hit = 0, hitInf = 0, score = 0;
        info.forEach((x) => {
          if (x.buida) return;
          let c = 0; for (const w of words) if (x.g.some((s) => w.startsWith(s))) { c++; if (c >= 3) break; }
          const tm = x.g.some((s) => tit.includes(s));
          if (c || tm) { hit++; if (!x.comu) hitInf++; score += (c * 2 + (tm ? 3 : 0)) * (x.comu ? 0.3 : 1.5); }
        });
        const okInf = req === 0 ? hit > 0 : hitInf >= (req <= 2 ? req : Math.ceil(req * 0.6));
        if (okInf) out.push({ n, u, score: (score + hitInf * 4 + hit) / Math.sqrt(words.length / 40 + 1), ord: ni * 1000 + ui });
      });
    });
    out.sort((a, b) => b.score - a.score || a.ord - b.ord);
    return out;
  }

  function marca(text, q) {
    const toks = nrm(q).split(/[^a-z0-9]+/).filter((t) => t.length >= 3 && !STOP.has(t));
    const stems = [].concat(...toks.map((t) => [nuStem(t)].concat((SIN[t] || []).map(nuStem))));
    if (!stems.length) return [document.createTextNode(text)];
    const lower = nrm(text), spans = [];
    const re = /[a-z0-9]+/g; let m;
    while ((m = re.exec(lower))) if (stems.some((s) => m[0].startsWith(s))) spans.push([m.index, m.index + m[0].length]);
    const out = []; let p = 0;
    spans.forEach(([a, b]) => { if (a > p) out.push(document.createTextNode(text.slice(p, a))); out.push(el('mark', { text: text.slice(a, b) })); p = b; });
    out.push(document.createTextNode(text.slice(p)));
    return out;
  }

  function fragKey(r) { return r.n.id + '|' + r.u.a + '|' + r.u.p; }

  function promptNorma() {
    const L = [];
    L.push('Respon la pregunta següent usant NOMÉS els fragments de normativa que et dono més avall.');
    L.push('');
    L.push('REGLES');
    L.push('1. Cita sempre la norma, l\'article i l\'apartat de cada cosa que afirmis.');
    L.push('2. Si els fragments no responen la pregunta, digues exactament: "Això no ho diu el text que m\'has donat". No ho completis de memòria ni per analogia.');
    L.push('3. Distingeix el que la norma obliga del que és una orientació o una opció que decideix el centre.');
    L.push('4. No inventis articles, dates ni termes. No citis cap altra norma si no apareix en els fragments.');
    L.push('5. El text és una còpia del BOIB per a consulta. La versió oficial és la publicada al BOIB; recorda-m\'ho en acabar.');
    L.push('6. No incloguis dades personals de cap alumne.');
    L.push('');
    L.push('PREGUNTA');
    L.push(pregunta.trim() || '[escriviu aquí la vostra pregunta]');
    L.push('');
    L.push('FRAGMENTS DE NORMATIVA');
    resultats.filter((r) => marcats.has(fragKey(r))).forEach((r) => {
      L.push('[' + ref(r) + (r.u.t ? ' · ' + r.u.t : '') + ' · ' + r.n.bo + ']');
      L.push(r.u.x);
      L.push('');
    });
    return L.join('\n').trim();
  }

  function normes() {
    const box = el('div', {});
    const sf = el('select', { id: 'sel-norma', 'aria-label': 'Etapa' });
    [['primaria', 'Primària (Ordre 28/2025 i Decret 41/2025)'], ['infantil', 'Infantil (Ordre 29/2025)'], ['totes', 'Totes']].forEach(([v, t]) => { const o = el('option', { value: v, text: t }); if (v === normFiltre) o.selected = true; sf.append(o); });
    sf.addEventListener('change', () => { normFiltre = sf.value; if (query) { resultats = cerca(query); autoMarca(3); } else { resultats = []; marcats.clear(); } drawRes(); chips(); });
    const qi = el('input', { type: 'text', id: 'q', placeholder: 'Per exemple: reclamació, promoció, NESE, informe', autocomplete: 'off' });
    qi.value = query;
    qi.addEventListener('input', () => { query = qi.value; titolResultats = ''; mostraTot = false; resultats = query.trim() ? cerca(query) : []; autoMarca(3); drawRes(); });
    box.append(el('div', { class: 'row' }, el('div', {}, el('label', { for: 'sel-norma', text: 'Etapa' }), sf), el('div', { style: 'flex:2' }, el('label', { for: 'q', text: 'Cerca dins el text oficial' }), qi)));
    box.append(el('div', { id: 'temes' }), el('div', { id: 'res', 'aria-live': 'polite' }));
    box.append(el('p', { class: 'note', text: 'Fonts: Ordre 28/2025 i Ordre 29/2025, de 21 d\'octubre (BOIB núm. 140, de 23/10/2025), copiades dels PDF oficials; Decret 41/2025, capítol III (BOIB núm. 103, de 4/08/2025). Les Instruccions d\'organització i funcionament 2026-27 no regulen l\'avaluació: remeten al web del Servei d\'Ordenació Educativa (apartat 2.12). Cerqueu sempre la versió vigent al BOIB abans de citar.' }));
    return box;
  }
  function autoMarca(n) { marcats.clear(); resultats.slice(0, n).forEach((r) => marcats.add(fragKey(r))); }

  function chips() {
    const z = root.querySelector('#temes'); if (!z) return;
    z.replaceChildren(el('div', { class: 'label2', text: 'Temes freqüents' }));
    const w = el('div', { class: 'chipsrow' });
    TEMES.filter((t) => normFiltre === 'totes' || t[2] === normFiltre).forEach((t) => {
      w.append(el('button', { type: 'button', class: 'chip', text: t[0], onclick: () => {
        query = ''; const qi = root.querySelector('#q'); if (qi) qi.value = '';
        resultats = t[1].map((r) => trobaU(r[0], r[1], r[2])).filter(Boolean).map((r, i) => ({ n: r.n, u: r.u, score: 0, ord: i }));
        titolResultats = t[0]; mostraTot = true; marcats.clear(); resultats.forEach((r) => marcats.add(fragKey(r))); drawRes();
      } }));
    });
    z.append(w);
  }

  function drawRes() {
    const z = root.querySelector('#res'); if (!z) return;
    z.replaceChildren();
    if (!resultats.length) {
      if (query.trim()) z.append(el('p', { class: 'note', text: 'Cap fragment amb aquestes paraules. Proveu-ho amb una sola paraula clau (per exemple, «promoció», «reclamació», «NESE») o amb un tema de la llista.' }));
      return;
    }
    const lim = mostraTot ? resultats.length : 8;
    z.append(el('h3', { class: 'h3b', text: (titolResultats ? titolResultats + ': ' : '') + resultats.length + (resultats.length === 1 ? ' fragment' : ' fragments') }));
    resultats.slice(0, lim).forEach((r) => {
      const k = fragKey(r);
      const cb = el('input', { type: 'checkbox', id: 'f-' + k });
      cb.checked = marcats.has(k);
      cb.addEventListener('change', () => { if (cb.checked) marcats.add(k); else marcats.delete(k); const pr = root.querySelector('#prompt-nor'); if (pr && pr.style.display !== 'none') pr.value = promptNorma(); });
      z.append(el('article', { class: 'frag' },
        el('div', { class: 'cit' }, el('b', { text: ref(r) }), el('span', { text: (r.u.t ? ' · ' + r.u.t : '') }), el('span', { class: 'bo', text: ' · ' + r.n.bo })),
        el('p', {}, marca(r.u.x, query)),
        el('label', { class: 'incl', for: 'f-' + k }, cb, ' Inclou-ho al prompt')));
    });
    if (resultats.length > lim) z.append(el('button', { type: 'button', text: 'Mostra\'n tots (' + resultats.length + ')', onclick: () => { mostraTot = true; drawRes(); } }));
    // generador de prompt
    const msg = el('div', { class: 'msg', role: 'status' });
    const out = el('textarea', { id: 'prompt-nor', rows: 12, readonly: true, 'aria-label': 'Prompt per a la IA', style: 'display:none' });
    const qa = el('textarea', { id: 'pregunta', rows: 2, placeholder: 'Escriviu la pregunta tal com la faríeu a una persona' }); qa.value = pregunta;
    qa.addEventListener('input', () => { pregunta = qa.value; if (out.style.display !== 'none') out.value = promptNorma(); });
    const cp = el('button', { type: 'button', class: 'pri', text: 'Copia el prompt', style: 'display:none', onclick: () => copia(out.value, msg) });
    z.append(el('div', { class: 'pbox' },
      el('h3', { class: 'h3b', text: 'Pregunta a la vostra IA amb aquest text' }),
      el('p', { class: 'note', text: 'Aquesta eina no respon: cerca i copia el text oficial. Si voleu una resposta redactada, escriviu la pregunta i copieu el prompt: obliga la IA a respondre només amb els fragments marcats i a citar-los.' }),
      el('label', { for: 'pregunta', text: 'La vostra pregunta' }), qa,
      el('div', { class: 'actions' }, el('button', { type: 'button', text: 'Prepara el prompt amb els fragments marcats', onclick: () => {
        if (!marcats.size) { msg.textContent = 'Marqueu almenys un fragment.'; return; }
        out.value = promptNorma(); out.style.display = ''; cp.style.display = ''; msg.textContent = 'Prompt preparat amb ' + marcats.size + (marcats.size === 1 ? ' fragment.' : ' fragments.');
      } }), cp), out, msg));
  }

  /* ---------- marc ---------- */
  function draw() {
    root.replaceChildren();
    if (root.dataset.mode === 'nor') {
      /* Mode només normes: els criteris es trien al pas 1 de l'eina. */
      root.append(el('p', { class: 'intro', text: 'Cerqueu dins el text oficial de les ordres d\'avaluació. Si useu una IA, que respongui amb aquest text al davant i el citi.' }), normes());
      chips(); drawRes(); return;
    }
    root.append(
      el('h2', { text: 'Criteris del currículum i normes d\'avaluació' }),
      el('p', { class: 'intro', text: 'Trieu criteris oficials per començar la rúbrica, o consulteu què diu l\'Ordre d\'avaluació. Si useu una IA, que respongui amb el text oficial al davant i no de memòria: aquí podeu preparar-li-ho.' }),
      el('div', { class: 'tabs', role: 'tablist' },
        el('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'cri', class: tab === 'cri' ? 'on' : '', text: '1. Criteris del currículum', onclick: () => { tab = 'cri'; draw(); } }),
        el('button', { type: 'button', role: 'tab', 'aria-selected': tab === 'nor', class: tab === 'nor' ? 'on' : '', text: '2. Normes d\'avaluació', onclick: () => { tab = 'nor'; draw(); } })));
    if (tab === 'cri') { root.append(criteris(), accionsCri()); resum(); }
    else { root.append(normes()); chips(); drawRes(); }
    root.append(el('details', { class: 'bones' }, el('summary', { text: 'Com fer servir bé la IA en avaluació' }), el('ul', {},
      el('li', { text: 'Doneu-li el text oficial al davant i demaneu-li que cite d\'on ho treu. Si no ho pot citar, no us ho creieu.' }),
      el('li', { text: 'No hi escriviu noms, notes ni dades personals de l\'alumnat. L\'Ordre 28/2025 remet a la protecció de dades (art. 21.4 i 25.5).' }),
      el('li', { text: 'La IA proposa descriptors; el nivell d\'exigència, els pesos i la qualificació són decisió vostra i del claustre.' }),
      el('li', { text: 'Llegiu-ho tot abans d\'usar-ho amb l\'alumnat: comproveu que cada descriptor es pot observar en la producció.' }))));
  }
  draw();
})();
