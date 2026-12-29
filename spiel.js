// Übungsspiel Deutsch. Aufgaben: themen/*.js (erzeugt von _skript/bauen.js), Texte: sprachen/*.js, Codenamen: kinder.js
(() => {
'use strict';
const app = document.getElementById('app'), $ = (s, r = app) => r.querySelector(s), $$ = (s, r = app) => [...r.querySelectorAll(s)];
const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1)), pick = a => a[R(0, a.length - 1)];
const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = PRUEF.esc, bild = (b, k = '') => `<img class="${k}" src="img/${b}.png" alt="" draggable="false">`;
const LS = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };

// ---------- Zahlen als Wort ----------
const E = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const Z = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const zahl = n => n < 20 ? E[n] : (n % 10 ? (n % 10 === 1 ? 'ein' : E[n % 10]) + 'und' : '') + Z[Math.floor(n / 10)];
const euroWort = c => { const e = Math.floor(c / 100), r = c % 100; return (e === 1 ? 'ein' : zahl(e)) + ' Euro' + (r ? ' ' + zahl(r) : ''); };
const euro = c => (c / 100).toFixed(2).replace('.', ',') + ' €';

// ---------- Zustand ----------
let KIND, CODE, TH, UE, TXT, DE, D, G = null, uhr = 0, letzte = Date.now(), stimme = null, speicherOk = true;
const T = (k, p) => fuell(TXT[k] ?? DE[k] ?? k, p && TXT.dir ? Object.fromEntries(Object.entries(p).map(([a, b]) => [a, `<bdi>${b ?? ''}</bdi>`])) : p); // von rechts nach links: Eingesetztes abgrenzen
const fuell = (s, p) => p ? String(s).replace(/\{(\w+)\}/g, (_, k) => p[k] ?? '') : s;
const ue = s => UE[s] || '';                         // Übersetzung eines deutschen Satzes
const zweit = () => TXT !== DE;                       // Oberfläche nicht deutsch?
const auf = (k, p) => `<p class="auf"><b lang="de">${fuell(DE[k], p)}</b>${zweit() ? `<span>${T(k, p)}</span>` : ''}</p>`;
const knopf = (id, k, art = '') => `<button type="button" id="${id}" class="${art}"><b lang="de">${DE[k]}</b>${zweit() ? `<small>${T(k)}</small>` : ''}</button>`;
const leer = () => ({ stufe: KIND.stufe, st: {}, w: {}, saetze: [], frei: [], n: 0, erst: 0, zeit: 0, rekord: 0, bon: [] });
const KEY = () => `du_${CODE}_${TH.id}`;
const sichern = () => { const j = Date.now(); D.zeit += Math.min(120, (j - letzte) / 1000); letzte = j; speicherOk = LS.set(KEY(), JSON.stringify(D)); };
const punkte = () => Object.values(D.st).reduce((a, s) => a + s.p, 0);

// ---------- Vorlesen (nur auf Knopfdruck, nur wenn es eine deutsche Stimme gibt) ----------
const stimmen = () => { try { const v = speechSynthesis.getVoices(); stimme = v.find(x => /^de[-_]AT/i.test(x.lang)) || v.find(x => /^de/i.test(x.lang)) || null; } catch (e) { stimme = null; } document.body.classList.toggle('stimme', !!stimme); };
const sag = t => { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'de-DE'; u.rate = .85; if (stimme) u.voice = stimme; speechSynthesis.speak(u); } catch (e) { /* ohne Ton weiter */ } };
const hoer = t => `<button type="button" class="hoer" data-sag="${esc(t)}" aria-label="Anhören: ${esc(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9c1.500 1.500 1.500 4.500 0 6M18.500 6.500c3 3 3 8 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-sag]'); if (b) { e.stopPropagation(); sag(b.dataset.sag); } }, true);

// ---------- Laden ----------
const lade = async u => { try { await lade1(u); } catch (e) { await new Promise(r => setTimeout(r, 1200)); await lade1(u); } }; // zweiter Versuch bei schlechtem WLAN
const lade1 = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(new Error(u)); document.head.append(s); });
async function los() {
  if (!window.KINDER) await lade('kinder.js?t=' + Date.now());
  CODE = decodeURIComponent(location.hash.slice(1)).toLowerCase() || LS.get('du_code') || '';
  KIND = KINDER.kinder[CODE]; const v = '?v=' + KINDER.fassung;
  if (!window.TEXTE?.de) await lade('sprachen/de.js' + v);
  DE = TXT = TEXTE.de;
  if (!KIND) return eingang(CODE);
  LS.set('du_code', CODE);
  const ui = KIND.oberflaeche || KIND.sprache;
  if (!TEXTE[ui]) await lade(`sprachen/${ui}.js${v}`);
  TXT = TEXTE[ui]; document.documentElement.lang = TXT.lang || ui; document.body.classList.toggle('rtl', TXT.dir === 'rtl'); document.body.classList.toggle('fremd', /^(ar|th|zh)$/.test(ui));
  if (KIND.themen.length === 1) return thema(KIND.themen[0]);
  themen();
}
function eingang(falsch) {
  document.title = 'Deutsch üben';
  app.innerHTML = `<form class="eingang"><h1>Deutsch üben</h1><label for="c">${DE.code_frage}</label><input id="c" type="text" autocomplete="off" spellcheck="false" autofocus>${falsch ? `<p role="alert">${DE.code_falsch}</p>` : ''}<button class="haupt">${DE.los}</button></form>`;
  $('form').onsubmit = e => { e.preventDefault(); location.hash = $('#c').value.trim().toLowerCase(); };
}
async function themeLaden(id) { const v = '?v=' + KINDER.fassung; if (!window.THEMEN?.[id]) await lade(`themen/${id}.js${v}`); const u = id + '.' + KIND.sprache; if (!window.UEBERSETZUNG?.[u]) await lade(`themen/${u}.js${v}`); }
async function themen() {
  for (const t of KIND.themen) await themeLaden(t);
  app.innerHTML = `<div class="eingang"><h1>${T('hallo', { x: KIND.tier })}</h1>${KIND.themen.map(t => `<button data-t="${t}" class="haupt"><b lang="de">${THEMEN[t].titel}</b><small>${zweit() ? UEBERSETZUNG[t + '.' + KIND.sprache][THEMEN[t].titel] : ''}${LS.get(`du_${CODE}_${t}`) ? '' : ' (' + T('neu') + ')'}</small></button>`).join('')}</div>`;
  $$('[data-t]').forEach(b => b.onclick = () => thema(b.dataset.t));
}
async function thema(id) {
  await themeLaden(id); TH = THEMEN[id]; UE = UEBERSETZUNG[id + '.' + KIND.sprache]; document.title = TH.titel;
  try { D = { ...leer(), ...JSON.parse(LS.get(KEY()) || '{}') }; } catch (e) { D = leer(); }
  letzte = Date.now(); sichern(); laden();
}

// ---------- Rahmen: links das Geschäft, rechts der Kassenzettel ----------
const figur = (k = '') => `<span class="figur ${k}">${bild(KIND.bild, 'tier')}${bild('1F6D2', 'karren')}</span>`;
function rahmen(innen) { app.innerHTML = `<div class="blatt"><main>${innen}</main><aside aria-label="${DE.bon}"></aside></div>`; zeigBon(); scrollTo(0, 0); }
function zeigBon(neu) {
  const a = $('aside'); if (!a) return; const d = new Date();
  a.innerHTML = `<div class="bon"><h2><span lang="de">${DE.bon}</span>${zweit() ? `<small>${T('bon')}</small>` : ''}</h2><p class="mitte">${KIND.tier}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}</p>
  <ol lang="de">${D.bon.slice(-13).map((z, i, l) => `<li class="${z.k}${neu && i === l.length - 1 ? ' neu' : ''}"><span>${esc(z.t)}</span>${z.k === 'kopf' ? '' : `<i>${z.e ? '✓' : '○'}</i>`}</li>`).join('') || `<li class="leer" lang="${document.documentElement.lang}">${T('bon_leer')}</li>`}</ol>
  <p class="summe"><span>${T('punkte')}</span><b>${punkte()} / ${TH.stationen.length * 3}</b></p><button type="button" id="lehrer">${T('bon_lehrer')}</button></div>`;
  $('#lehrer').onclick = bericht;
}
const drucke = (t, e, k = '') => { if (k === 'kopf' && D.bon.at(-1)?.k === 'kopf') D.bon.pop(); D.bon.push({ t, e: e ? 1 : 0, k }); D.bon = D.bon.slice(-60); sichern(); zeigBon(true); };

// ---------- Geschäft (Übersicht) ----------
const SZENE = {
  regal: () => `<span class="bretter">${TH.woerter.slice(0, 8).map(w => bild(w.b)).join('')}</span>`,
  band: () => `<span class="tueten"><i>der</i><i>die</i><i>das</i></span>`,
  zettel: () => `<span class="papier">Brot<br>Butter<br>K&auml;__</span>`,
  einen: () => `<span class="sprech">Ich kaufe einen ${bild('1F9C3')}</span>`,
  kassa: () => `<span class="muenzen"><i class="m2">2 €</i><i class="m1">1 €</i><i class="c">50</i></span>`,
  chat: () => `<span class="sprech">Was isst du gern?</span><span class="sprech ich">Ich esse …</span>`,
};
function laden() {
  clearInterval(uhr); G = null; const p = punkte(), max = TH.stationen.length * 3;
  const nx = TH.stationen.findIndex(s => !D.st[s.id]);
  rahmen(`<header class="laden">${figur()}<div class="tafel"><h1 lang="de">${TH.titel}</h1>${zweit() ? `<p>${ue(TH.titel)}</p>` : ''}</div><div class="gruss"><h2>${T('hallo', { x: KIND.tier })}</h2><p>${nx < 0 ? T('alle_fertig') : T('geschichte')}</p></div></header>
  <div class="regale">${TH.stationen.map((s, i) => `<button type="button" class="regal ${s.id}${i === nx ? ' dran' : ''}" data-s="${i}"><span class="schild"><b lang="de">${s.de}</b>${zweit() && ue(s.de) !== s.de ? `<small>${ue(s.de)}</small>` : ''}</span><span class="szene" lang="de" aria-hidden="true">${SZENE[s.id]()}</span><span class="marken" aria-label="${D.st[s.id]?.p || 0} / 3">${[1, 2, 3].map(n => `<i class="${(D.st[s.id]?.p || 0) >= n ? 'an' : ''}"></i>`).join('')}</span></button>`).join('')}</div>
  <div class="theke"><fieldset><legend>${T('schwer')}</legend>${[1, 2, 3].map(n => `<label><input type="radio" name="st" value="${n}" ${D.stufe === n ? 'checked' : ''}><span>${T('st' + n)}</span></label>`).join('')}</fieldset>
  ${KIND.themen.length > 1 ? knopf('themen', 'themen') : ''}${knopf('worte', 'worte')}<button type="button" id="schnell" ${p < 6 ? 'disabled' : ''}><b lang="de">${DE.schnell}</b><small>${p < 6 ? T('schnell_zu') : D.rekord ? T('rekord', { x: D.rekord }) : T('schnell')}</small></button></div>${speicherOk ? '' : `<p class="meldung">${T('speicher')}</p>`}<p class="quelle" lang="de">Bilder: <a href="https://openmoji.org" target="_blank" rel="noopener">OpenMoji</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></p>`);
  $$('[data-s]').forEach(b => b.onclick = () => station(+b.dataset.s));
  $$('[name=st]').forEach(r => r.onchange = () => { D.stufe = +r.value; sichern(); });
  if ($('#themen')) $('#themen').onclick = themen; $('#worte').onclick = worte; $('#schnell').onclick = schnell;
}

// ---------- Aufgaben zusammenstellen ----------
const voll = w => w.a + ' ' + w.w, kraft = w => { const x = D.w[voll(w)]; return x ? x.r - x.f : 0; };
const akk = w => ({ der: 'einen ', die: 'eine ', das: 'ein ' })[w.a] + w.w;
const wahl = (n, l = TH.woerter) => mix(l.filter(w => D.stufe > 1 || w.leicht)).sort((a, b) => kraft(a) - kraft(b)).slice(0, n);
const W = (w, x = {}) => ({ t: 'wort', w, loes: [voll(w)], ...x });
const BAU = {
  regal(s) { const l = mix(wahl(8)), f = mix(l).slice(0, [6, 7, 8][s - 1]); return [...f.map((w, i) => ({ t: 'korb', w, l, weg: f.slice(0, i) })), ...mix(f).slice(0, [4, 4, 5][s - 1]).map(w => W(w))]; },
  band(s) { const l = wahl([8, 10, 12][s - 1]); return [...l.map(w => ({ t: 'band', w })), ...mix(l).slice(0, 4).map(w => W(w))]; },
  zettel(s) { return [{ t: 'lesen' }, { t: 'zettel' }, ...TH.rf.map(([q, r]) => ({ t: 'rf', q, r })), ...mix(TH.plural).slice(0, [3, 4, 5][s - 1]).map(p => { const w = TH.woerter.find(x => x.pl === p); return { t: 'mehrzahl', w, loes: [p, 'drei ' + p] }; })]; },
  einen(s) { const l = mix(TH.einen.map(n => TH.woerter.find(w => w.w === n))), bunt = [...['der', 'die', 'das'].map(a => l.find(w => w.a === a)), ...l.filter(w => w.a === 'der').slice(1, 3)], rest = l.filter(w => !bunt.includes(w)), o = mix(TH.ordnen);
    return [...mix(bunt).slice(0, [5, 4, 3][s - 1]).map(w => ({ t: 'einen', w })), ...[...bunt.slice(0, 1), ...rest].slice(0, 4).map(w => ({ t: 'einenschreib', w, loes: [akk(w)] })), ...o.slice(0, 2).map(q => ({ t: 'ordnen', q })),
      ...rest.slice(4, 4 + [1, 2, 2][s - 1]).map(w => ({ t: 'satz', w, loes: [`Ich kaufe ${akk(w)}.`] })), ...(s === 3 ? o.slice(2, 4).map(q => ({ t: 'satz', q, loes: [q] })) : [])]; },
  kassa(s) { const z = mix(TH.zahlen[s]).slice(0, 3).map(e => ({ t: 'zahlen', c: Math.round(e * 100) })), a = TH.antworten.map(([f, r, x]) => ({ t: 'dialog', f, r, x })), f = TH.fragen.map(([f, r, x]) => ({ t: 'dialog', f, r, x, um: 1 }));
    return [a[0], a[1], z[0], ...(s > 1 ? [f[0]] : []), z[1], a[2], a[3], ...(s > 1 ? [f[1]] : []), z[2], ...mix(a.slice(0, 4)).slice(0, [2, 2, 3][s - 1]).map(d => ({ t: 'antwort', f: d.f, loes: [d.r] }))]; },
  chat(s) { return [...TH.chat.filter(c => s >= (c.ab || 1)).map(c => ({ t: 'chat', c })), { t: 'heft' }]; },
};
function station(i) { const s = TH.stationen[i]; drucke(s.de, 0, 'kopf'); G = { i: 0, st: s, nr: i, q: BAU[s.id](D.stufe), ok: 0, tot: 0, v: 0, fehl: [], chat: [], meine: [] }; zeig(); }
function ueben(l) { G = { i: 0, st: { id: 'ueben', de: DE.worte }, nr: -1, q: mix(l).map(w => W(w)), ok: 0, tot: 0, fehl: [], chat: [], meine: [] }; zeig(); }

// ---------- eine Aufgabe zeigen ----------
function zeig() {
  const t = G.q[G.i]; if (!t) return ende();
  Object.assign(G, { v: 0, weich: 0, tipp: 0, fertig: 0, ab: 0, dia: 0 });
  rahmen(`<div class="weg"><button type="button" id="zurueck">${T('b_zurueck')}</button><h2 lang="de">${G.st.de}</h2><div class="spur" role="progressbar" aria-valuemin="0" aria-valuemax="${G.q.length}" aria-valuenow="${G.i}"><i style="width:${G.i / G.q.length * 100}%"></i>${figur('klein')}</div></div><section class="aufgabe"><div id="arb"></div><div id="fb" role="status"></div><div id="kn" class="knoepfe"></div></section>`);
  $('.spur .figur').style.left = `calc(${G.i / G.q.length * 100}% - 27px)`;
  $('#zurueck').onclick = laden; ZEIG[t.t](t); }
const fb = (art, h) => { const f = $('#fb'); f.className = art; f.innerHTML = h; };
function richtig(t, { zeile, k = '', stumm } = {}) {
  const erst = !G.v && !G.tipp && !t.wdh; G.fertig = 1; G.tot++; D.n++; if (erst) { G.ok++; D.erst++; }
  if (t.w) { const x = D.w[voll(t.w)] = D.w[voll(t.w)] || { r: 0, f: 0 }; if (erst) x.r++; else if (G.v) x.f++; }
  sichern(); if (zeile) drucke(zeile, erst, k); if (!stumm) fb('gut', `<b>${pick(T('lob'))}</b> ${zeile ? `<span class="loes" lang="de">${esc(zeile)}</span>${hoer(zeile)}` : ''}`);
  weiterKnopf();
}
function merkFehler(t) { if (t.w) { const x = D.w[voll(t.w)] = D.w[voll(t.w)] || { r: 0, f: 0 }; x.f++; if (!G.fehl.includes(t.w)) G.fehl.push(t.w); } if (!t.wdh && G.nr >= 0) G.q.push({ ...t, wdh: 1, weg: undefined }); }
function daneben(t, loes, warum = '') { // Lösung zeigen, Aufgabe kommt später noch einmal
  G.fertig = 1; G.tot++; D.n++; merkFehler(t); sichern();
  fb('schlecht', `${warum ? warum + '<br>' : ''}${T('f_loesung')} <span class="loes" lang="de">${esc(loes)}</span>${hoer(loes)}${t.wdh ? '' : `<br><small>${T('f_spaeter')}</small>`}`); weiterKnopf();
}
function weiterKnopf() { $('#kn').innerHTML = knopf('weiter', 'b_weiter', 'haupt'); const w = $('#weiter'); w.onclick = () => { G.i++; zeig(); }; w.focus({ preventScroll: true }); w.scrollIntoView({ block: 'nearest' }); }

// ---------- „der Zwiebel“: in Österreich üblich, darum einmal je Aufgabe ein Hinweis statt eines Fehlers ----------
const dialekt = (u, gut, merk = G) => {
  let x = '', y = ''; if (merk.dia) return '';
  const u2 = TH.dialekt.reduce((s, n) => s.replace(new RegExp(`(^|\\s)(der|den|einen) ${n}(?![a-zäöüß])`, 'gi'), (m, vor, a) => { const r = /^e/i.test(a) ? 'eine' : 'die'; x = `${a.toLowerCase()} ${n}`; y = `${r} ${n}`; return vor + (a[0] === a[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r) + ' ' + n; }), u);
  if (!x || !gut(u2)) return ''; merk.dia = 1; return T('f_at', { x, y });
};

// ---------- Schreibfeld ----------
const maske = (a, viel) => a.split(' ').map(w => [...w].map((c, i) => /[.,!?]/.test(c) ? c : i === 0 || (viel && i % 2 === 0) ? esc(c) : '_').join(' ')).join('&emsp;');
function feld(t, { vor = '', nach = '', zeile, breit = '', pruef, hilfe, senden } = {}) { // baut Eingabe, Tasten und Knöpfe
  $('#arb').insertAdjacentHTML('beforeend', `<div class="feld ${breit}">${vor ? `<span lang="de">${vor}</span>` : ''}<input type="text" id="ein" lang="de" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" writingsuggestions="false" aria-label="${DE.a_antwort}">${nach ? `<span lang="de">${nach}</span>` : ''}</div><div class="tasten" lang="de">${[...'äöüßÄÖÜ'].map(c => `<button type="button" tabindex="-1">${c}</button>`).join('')}</div>`);
  $('#kn').innerHTML = knopf('ok', senden ? 'b_senden' : 'b_pruef', 'haupt') + knopf('hilfe', 'b_hilfe');
  const e = $('#ein'); e.focus({ preventScroll: true });
  e.onkeydown = x => { if (x.key === 'Enter' && !x.isComposing) { x.preventDefault(); if (!x.repeat) $('#ok')?.click(); } };
  $$('.tasten button').forEach(b => b.onclick = () => { e.setRangeText(b.textContent, e.selectionStart, e.selectionEnd, 'end'); e.focus(); });
  $('#hilfe').onclick = hilfe || (() => { G.tipp++; fb('tipp', `${T('f_hilfe')} <span class="diff" lang="de">${maske(t.loes[0], G.tipp > 1)}</span>`); e.focus(); });
  $('#ok').onclick = pruef || (() => {
    const u = e.value, r = PRUEF.wort(u, t.loes);
    if (G.ab) { if (r.ok) { G.fertig = 1; drucke(zeile || t.loes[0], 0); return void (G.i++, zeig()); } fb('schlecht', `${r.code === 'leer' ? T('f_ab') : T(r.code, r.p)}<br>${T('f_loesung')} <span class="loes" lang="de">${esc(t.loes[0])}</span>${hoer(t.loes[0])}`); e.select(); return; }
    if (r.code === 'leer') return fb('tipp', T('leer'));
    if (r.ok) { e.disabled = true; return richtig(t, { zeile: zeile || t.loes[0] }); }
    const h = dialekt(PRUEF.norm(u), z => PRUEF.wort(z, t.loes).ok); if (h) { fb('tipp', h); return e.focus(); }
    if (t.t === 'mehrzahl' && PRUEF.norm(u).toLowerCase() === t.w.w.toLowerCase()) r.code = 'einzahl';
    if (r.weich && G.weich < 3) G.weich++; else G.v++;
    if (G.v > 2) { // abschreiben statt weiterraten
      G.ab = 1; G.tot++; D.n++; merkFehler(t); sichern(); e.value = '';
      fb('schlecht', `${T('f_loesung')} <span class="loes" lang="de">${esc(t.loes[0])}</span>${hoer(t.loes[0])}<br>${T('f_ab')}`); $('#hilfe')?.remove(); $('#nochmal')?.remove(); return e.focus();
    }
    fb('schlecht', T(r.code, r.p) + (G.v > 1 ? `<br>${T('f_hilfe')} <span class="diff" lang="de">${maske(t.loes[0], true)}</span>` : '')); e.focus();
  });
  return e;
}
function merken(t, zeigen, danach) { // Stufe 1: ansehen, merken, verdeckt schreiben
  $('#arb').innerHTML = auf('a_merk') + zeigen(true); $('#kn').innerHTML = knopf('gemerkt', 'b_gemerkt', 'haupt'); fb('', '');
  $('#gemerkt').onclick = () => { danach(); $('#kn').insertAdjacentHTML('beforeend', knopf('nochmal', 'b_zeig')); $('#nochmal').onclick = () => merken(t, zeigen, danach); };
  $('#gemerkt').focus({ preventScroll: true });
}

// ---------- Aufgabentypen ----------
const ware = (w, zusatz = '') => `<div class="ware">${bild(w.b)}<span>${ue(voll(w))}</span>${zusatz}</div>`;
const blase = (b, de, tr) => `<div class="blase">${bild(b)}<p><span lang="de">${de}</span>${hoer(de.replace(/<[^>]+>/g, ''))}${tr ? `<small>${tr}</small>` : ''}</p></div>`;
const optionen = (l, f, k = '') => { $('#arb').insertAdjacentHTML('beforeend', `<div class="wahl ${k}">${l.map((o, i) => `<button type="button" data-o="${i}" lang="de">${o}</button>`).join('')}</div>`); $$('[data-o]').forEach(b => b.onclick = () => { if (!G.fertig) f(l[+b.dataset.o], b); }); };
const regelTafel = () => `<table class="regeltafel" lang="de"><tr><td>der Saft</td><td>Ich kaufe <b>einen</b> Saft.</td></tr><tr><td>die Pizza</td><td>Ich kaufe <b>eine</b> Pizza.</td></tr><tr><td>das Brot</td><td>Ich kaufe <b>ein</b> Brot.</td></tr></table>`;
const ZEIG = {
  korb(t) {
    const l = t.l, weg = t.weg || [];
    $('#arb').innerHTML = auf('a_korb') + `<p class="gross" lang="de">${voll(t.w)} ${hoer(voll(t.w))}</p><div class="auslage">${l.map((w, i) => weg.includes(w) ? '<span class="luecke"></span>' : `<button type="button" data-w="${i}" aria-label="${i + 1}">${bild(w.b)}</button>`).join('')}</div>`;
    $$('[data-w]').forEach(b => b.onclick = () => { if (G.fertig) return; const w = l[+b.dataset.w];
      if (w === t.w) { b.classList.add('gut'); return richtig(t, { zeile: null }); }
      b.classList.add('schlecht'); b.disabled = true; G.v++; if (G.v > 1) { $$('[data-w]').forEach(x => { if (l[+x.dataset.w] === t.w) x.classList.add('gut'); }); return daneben(t, voll(t.w), `${ue(voll(t.w))} =`); }
      fb('schlecht', T('f_heisst', { x: voll(w), y: ue(voll(w)) + (TXT.punkt ?? '.') })); });
  },
  wort(t) {
    const s = D.stufe, los2 = () => { $('#arb').innerHTML = auf('a_schreib') + ware(t.w, s === 2 ? `<span class="maske" lang="de">${maske(t.w.w)}</span>` : ''); feld(t); fb('', ''); };
    s === 1 ? merken(t, () => `${ware(t.w)}<p class="gross" lang="de">${voll(t.w)} ${hoer(voll(t.w))}</p>`, los2) : los2();
  },
  band(t) {
    $('#arb').innerHTML = auf('a_band') + `<div class="laufband"><div class="stueck">${bild(t.w.b)}<b lang="de">${t.w.w}</b></div></div>`;
    optionen(['der', 'die', 'das'], (a, b) => { if (a === t.w.a) { b.classList.add('gut'); $('.stueck').classList.add('weg'); return richtig(t, { zeile: voll(t.w), k: 'klein' }); } const d = dialekt(a + ' ' + t.w.w, z => z === voll(t.w)); if (d) { b.disabled = true; return fb('tipp', d); } b.classList.add('schlecht'); b.disabled = true; G.v++; if (G.v > 1) return daneben(t, voll(t.w)); fb('schlecht', T('f_artfalsch', { x: a })); }, 'tueten');
  },
  lesen() {
    $('#arb').innerHTML = auf('a_lies') + `<h3 lang="de">${TH.text.titel} ${hoer(TH.text.s.join(' '))}</h3><ul class="text">${TH.text.s.map(x => `<li><button type="button" lang="de">${x}</button><span ${D.stufe > 1 ? 'hidden' : ''}>${ue(x)}</span></li>`).join('')}</ul>`;
    $$('.text button').forEach(b => b.onclick = () => { const s = b.nextElementSibling; s.hidden = !s.hidden; }); weiterKnopf();
  },
  zettel(t) {
    const offen = [...TH.text.zettel]; let fehler = 0;
    $('#arb').innerHTML = auf('a_zettel') + `<div class="zwei"><ul class="text klein" lang="de">${TH.text.s.map(x => `<li>${x}</li>`).join('')}</ul><div class="liste" lang="de"><h3>Einkaufszettel</h3><ol id="lz"></ol></div></div>`;
    t.loes = [offen[0]];
    const e = feld(t, { pruef: () => {
      const u = PRUEF.norm(e.value).replace(/[.!?]+$/, '').replace(/^(der|die|das|den|ein|eine|einen)\s+/i, ''); if (!u) return fb('tipp', T('leer'));
      if (offen.includes(u)) { offen.splice(offen.indexOf(u), 1); $('#lz').insertAdjacentHTML('beforeend', `<li>${esc(u)}</li>`); drucke(u, !G.tipp && !fehler); fehler = 0; e.value = ''; fb('', ''); if (!offen.length) { $('.feld').remove(); $('.tasten').remove(); return richtig(t); } t.loes = [offen[0]]; return e.focus(); }
      if (TH.text.zettel.includes(u)) return fb('tipp', T('f_schon'));
      const r = PRUEF.wort(u, offen); fehler++; if (!r.weich) G.v++; fb('schlecht', r.code === 'f_nein' ? T('f_text') : T(r.code, r.p)); e.focus();
    } });
  },
  rf(t) {
    $('#arb').innerHTML = auf('a_rf') + `<ul class="text klein" lang="de">${TH.text.s.map(x => `<li>${x}</li>`).join('')}</ul><p class="gross" lang="de">${t.q} ${hoer(t.q)}</p>${D.stufe === 1 ? `<p class="uebers">${ue(t.q)}</p>` : ''}`;
    optionen([DE.richtig, DE.falsch], (o, b) => { const r = (o === DE.richtig) === t.r; b.classList.add(r ? 'gut' : 'schlecht'); if (r) return richtig(t); G.v++; G.fertig = 1; G.tot++; D.n++; sichern(); fb('schlecht', `${T('f_text')}<br>${ue(t.q)} = ${T(t.r ? 'richtig' : 'falsch')}`); weiterKnopf(); }, 'zweier');
    if (zweit()) $$('.wahl button').forEach((b, i) => b.insertAdjacentHTML('beforeend', `<small>${T(i ? 'falsch' : 'richtig')}</small>`));
  },
  mehrzahl(t) {
    $('#arb').innerHTML = auf('a_mehrzahl') + `<div class="mehrzahl"><span>${bild(t.w.b)}<b lang="de">${t.w.a === 'die' ? 'eine' : 'ein'} ${t.w.w}</b></span><span>${bild(t.w.b).repeat(3)}</span></div>${D.stufe === 1 ? `<p class="karten" lang="de">${mix(TH.plural).map(p => `<i>${p}</i>`).join('')}</p>` : ''}`;
    feld(t, { vor: 'drei', zeile: 'drei ' + t.loes[0] });
  },
  einen(t) {
    $('#arb').innerHTML = auf('a_einen') + ware(t.w, `<b lang="de">${voll(t.w)}</b>`) + `<p class="gross" lang="de">Ich kaufe <u class="strich"></u> ${t.w.w}.</p>` + (D.stufe === 1 ? regelTafel() : '');
    optionen(['einen', 'eine', 'ein'], (o, b) => { if (o + ' ' + t.w.w === akk(t.w)) { b.classList.add('gut'); return richtig(t, { zeile: `Ich kaufe ${akk(t.w)}.`, k: 'klein' }); } const d = dialekt(o + ' ' + t.w.w, z => z === akk(t.w)); if (d) { b.disabled = true; return fb('tipp', d); } b.classList.add('schlecht'); b.disabled = true; G.v++; const h = T('artikelregel', { a: t.w.a, n: t.w.w }); if (G.v > 1) return daneben(t, `Ich kaufe ${akk(t.w)}.`, h); fb('schlecht', h); }, 'dreier');
  },
  einenschreib(t) { $('#arb').innerHTML = auf('a_einenschreib') + ware(t.w, D.stufe < 3 ? `<b lang="de">${voll(t.w)}</b>` : '') + (D.stufe === 1 ? regelTafel() : ''); feld(t, { vor: 'Ich kaufe', nach: '.', zeile: `Ich kaufe ${t.loes[0]}.` }); },
  satz(t) { $('#arb').innerHTML = auf('a_satz') + (t.w ? `<div class="ware">${bild(t.w.b)}<span>${ue('Ich kaufe …')} (${ue(voll(t.w))})</span></div>` : `<p class="gross">${ue(t.q)}</p>`); feld(t, { breit: 'lang' }); },
  ordnen(t) {
    const ende = t.q.slice(-1), w = t.q.slice(0, -1).split(' '); let pool; do pool = mix(w.map((x, i) => ({ x, i }))); while (w.length > 2 && pool.map(p => p.x).join(' ') === w.join(' ')); let reihe = [];
    const male = () => { $('#arb').innerHTML = auf('a_ordnen') + `<p class="uebers">${ue(t.q)}</p><div class="reihe" lang="de">${reihe.map((p, i) => `<button type="button" data-a="${i}">${p.x}</button>`).join('')}<b>${ende}</b></div><div class="vorrat" lang="de">${pool.map((p, i) => reihe.includes(p) ? '' : `<button type="button" data-b="${i}">${p.x}</button>`).join('')}</div>`;
      $$('[data-a]').forEach(b => b.onclick = () => { if (!G.fertig) { reihe.splice(+b.dataset.a, 1); male(); } }); $$('[data-b]').forEach(b => b.onclick = () => { if (!G.fertig) { reihe.push(pool[+b.dataset.b]); male(); } }); };
    male(); $('#kn').innerHTML = knopf('ok', 'b_pruef', 'haupt');
    $('#ok').onclick = () => { if (reihe.length < w.length) return fb('tipp', T('f_alle')); if (reihe.map(p => p.x).join(' ') === w.join(' ')) return richtig(t, { zeile: t.q }); G.v++; if (G.v > 2) return daneben(t, t.q); let k = 0; while (reihe[k].x === w[k]) k++; reihe = reihe.slice(0, k); male(); fb('schlecht', k ? T('f_ordnen', { n: k }) : T('f_ordnen0')); };
  },
  dialog(t) {
    $('#arb').innerHTML = auf(t.um ? 'a_frage' : 'a_dialog') + blase('1F469', t.f, D.stufe < 3 ? ue(t.f) : '');
    optionen(mix([t.r, ...t.x]), (o, b) => { if (o === t.r) { b.classList.add('gut'); return richtig(t, { zeile: t.r, k: 'klein' }); } b.classList.add('schlecht'); b.disabled = true; G.v++; const h = T('f_heisst', { x: o, y: ue(o) }); if (G.v > 1) return daneben(t, t.r, h); fb('schlecht', h); }, 'saetze');
  },
  antwort(t) {
    const kopf = blase('1F469', t.f, ue(t.f)), los2 = () => { $('#arb').innerHTML = auf('a_antwort') + kopf + `<p class="uebers">${ue(t.loes[0])}</p>`; feld(t, { breit: 'lang' }); fb('', ''); };
    D.stufe === 1 ? merken(t, () => kopf + `<p class="gross" lang="de">${t.loes[0]} ${hoer(t.loes[0])}</p><p class="uebers">${ue(t.loes[0])}</p>`, los2) : los2();
  },
  zahlen(t) {
    const geld = [...(D.stufe > 2 ? [1000] : []), 500, 200, 100, ...(D.stufe > 1 ? [50, 20, 10] : [])]; let l = [];
    const st = (c, d) => `<button type="button" class="${c >= 500 ? 'schein s' + c / 100 : 'muenze ' + (c >= 100 ? 'm' + c / 100 : 'c c' + c)}" ${d}>${c >= 100 ? c / 100 + ' €' : c}</button>`;
    const satz = `Das macht ${euroWort(t.c)}, bitte.`;
    const male = () => { $('#arb').innerHTML = auf('a_zahlen') + blase('1F469', satz, G.v > 1 ? T('f_dasist', { x: euro(t.c) }) : '') + `<div class="schale" aria-label="Geldschale">${l.map((c, i) => st(c, `data-a="${i}"`)).join('')}</div><div class="boerse">${geld.map((c, i) => st(c, `data-b="${i}"`)).join('')}</div>`;
      $$('[data-a]').forEach(b => b.onclick = () => { if (!G.fertig) { l.splice(+b.dataset.a, 1); male(); } }); $$('[data-b]').forEach(b => b.onclick = () => { if (!G.fertig && l.length < 20) { l.push(geld[+b.dataset.b]); male(); } }); };
    male(); $('#kn').innerHTML = knopf('ok', 'b_zahlen', 'haupt');
    $('#ok').onclick = () => { const s = l.reduce((a, b) => a + b, 0); if (!s) return; if (s === t.c) return richtig(t, { zeile: euroWort(t.c), k: 'klein' }); G.v++; male(); fb('schlecht', T(s > t.c ? 'f_zuviel' : 'f_zuwenig', { x: euro(s) })); };
  },
  chat(t) {
    const c = t.c, s = D.stufe, min = s === 3 ? c.min3 || 0 : 0, ka = TH.karten[c.essen || c.art] || []; if (!t.da) { G.chat.push({ v: 'mia', t: c.f, u: ue(c.f) }); t.da = 1; }
    const verlauf = () => G.chat.slice(-3).map(m => `<div class="nachricht ${m.v}">${m.v === 'mia' ? bild(TH.freundin[1]) : ''}<p><span lang="de">${esc(m.t)}</span>${m.v === 'mia' ? hoer(m.t) : ''}${m.u ? `<small>${m.u}</small>` : ''}</p></div>`).join('');
    $('#arb').innerHTML = auf('a_chat') + `<div class="handy"><h3 lang="de">${TH.freundin[0]}</h3><div id="vl">${verlauf()}</div></div>${min ? `<p class="uebers">${T('zwei_dinge')}</p>` : ''}<div id="stuetze"></div>`;
    const stuetze = k => { $('#stuetze').innerHTML = `<p class="karten" lang="de"><b>${c.anfang}</b>${k ? ka.map(x => `<i>${x}</i>`).join('') : ''}</p>`; };
    if (s === 1) stuetze(true); else if (s === 2) stuetze(false);
    const fertig = (u, N) => { e.disabled = true; G.chat.push({ v: 'ich', t: u }); G.chat.push({ v: 'mia', t: fuell(c.r, { N }), u: ue(c.r) }); G.meine.push(u); D.saetze.push(u); D.saetze = D.saetze.slice(-30); $('#stuetze').innerHTML = ''; $('.feld').remove(); $('.tasten').remove(); $('#vl').innerHTML = verlauf(); richtig(t, { zeile: u, k: 'satz' }); };
    const e = feld(t, { breit: 'lang', senden: 1, hilfe: () => { G.tipp++; stuetze(true); e.focus(); }, pruef: () => {
      const u = PRUEF.norm(e.value), r = PRUEF.satz(u, { ...c, min }, TH.lex);
      if (r.ok) return fertig(u, r.nomen[0]?.wort || '');
      if (r.code === 's_leer') return fb('tipp', T(r.code));
      if (r.frei) { fb('tipp', T('s_unbekannt', r.p) + `<br>${knopf('lassen', 'b_lassen')}`); $('#lassen').onclick = () => { D.frei.push(r.unbekannt[0]); fertig(u, esc(r.unbekannt[0])); }; return; }
      const h = dialekt(u, z => PRUEF.satz(z, { ...c, min }, TH.lex).ok); if (h) { fb('tipp', h); return e.focus(); }
      if (/s_punkt|s_satzgross/.test(r.code) && G.weich < 3) G.weich++; else G.v++;
      if (G.v > 2) stuetze(true);
      fb('schlecht', T(r.code, r.p) + (G.v > 3 ? `<br>${T('f_loesung')} <span class="loes" lang="de">${c.anfang.replace('…', c.art === 'uhr' ? 'vier Uhr' : ka[0])}.</span>` : '')); e.focus();
    } });
  },
  heft(t) {
    $('#arb').innerHTML = auf('a_heft') + `<ol class="heft" lang="de">${G.meine.map(x => `<li>${esc(x)}</li>`).join('')}</ol>`; $('#kn').innerHTML = knopf('ok', 'b_heft', 'haupt'); $('#ok').onclick = () => { G.i++; zeig(); };
  },
};

// ---------- Ende einer Station ----------
function ende() {
  const q = G.tot ? G.ok / G.tot : 1, p = q >= .85 ? 3 : q >= .6 ? 2 : 1; let neu = 0; const g = G;
  if (g.nr >= 0) { const a = D.st[g.st.id]; D.st[g.st.id] = { p: Math.max(p, a?.p || 0), q: Math.round(q * 100), s: D.stufe }; if (q >= .85 && D.stufe < 3) neu = 1; else if (q < .5 && D.stufe > 1) neu = -1; D.stufe += neu; sichern(); }
  const alle = TH.stationen.every(s => D.st[s.id]), n = g.nr + 1 < TH.stationen.length ? g.nr + 1 : -1;
  rahmen(`<section class="aufgabe ende">${figur()}<h1>${alle && g.nr === TH.stationen.length - 1 ? T('alle_fertig') : T('fertig')}</h1>${g.nr >= 0 ? `<p class="marken gross">${[1, 2, 3].map(i => `<i class="${p >= i ? 'an' : ''}"></i>`).join('')}</p>` : ''}<p>${T('erstversuch', { a: g.ok, b: g.tot })}</p>${neu ? `<p>${T(neu > 0 ? 'stufe_hoch' : 'stufe_runter')}</p>` : ''}
  ${g.fehl.length ? `<h3>${T('nochueben')}</h3><p class="karten" lang="de">${g.fehl.map(w => `<i>${bild(w.b)}${voll(w)} ${hoer(voll(w))}</i>`).join('')}</p>` : ''}
  <div class="knoepfe">${g.nr >= 0 && n >= 0 ? knopf('naechst', 'b_naechst', 'haupt') : ''}${g.fehl.length ? knopf('uebe', 'b_ueben') : ''}${g.nr >= 0 ? knopf('noch', 'b_nochmal') : ''}${knopf('zu', 'b_zurueck')}</div></section>`);
  if ($('#naechst')) $('#naechst').onclick = () => station(n); if ($('#uebe')) $('#uebe').onclick = () => ueben(g.fehl); if ($('#noch')) $('#noch').onclick = () => station(g.nr); $('#zu').onclick = laden; ($('#naechst') || $('#zu')).focus({ preventScroll: true });
}

// ---------- Wörter, Schnellkassa, Ergebnis ----------
const seite = (k, h) => rahmen(`<div class="weg"><button type="button" id="zurueck">${T('b_zurueck')}</button><h2 lang="de">${DE[k]}</h2></div><section class="aufgabe">${h}</section>`);
function worte() { seite('worte', `<div class="worte">${TH.woerter.map(w => `<div>${bild(w.b)}<p><b lang="de">${voll(w)}</b><span>${ue(voll(w))}</span></p>${hoer(voll(w))}</div>`).join('')}</div>`); $('#zurueck').onclick = laden; }
function schnell() {
  let rest = 60, n = 0, w = null, alt = null; seite('schnell', `${auf('schnell_auf')}<div class="kasse"><b id="sek">60</b><b id="anz">0</b></div><div class="laufband"><div class="stueck" id="st"></div></div><div id="arb"></div><div id="fb" role="status"></div><div id="kn" class="knoepfe"></div>`);
  const neu = () => { do w = pick(TH.woerter); while (w === alt); alt = w; $('#st').innerHTML = bild(w.b); $('#st').classList.remove('stueck'); void $('#st').offsetWidth; $('#st').classList.add('stueck'); $('#ein').value = ''; $('#ein').focus(); };
  feld({ loes: [''] }, { pruef: () => { if (!$('#ein').value.trim()) return; const r = PRUEF.wort($('#ein').value, [w.w, voll(w)]); if (r.ok) { n++; $('#anz').textContent = n; fb('gut', `<span class="loes" lang="de">${voll(w)}</span>`); neu(); } else { const h = dialekt(PRUEF.norm($('#ein').value), z => z === voll(w), {}); fb(h ? 'tipp' : 'schlecht', h || T(r.code, r.p)); } }, hilfe: () => { fb('tipp', `<span class="loes" lang="de">${voll(w)}</span>`); neu(); } });
  $('#hilfe').innerHTML = `<b lang="de">${DE.weiter_wort}</b>${zweit() ? `<small>${T('weiter_wort')}</small>` : ''}`; $('#zurueck').onclick = laden; neu(); clearInterval(uhr);
  uhr = setInterval(() => { if (!$('#sek')) return clearInterval(uhr); $('#sek').textContent = --rest; if (rest > 0) return; clearInterval(uhr); const rek = n > D.rekord; D.rekord = Math.max(D.rekord, n); sichern(); $('.aufgabe').innerHTML = `${figur()}<h1>${T('schnell_ende', { x: n })}</h1><p>${rek ? T('schnell_neu') : T('rekord', { x: D.rekord })}</p><div class="knoepfe">${knopf('noch', 'b_nochmal', 'haupt')}</div>`; $('.aufgabe').classList.add('ende'); $('#noch').onclick = schnell; }, 1000);
}
function bericht() {
  clearInterval(uhr); const d = new Date(), schwach = TH.woerter.filter(w => kraft(w) < 0).map(voll);
  const z = `Übungsspiel „${TH.titel}“, ${KIND.tier}, ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}\nGespielt: ${Math.round(D.zeit / 60)} Minuten, Schwierigkeit jetzt: ${DE['st' + D.stufe]}\nAufgaben: ${D.n}, beim ersten Versuch richtig: ${D.erst}${D.n ? ` (${Math.round(D.erst / D.n * 100)} %)` : ''}\n\nStationen\n${TH.stationen.map(s => `- ${s.de}: ${D.st[s.id] ? `${D.st[s.id].p} von 3 Punkten, zuletzt ${D.st[s.id].q} % beim ersten Versuch (${DE['st' + D.st[s.id].s]})` : 'noch nicht gemacht'}`).join('\n')}\n\nNoch üben: ${schwach.join(', ') || 'nichts offen'}\n\nEigene Sätze\n${D.saetze.slice(-10).map(x => '- ' + x).join('\n') || '- noch keine'}${D.frei.length ? `\n\nWörter, die das Spiel nicht prüfen konnte: ${[...new Set(D.frei)].join(', ')}` : ''}`;
  seite('bon_lehrer', `<textarea id="be" lang="de" readonly rows="18"></textarea><div id="fb" role="status"></div><div class="knoepfe">${knopf('ko', 'kopieren', 'haupt')}${knopf('neu', 'alles_neu')}</div>`);
  $('#be').value = z; $('#zurueck').onclick = laden; let s = 0;
  $('#ko').onclick = () => { $('#be').select(); const no = () => fb('tipp', T('markiert')); try { navigator.clipboard.writeText(z).then(() => fb('gut', T('kopiert')), no); } catch (e) { no(); } };
  $('#neu').onclick = () => { if (!s++) return fb('tipp', T('alles_neu2')); D = leer(); sichern(); laden(); };
}

document.addEventListener('keydown', e => { if (G && !G.fertig && /^[123]$/.test(e.key) && !e.target.closest('input,textarea')) $$('.tueten [data-o], .dreier [data-o]')[+e.key - 1]?.click(); });
addEventListener('hashchange', () => location.reload());
try { speechSynthesis.onvoiceschanged = stimmen; } catch (e) { /* kein Ton */ } stimmen();
window.__spiel = { get G() { return G; }, get D() { return D; }, get TH() { return TH; }, station, akk, voll }; // zum Testen
los().catch(e => { console.error(e); app.innerHTML = '<p class="meldung">Das Spiel konnte nicht geladen werden. Bitte die Seite noch einmal laden.</p>'; });
})();
