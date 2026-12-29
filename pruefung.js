// Prüft geschriebene Wörter und eigene Sätze. Läuft im Browser und in Node (Test: _skript/test_pruefung.js).
// Gibt nur Codes zurück ({ok, code, p}), die Texte dazu stehen in sprachen/<code>.js.
(function (w) {
  'use strict';
  const klein = s => s.toLowerCase();
  const falt = s => klein(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  const platt = s => klein(s).replace(/ä|ae/g, 'a').replace(/ö|oe/g, 'o').replace(/ü|ue/g, 'u').replace(/ß/g, 'ss');
  const norm = s => String(s).normalize('NFKC').replace(/[„“”"]/g, '').replace(/\s+/g, ' ').replace(/\s+([.,!?])/g, '$1').trim();
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  function diff(u, a) {
    const n = u.length, m = a.length, L = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = u[i] === a[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0, h = '', f = 0;
    while (i < n || j < m) {
      if (i < n && j < m && u[i] === a[j]) { h += esc(u[i]); i++; j++; }
      else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { h += '<i>' + esc(u[i]) + '</i>'; i++; f++; }
      else { h += '<u>▢</u>'; j++; f++; }
    }
    return { h, f };
  }
  function abstand(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }

  // ---------- ein Wort oder ein fester Satz ----------
  // loes: Liste richtiger Antworten. mitArtikel: Antwort beginnt mit der/die/das.
  function wort(eingabe, loes) {
    const ohne = s => norm(s).replace(/[.!?]+$/, '');
    const u = ohne(eingabe), l = loes.map(ohne);
    if (!u) return { ok: false, code: 'leer' };
    if (l.includes(u)) return { ok: true };
    const a = l.find(x => falt(x) === falt(u)) || l.slice().sort((x, y) => abstand(klein(u), klein(x)) - abstand(klein(u), klein(y)))[0];
    if (klein(u) === klein(a)) {
      const zuKlein = [...a].map((c, k) => k).filter(k => a[k] !== u[k] && a[k] !== klein(a[k])); // Stellen, an denen ein Großbuchstabe fehlt
      return { ok: false, weich: true, code: zuKlein.length ? (zuKlein[0] === 0 && /^(Ich|Wir|Das|Wie|Was|Haben|Ja|Nein|Er|Sie)\b/.test(a) ? 's_satzgross' : 'f_gross') : 'f_klein' };
    }
    if (falt(u) === falt(a) || platt(u) === platt(a)) return { ok: false, weich: true, code: 'f_umlaut' };
    if (klein(u.replace(/,/g, '')) === klein(a.replace(/,/g, ''))) return { ok: false, weich: true, code: 'f_beistrich' };
    if (u.replace(/ /g, '') === a.replace(/ /g, '')) return { ok: false, weich: true, code: 'f_leer' };
    const A = a.split(' '), U = u.split(' ');
    if (/^(der|die|das|einen|eine|ein)$/.test(A[0])) {
      const rest = A.slice(1).join(' ');
      const best = /^(der|die|das)$/.test(A[0]);
      if (falt(u) === falt(rest)) return { ok: false, weich: true, code: best ? 'f_artfehlt' : 'f_einfehlt' };
      if (/^(der|die|das|den|ein|eine|einen)$/i.test(U[0]) && falt(U.slice(1).join(' ')) === falt(rest)) return { ok: false, code: 'f_artfalsch', p: { x: esc(U[0]) } };
    }
    const d = diff(u, a);
    if (d.f <= Math.max(2, a.length * 0.35)) return { ok: false, code: 'f_nah', p: { d: d.h } };
    return { ok: false, code: 'f_nein' };
  }

  // ---------- eigene Sätze ----------
  const VERB = {
    kaufen: ['kaufe', 'kaufen', 'kaufst', 'kauft'], brauchen: ['brauche', 'brauchen', 'brauchst', 'braucht'],
    nehmen: ['nehme', 'nehmen', 'nimmst', 'nimmt'], möchten: ['möchte', 'möchten', 'möchtest'], holen: ['hole', 'holen', 'holst', 'holt'],
    essen: ['esse', 'essen', 'isst', 'esst'], trinken: ['trinke', 'trinken', 'trinkst', 'trinkt'], mögen: ['mag', 'mögen', 'magst', 'mögt'],
    kommen: ['komme', 'kommen', 'kommst', 'kommt'],
  };
  const FORM = {}; for (const [v, f] of Object.entries(VERB)) f.forEach((x, i) => { FORM[x] = { v, i }; });
  const ZAHL = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf'];
  const ZAHL24 = ZAHL.concat(['dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig', 'vierundzwanzig']);
  const ADV = new Set(['heute', 'morgen', 'noch', 'auch', 'gern', 'gerne', 'bitte', 'immer', 'sehr', 'nur', 'dann', 'jetzt', 'oft', 'am', 'liebsten', 'später', 'dort', 'hier', 'zuerst', 'wieder', 'ja', 'hallo', 'mia', 'danke']);
  const VORNE = new Set(['heute', 'morgen', 'dann', 'jetzt', 'zuerst', 'dort', 'hier', 'später']);
  const PRAEP = new Set(['im', 'in', 'für', 'zum', 'zur', 'mit', 'beim', 'bei', 'vom', 'von', 'aus', 'auf', 'nach', 'ohne']);
  const MENGE = { Kilo: 'das', Flasche: 'die', Flaschen: 'pl', Packung: 'die', Packungen: 'pl', Liter: 'der', Becher: 'der', Dose: 'die', Dosen: 'pl', Tafel: 'die', Tafeln: 'pl', Glas: 'das', Stück: 'das' };
  const EIN = { der: 'einen', die: 'eine', das: 'ein' }, DEF = { der: 'den', die: 'die', das: 'das' };
  const stamm = d => (/^(kein|mein|dein|unser)/.exec(d) || [])[1];

  // lex: [{a:'der'|'die'|'das'|'der/das', w:'Apfel', pl:'Äpfel'|null, z:zählbar, t:'essen'|'trinken'|''}]
  function satz(eingabe, soll, lex) {
    const roh = norm(eingabe);
    if (!roh) return { ok: false, code: 's_leer' };
    const tok = roh.replace(/[.!?]+/g, ' ').replace(/,/g, ' , ').split(' ').filter(Boolean);
    const low = tok.map(klein), anfang = soll.anfang;
    const erlaubt = soll.verben;
    // Verb
    let vi = low.findIndex(t => FORM[t] && erlaubt.includes(FORM[t].v));
    if (vi < 0) {
      const formen = erlaubt.flatMap(v => VERB[v].slice(0, 2));
      for (let i = 0; i < low.length && vi < 0; i++) if (low[i].length > 3) {
        const f = formen.find(x => x !== low[i] && (platt(x) === platt(low[i]) || abstand(x, low[i]) === 1));
        if (f) return { ok: false, code: 'f_nah', p: { d: diff(low[i], f).h } };
      }
      return { ok: false, code: 's_verb', p: { x: anfang } };
    }
    // Wer?
    let si = -1;
    if (/^(ich|wir)$/.test(low[vi - 1] || '')) si = vi - 1; else if (/^(ich|wir)$/.test(low[vi + 1] || '')) si = vi + 1;
    if (si < 0) si = low.findIndex(t => t === 'ich' || t === 'wir');
    if (si < 0) return { ok: false, code: 's_subj', p: { x: anfang } };
    const f = FORM[low[vi]], richtig = VERB[f.v][low[si] === 'ich' ? 0 : 1];
    if (low[vi] !== richtig) return { ok: false, code: 's_form', p: { x: low[si] + ' ' + richtig } };
    if (si < vi && si > 0 && VORNE.has(low[si - 1])) { const v = low[si - 1]; return { ok: false, code: 's_platz2', p: { x: v[0].toUpperCase() + v.slice(1) + ' ' + richtig + ' ' + low[si] + ' …' } }; }
    if (Math.abs(si - vi) !== 1) return { ok: false, code: 's_platz2', p: { x: anfang } };
    if (tok[vi] !== low[vi] && vi > 0) return { ok: false, code: 's_klein', p: { n: esc(tok[vi]) } };
    // Uhrzeit
    if (soll.art === 'uhr') {
      const u = low.indexOf('um'), r = low.slice(u + 1);
      if (u < 0) return { ok: false, code: 's_um' };
      const z = r[0] || '', halb = z === 'halb' ? r[1] || '' : null;
      const gut = halb !== null ? ZAHL.includes(halb) : (/^\d{1,2}([:.]\d\d)?$/.test(z) && parseInt(z, 10) <= 24) || ZAHL24.includes(z) || z === 'ein';
      if (!gut) { const n = ZAHL24.find(x => z.length > 2 && abstand(x, halb || z) <= 2); return n ? { ok: false, code: 'f_nah', p: { d: diff(halb || z, n).h } } : { ok: false, code: 's_um' }; }
      if (halb === null && z === 'eins' && r[1] === 'uhr') return { ok: false, code: 's_einuhr' };
      if (halb === null) { const k = r.indexOf('uhr'); if (k < 0) return { ok: false, code: 's_um' }; if (tok[u + 1 + k] !== 'Uhr') return { ok: false, code: 's_gross', p: { n: 'uhr' } }; }
      return schluss(roh, tok, { nomen: [], unbekannt: [] });
    }
    // Was? – Wörter ohne Verb, Person, Umstandswörter und Vorwort-Gruppen
    const gruppen = [[]]; let hatGern = low.includes('gern') || low.includes('gerne') || low.includes('liebsten');
    for (let i = 0; i < tok.length; i++) {
      if (i === vi || i === si) continue;
      if (low[i] === ',' || low[i] === 'und') { gruppen.push([]); continue; }
      if (PRAEP.has(low[i])) { while (i + 1 < tok.length && low[i + 1] !== ',' && low[i + 1] !== 'und' && i + 1 !== vi && i + 1 !== si) i++; continue; }
      if (ADV.has(low[i])) continue;
      if (i === tok.length - 1 && FORM[low[i]] && FORM[low[i]].i === 1 && f.v === 'möchten') continue; // Ich möchte einen Saft trinken.
      gruppen[gruppen.length - 1].push(tok[i]);
    }
    const G = gruppen.filter(g => g.length), nomen = [], unbekannt = [];
    if (!G.length) return { ok: false, code: 's_ding' };
    for (const g of G) { const r = ding(g, lex, soll); if (r.code) return { ok: false, ...r }; if (r.nomen) nomen.push(r.nomen); if (r.unbekannt) unbekannt.push(r.unbekannt); }
    if (soll.art === 'gern' && !hatGern && !/^(mag|mögen|möchte|möchten)$/.test(low[vi])) return { ok: false, code: 's_gern', p: { x: anfang } };
    if (soll.min && nomen.length + unbekannt.length < soll.min) return { ok: false, code: 's_zwei' };
    if (soll.essen === 'trinken') { const n = nomen.find(x => x.t !== 'trinken'); if (n) return { ok: false, code: 's_trinken', p: { n: n.w } }; }
    if (soll.essen === 'essen') { const n = nomen.find(x => x.t === 'trinken'); if (n) return { ok: false, code: 's_essen', p: { n: n.w } }; }
    return schluss(roh, tok, { nomen, unbekannt });
  }
  function schluss(roh, tok, r) {
    if (tok[0][0] !== tok[0][0].toUpperCase()) return { ok: false, code: 's_satzgross' };
    if (!/[.!]$/.test(roh)) return { ok: false, code: 's_punkt' };
    if (r.unbekannt.length) return { ok: false, code: 's_unbekannt', p: { n: esc(r.unbekannt[0]) }, frei: true, ...r };
    return { ok: true, ...r };
  }
  function ding(g, lex, soll) {
    let det = null, rest = g.slice(); const d0 = klein(g[0]);
    const zahl = /^\d+$/.test(d0) ? +d0 : ZAHL.indexOf(d0);
    if (/^(ein|eine|einen|einem|einer|den|die|das|der|viel|viele|(kein|mein|dein|unser)(e|en)?)$/.test(d0) || zahl > 0) { det = d0; rest = g.slice(1); }
    if (!rest.length) return { code: 's_ding' };
    // Menge: ein Kilo Kartoffeln, zwei Flaschen Wasser
    const mk = Object.keys(MENGE).find(k => klein(k) === klein(rest[0]));
    if (mk && rest.length > 1) {
      if (rest[0] !== mk) return { code: 's_gross', p: { n: esc(rest[0]) } };
      const ge = MENGE[mk];
      if (ge !== 'pl' && det && /^ein/.test(det) && det !== EIN[ge]) return { code: 's_art', p: { a: ge, n: mk } };
      const r = ding(rest.slice(1), lex, soll); return r.code === 's_artfehlt' ? { code: 's_mz', p: { z: mk } } : r;
    }
    const n = rest[rest.length - 1], extra = rest.slice(0, -1);
    const kand = lex.filter(e => e.w === n || e.pl === n);
    if (!kand.length) {
      const k = lex.find(e => klein(e.w) === klein(n) || (e.pl && klein(e.pl) === klein(n)));
      if (k) return { code: 's_gross', p: { n: esc(n) } };
      let best = null; for (const e of lex) for (const x of [e.w, e.pl]) if (x) { const a = platt(x) === platt(n) ? 0.5 : abstand(klein(x), klein(n)); if (a <= (x.length > 5 ? 2 : 1) && (!best || a < best.a)) best = { a, x }; }
      if (best) return { code: 'f_nah', p: { d: diff(n, best.x).h } };
      if (n[0] === klein(n[0])) return { code: 's_unklar', p: { n: esc(n) } };
      return { unbekannt: n };
    }
    let fehler = null;
    for (const e of kand) {
      const sg = e.w === n, pl = e.pl === n, gs = e.a.split('/');
      const gut = { nomen: { w: n, e, t: e.t, wort: e.z && e.pl ? e.pl : e.w } };
      if (extra.length) return { nomen: gut.nomen, ...(extra.some(x => x !== klein(x)) ? {} : {}) };
      if (det === null) { if (pl || !e.z) return gut; fehler = fehler || (soll.art === 'gern' ? { code: 's_plural', p: { n } } : { code: 's_artfehlt', p: { n } }); continue; }
      if (zahl > 1) { if (pl) return gut; if (!e.pl || !e.z) return gut; fehler = fehler || { code: 's_mz', p: { z: det } }; continue; }
      const st = stamm(det), form = st ? 'ein' + det.slice(st.length) : det;
      if (/^viel/.test(det)) { if ((det === 'viele') === !!pl) return gut; fehler = fehler || { code: 's_mz', p: { z: 'viele' } }; continue; }
      if (sg && gs.some(a => form === EIN[a] || form === DEF[a])) return gut;
      if (pl && (det === 'die' || (st && form === 'eine'))) return gut;
      if (pl && !sg && /^ein/.test(form)) { fehler = { code: 's_ez', p: { x: EIN[gs[0]] + ' ' + e.w, y: e.pl } }; continue; }
      if (sg) fehler = { code: 's_art', p: { a: gs[0], n } };
      else fehler = fehler || { code: 's_mz', p: { z: 'die' } };
    }
    return fehler;
  }
  const api = { wort, satz, diff, norm, esc, falt };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else w.PRUEF = api;
})(typeof window !== 'undefined' ? window : globalThis);
