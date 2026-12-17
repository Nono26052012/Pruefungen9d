/* Latein-Übersetzer: übersetzt lateinische Sätze Wort für Wort – nur mit den Vokabeln aus der App (Campus C).
   Aus den Stammformen jeder Vokabel werden alle Formen gebildet (Deklination, Konjugation, Steigerung, Partizipien).
   Unbekannte Wörter werden markiert, nichts wird erfunden. Keine KI, kein Internet. Dazu: Deutsch → Latein (Vokabelsuche). */
(function () {
  'use strict';

  /* ---------- Hilfsfunktionen ---------- */
  function N(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/j/g, 'i').replace(/v/g, 'u'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function arr(x) { return Array.isArray(x) ? x : [x]; }
  var CASES = ['Nom.', 'Gen.', 'Dat.', 'Akk.', 'Abl.', 'Vok.'];
  var PERS = ['1. Pers. Sg.', '2. Pers. Sg.', '3. Pers. Sg.', '1. Pers. Pl.', '2. Pers. Pl.', '3. Pers. Pl.'];

  /* ---------- Engine (auch ohne Browser testbar) ---------- */
  function Engine(cards) {
    var E = [], FORMS = Object.create(null), TAGS = [], TID = Object.create(null), PHR = [];
    function tid(t) { var k = JSON.stringify(t); if (TID[k] == null) { TID[k] = TAGS.length; TAGS.push(t); } return TID[k]; }
    function add(form, ei, tag) { form = N(form); if (!form) return; var v = ei * 4096 + tid(tag), a = FORMS[form] || (FORMS[form] = []); if (a.indexOf(v) < 0) a.push(v); }

    /* Endungen */
    var D1 = { sg: ['a', 'ae', 'ae', 'am', 'a'], pl: ['ae', 'arum', 'is', 'as', 'is'] };
    var D2m = { sg: [null, 'i', 'o', 'um', 'o'], pl: ['i', 'orum', 'is', 'os', 'is'] };
    var D2n = { sg: ['um', 'i', 'o', 'um', 'o'], pl: ['a', 'orum', 'is', 'a', 'is'] };
    var D3 = { sg: [null, 'is', 'i', 'em', 'e'], pl: ['es', ['um', 'ium'], 'ibus', 'es', 'ibus'] };
    var D3n = { sg: [null, 'is', 'i', null, 'e'], pl: [['a', 'ia'], ['um', 'ium'], 'ibus', ['a', 'ia'], 'ibus'] };
    var D4 = { sg: ['us', 'us', 'ui', 'um', 'u'], pl: ['us', 'uum', 'ibus', 'us', 'ibus'] };
    var D5 = { sg: ['es', 'ei', 'ei', 'em', 'e'], pl: ['es', 'erum', 'ebus', 'es', 'ebus'] };
    var A3 = { sg: [null, 'is', 'i', 'em', ['i', 'e']], pl: ['es', ['ium', 'um'], 'ibus', ['es', 'is'], 'ibus'] };
    var A3n = { sg: [null, 'is', 'i', null, ['i', 'e']], pl: [['ia', 'a'], ['ium', 'um'], 'ibus', ['ia', 'a'], 'ibus'] };
    var KO = { sg: [null, 'is', 'i', 'em', 'e'], pl: ['es', 'um', 'ibus', 'es', 'ibus'] };
    var KOn = { sg: [null, 'is', 'i', null, 'e'], pl: ['a', 'um', 'ibus', 'a', 'ibus'] };

    function para(ei, stem, nom, D, base, onlyPl) {
      if (D === D2m && !onlyPl && /us$/.test(nom)) add(stem + (/ius$/.test(nom) && base.g === 'm' && !base.k ? '' : 'e'), ei, Object.assign({ c: 5, nu: 'Sg.' }, base));
      ['sg', 'pl'].forEach(function (nu) {
        if (onlyPl && nu === 'sg') return;
        D[nu].forEach(function (en, c) {
          var forms = en == null ? [nom] : arr(en).map(function (x) { return stem + x; });
          forms.forEach(function (f) { add(f, ei, Object.assign({ c: c, nu: nu === 'sg' ? 'Sg.' : 'Pl.' }, base)); });
        });
      });
    }
    function adjAO(ei, s, nomM, nomN, base, pronom) {
      para(ei, s, nomM, D2m, Object.assign({ g: 'm' }, base));
      para(ei, s, null, D1, Object.assign({ g: 'f' }, base));
      para(ei, s, nomN || s + 'um', { sg: [null, 'i', 'o', null, 'o'], pl: D2n.pl }, Object.assign({ g: 'n' }, base));
      if (pronom) ['m', 'f', 'n'].forEach(function (g) { add(s + 'ius', ei, Object.assign({ c: 1, nu: 'Sg.', g: g }, base)); add(s + 'i', ei, Object.assign({ c: 2, nu: 'Sg.', g: g }, base)); });
    }
    function adj3(ei, s, nomM, nomF, nomN, base) {
      para(ei, s, nomM, A3, Object.assign({ g: 'm' }, base)); para(ei, s, nomF, A3, Object.assign({ g: 'f' }, base)); para(ei, s, nomN, A3n, Object.assign({ g: 'n' }, base));
    }
    var IRRK = { bon: ['meli', 'optim'], mal: ['pei', 'pessim'], magn: ['mai', 'maxim'], paru: ['min', 'minim'], mult: [null, 'plurim'] };
    function steigern(ei, s, nomM, ao) {
      var ir = IRRK[s], k = ir ? ir[0] : s, sup = ir ? ir[1] : (/er$/.test(nomM) ? nomM + 'rim' : s + 'issim');
      if (k) {
        var c = k + 'ior', b = { k: 'Komp.' };
        para(ei, c, c, KO, Object.assign({ g: 'm/f' }, b)); para(ei, c, k + 'ius', KOn, Object.assign({ g: 'n' }, b));
        add(k + 'ius', ei, { k: 'Adv.', st: 'Komp.' });
      }
      if (s === 'mult') { add('plus', ei, { k: 'Komp.', c: 0, nu: 'Sg.', g: 'n' }); add('plures', ei, { k: 'Komp.', c: 0, nu: 'Pl.', g: 'm/f' }); add('plurium', ei, { k: 'Komp.', c: 1, nu: 'Pl.' }); add('pluribus', ei, { k: 'Komp.', c: 2, nu: 'Pl.' }); add('plura', ei, { k: 'Komp.', c: 0, nu: 'Pl.', g: 'n' }); add('pluris', ei, { k: 'Komp.', c: 1, nu: 'Sg.' }); }
      adjAO(ei, sup, sup + 'us', null, { k: 'Superl.' });
      add(sup + 'e', ei, { k: 'Adv.', st: 'Superl.' });
      if (ao) add(s === 'bon' ? 'bene' : s === 'mal' ? 'male' : s + 'e', ei, { k: 'Adv.' });
      else add(/nt$/.test(s) ? s + 'er' : s + 'iter', ei, { k: 'Adv.' });
    }

    /* Verben */
    var V = {
      a: { pa: ['o', 'as', 'at', 'amus', 'atis', 'ant'], ip: 'aba', fu: ['abo', 'abis', 'abit', 'abimus', 'abitis', 'abunt'], ks: ['em', 'es', 'et', 'emus', 'etis', 'ent'], inf: 'are', imp: ['a', 'ate'], ppa: 'a', ger: 'and', pp: ['or', 'aris', 'atur', 'amur', 'amini', 'antur'], fp: ['abor', 'aberis', 'abitur', 'abimur', 'abimini', 'abuntur'], kp: ['er', 'eris', 'etur', 'emur', 'emini', 'entur'], ip2: 'ari' },
      e: { pa: ['eo', 'es', 'et', 'emus', 'etis', 'ent'], ip: 'eba', fu: ['ebo', 'ebis', 'ebit', 'ebimus', 'ebitis', 'ebunt'], ks: ['eam', 'eas', 'eat', 'eamus', 'eatis', 'eant'], inf: 'ere', imp: ['e', 'ete'], ppa: 'e', ger: 'end', pp: ['eor', 'eris', 'etur', 'emur', 'emini', 'entur'], fp: ['ebor', 'eberis', 'ebitur', 'ebimur', 'ebimini', 'ebuntur'], kp: ['ear', 'earis', 'eatur', 'eamur', 'eamini', 'eantur'], ip2: 'eri' },
      c: { pa: ['o', 'is', 'it', 'imus', 'itis', 'unt'], ip: 'eba', fu: ['am', 'es', 'et', 'emus', 'etis', 'ent'], ks: ['am', 'as', 'at', 'amus', 'atis', 'ant'], inf: 'ere', imp: ['e', 'ite'], ppa: 'e', ger: 'end', pp: ['or', 'eris', 'itur', 'imur', 'imini', 'untur'], fp: ['ar', 'eris', 'etur', 'emur', 'emini', 'entur'], kp: ['ar', 'aris', 'atur', 'amur', 'amini', 'antur'], ip2: 'i' },
      m: { pa: ['io', 'is', 'it', 'imus', 'itis', 'iunt'], ip: 'ieba', fu: ['iam', 'ies', 'iet', 'iemus', 'ietis', 'ient'], ks: ['iam', 'ias', 'iat', 'iamus', 'iatis', 'iant'], inf: 'ere', imp: ['e', 'ite'], ppa: 'ie', ger: 'iend', pp: ['ior', 'eris', 'itur', 'imur', 'imini', 'iuntur'], fp: ['iar', 'ieris', 'ietur', 'iemur', 'iemini', 'ientur'], kp: ['iar', 'iaris', 'iatur', 'iamur', 'iamini', 'iantur'], ip2: 'i' },
      i: { pa: ['io', 'is', 'it', 'imus', 'itis', 'iunt'], ip: 'ieba', fu: ['iam', 'ies', 'iet', 'iemus', 'ietis', 'ient'], ks: ['iam', 'ias', 'iat', 'iamus', 'iatis', 'iant'], inf: 'ire', imp: ['i', 'ite'], ppa: 'ie', ger: 'iend', pp: ['ior', 'iris', 'itur', 'imur', 'imini', 'iuntur'], fp: ['iar', 'ieris', 'ietur', 'iemur', 'iemini', 'ientur'], kp: ['iar', 'iaris', 'iatur', 'iamur', 'iamini', 'iantur'], ip2: 'iri' }
    };
    var IPE = ['m', 's', 't', 'mus', 'tis', 'nt'], IPP = ['r', 'ris', 'tur', 'mur', 'mini', 'ntur'];
    var PF = ['i', 'isti', 'it', 'imus', 'istis', ['erunt', 'ere']], PQ = ['eram', 'eras', 'erat', 'eramus', 'eratis', 'erant'], F2 = ['ero', 'eris', 'erit', 'erimus', 'eritis', 'erint'], KPF = ['erim', 'eris', 'erit', 'erimus', 'eritis', 'erint'], KPQ = ['issem', 'isses', 'isset', 'issemus', 'issetis', 'issent'];
    function six(ei, pre, ends, t, mo, vo) { ends.forEach(function (en, p) { if (en != null) arr(en).forEach(function (x) { add(pre + x, ei, { v: 1, p: p, t: t, mo: mo, vo: vo }); }); }); }
    function perfekt(ei, P) {
      if (!P) return; var ctr = /(au|eu|iu|ou|ii)$/.test(P);
      [[PF, 'Perfekt', 'Ind.'], [PQ, 'Plusquamperfekt', 'Ind.'], [F2, 'Futur II', 'Ind.'], [KPF, 'Perfekt', 'Konj.'], [KPQ, 'Plusquamperfekt', 'Konj.']].forEach(function (r) {
        six(ei, P, r[0], r[1], r[2], 'Akt.');
        if (ctr) r[0].forEach(function (en, p) { arr(en).forEach(function (x) { if (/^is/.test(x)) add(P.slice(0, -1) + x.slice(1), ei, { v: 1, p: p, t: r[1], mo: r[2], vo: 'Akt.' }); }); });
      });
      add(P + 'isse', ei, { v: 1, k: 'Inf.', t: 'Perfekt', vo: 'Akt.' }); if (ctr) add(P.slice(0, -1) + 'sse', ei, { v: 1, k: 'Inf.', t: 'Perfekt', vo: 'Akt.' });
    }
    function partz(ei, T, dep) {
      if (!T) return;
      adjAO(ei, T, T + 'us', null, { k: dep ? 'PPP (Deponens)' : 'PPP' });
      adjAO(ei, T + 'ur', T + 'urus', null, { k: 'PFA' });
      add(T + 'um', ei, { k: 'Supinum' });
    }
    function regVerb(ei, cj, R, P, T, dep) {
      var X = V[cj], va = dep ? 'Dep.' : 'Akt.';
      if (!dep) {
        six(ei, R, X.pa, 'Präsens', 'Ind.', va); six(ei, R + X.ip, IPE, 'Imperfekt', 'Ind.', va); six(ei, R, X.fu, 'Futur I', 'Ind.', va);
        six(ei, R, X.ks, 'Präsens', 'Konj.', va); six(ei, R + X.inf, IPE, 'Imperfekt', 'Konj.', va);
        add(R + X.inf, ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: va });
        add(R + X.imp[0], ei, { v: 1, k: 'Imperativ', nu: 'Sg.' }); add(R + X.imp[1], ei, { v: 1, k: 'Imperativ', nu: 'Pl.' });
      }
      var vp = dep ? 'Dep.' : 'Pass.';
      six(ei, R, X.pp, 'Präsens', 'Ind.', vp); six(ei, R + X.ip, IPP, 'Imperfekt', 'Ind.', vp); six(ei, R, X.fp, 'Futur I', 'Ind.', vp);
      six(ei, R, X.kp, 'Präsens', 'Konj.', vp); six(ei, R + X.inf, IPP, 'Imperfekt', 'Konj.', vp);
      add(R + X.ip2, ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: vp });
      var pn = R + X.ppa + 'nt'; para(ei, pn, R + X.ppa + 'ns', A3, { k: 'PPA', g: 'm/f' }); para(ei, pn, R + X.ppa + 'ns', A3n, { k: 'PPA', g: 'n' });
      var gd = R + X.ger; ['i', 'o', 'um', 'o'].forEach(function (x, j) { add(gd + x, ei, { k: 'Gerundium', c: j + 1 }); });
      adjAO(ei, gd, gd + 'us', null, { k: 'Gerundivum' });
      if (!dep) perfekt(ei, P); partz(ei, T, dep);
    }
    function esseV(ei, X, P) {
      var pf = function (f) { return X === 'pot' ? (/^s/.test(f) ? 'pos' + f : 'pot' + f) : X + f; };
      var tb = [[['sum', 'es', 'est', 'sumus', 'estis', 'sunt'], 'Präsens', 'Ind.'], [['eram', 'eras', 'erat', 'eramus', 'eratis', 'erant'], 'Imperfekt', 'Ind.'], [['ero', 'eris', 'erit', 'erimus', 'eritis', X === 'pot' ? 'erunt' : 'erunt'], 'Futur I', 'Ind.'], [['sim', 'sis', 'sit', 'simus', 'sitis', 'sint'], 'Präsens', 'Konj.']];
      tb.forEach(function (r) { r[0].forEach(function (f, p) { add(pf(f), ei, { v: 1, p: p, t: r[1], mo: r[2], vo: 'Akt.' }); }); });
      (X === 'pot' ? ['possem', 'posses', 'posset', 'possemus', 'possetis', 'possent'] : ['essem', 'esses', 'esset', 'essemus', 'essetis', 'essent'].map(function (f) { return X + f; })).forEach(function (f, p) { add(f, ei, { v: 1, p: p, t: 'Imperfekt', mo: 'Konj.', vo: 'Akt.' }); });
      if (!X) ['forem', 'fores', 'foret', null, null, 'forent'].forEach(function (f, p) { if (f) add(f, ei, { v: 1, p: p, t: 'Imperfekt', mo: 'Konj.', vo: 'Akt.' }); });
      add(X === 'pot' ? 'posse' : X + 'esse', ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: 'Akt.' });
      if (X !== 'pot') { add(X + 'es', ei, { v: 1, k: 'Imperativ', nu: 'Sg.' }); add(X + 'este', ei, { v: 1, k: 'Imperativ', nu: 'Pl.' }); adjAO(ei, X + 'futur', X + 'futurus', null, { k: 'PFA' }); }
      perfekt(ei, P || (X === 'pot' ? 'potu' : X + 'fu'));
    }
    function ireV(ei, X, P, T) {
      var tb = [[['eo', 'is', 'it', 'imus', 'itis', 'eunt'], 'Präsens', 'Ind.'], [['ibam', 'ibas', 'ibat', 'ibamus', 'ibatis', 'ibant'], 'Imperfekt', 'Ind.'], [['ibo', 'ibis', 'ibit', 'ibimus', 'ibitis', 'ibunt'], 'Futur I', 'Ind.'], [['eam', 'eas', 'eat', 'eamus', 'eatis', 'eant'], 'Präsens', 'Konj.'], [['irem', 'ires', 'iret', 'iremus', 'iretis', 'irent'], 'Imperfekt', 'Konj.']];
      tb.forEach(function (r) { r[0].forEach(function (f, p) { add(X + f, ei, { v: 1, p: p, t: r[1], mo: r[2], vo: 'Akt.' }); }); });
      add(X + 'ire', ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: 'Akt.' }); add(X + 'i', ei, { v: 1, k: 'Imperativ', nu: 'Sg.' }); add(X + 'ite', ei, { v: 1, k: 'Imperativ', nu: 'Pl.' });
      para(ei, X + 'eunt', X + 'iens', A3, { k: 'PPA', g: 'm/f' }); add(X + 'itur', ei, { v: 1, p: 2, t: 'Präsens', mo: 'Ind.', vo: 'Pass.' });
      ['i', 'o', 'um', 'o'].forEach(function (x, j) { add(X + 'eund' + x, ei, { k: 'Gerundium', c: j + 1 }); });
      perfekt(ei, P || X + 'i'); partz(ei, T || X + 'it');
    }
    function ferreV(ei, X, P, T) {
      regVerb(ei, 'c', X + 'fer', P, T);
      [['fers', 1], ['fert', 2], ['fertis', 4]].forEach(function (r) { add(X + r[0], ei, { v: 1, p: r[1], t: 'Präsens', mo: 'Ind.', vo: 'Akt.' }); });
      IPE.forEach(function (e, p) { add(X + 'ferre' + e, ei, { v: 1, p: p, t: 'Imperfekt', mo: 'Konj.', vo: 'Akt.' }); });
      IPP.forEach(function (e, p) { add(X + 'ferre' + e, ei, { v: 1, p: p, t: 'Imperfekt', mo: 'Konj.', vo: 'Pass.' }); });
      add(X + 'ferre', ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: 'Akt.' }); add(X + 'ferri', ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: 'Pass.' });
      add(X + 'fer', ei, { v: 1, k: 'Imperativ', nu: 'Sg.' }); add(X + 'ferte', ei, { v: 1, k: 'Imperativ', nu: 'Pl.' });
      add(X + 'ferris', ei, { v: 1, p: 1, t: 'Präsens', mo: 'Ind.', vo: 'Pass.' }); add(X + 'fertur', ei, { v: 1, p: 2, t: 'Präsens', mo: 'Ind.', vo: 'Pass.' });
    }
    function tbl(ei, rows, inf, P) {
      rows.forEach(function (r) { r[0].forEach(function (f, p) { if (f) add(f, ei, { v: 1, p: p, t: r[1], mo: r[2], vo: r[3] || 'Akt.' }); }); });
      if (inf) add(inf, ei, { v: 1, k: 'Inf.', t: 'Präsens', vo: 'Akt.' }); perfekt(ei, P);
    }
    function sixOf(st, en) { return en.map(function (e) { return st + e; }); }
    var IRRV = {
      uelle: function (ei, P) { tbl(ei, [[['uolo', 'uis', ['uult', 'uolt'], 'uolumus', 'uultis', 'uolunt'], 'Präsens', 'Ind.'], [sixOf('uoleba', IPE), 'Imperfekt', 'Ind.'], [sixOf('uol', ['am', 'es', 'et', 'emus', 'etis', 'ent']), 'Futur I', 'Ind.'], [sixOf('uel', ['im', 'is', 'it', 'imus', 'itis', 'int']), 'Präsens', 'Konj.'], [sixOf('uelle', IPE), 'Imperfekt', 'Konj.']], 'uelle', P || 'uolu'); },
      nolle: function (ei, P) { tbl(ei, [[['nolo', null, null, 'nolumus', null, 'nolunt'], 'Präsens', 'Ind.'], [sixOf('noleba', IPE), 'Imperfekt', 'Ind.'], [sixOf('nol', ['am', 'es', 'et', 'emus', 'etis', 'ent']), 'Futur I', 'Ind.'], [sixOf('nol', ['im', 'is', 'it', 'imus', 'itis', 'int']), 'Präsens', 'Konj.'], [sixOf('nolle', IPE), 'Imperfekt', 'Konj.']], 'nolle', P || 'nolu'); add('noli', ei, { v: 1, k: 'Imperativ', nu: 'Sg.' }); add('nolite', ei, { v: 1, k: 'Imperativ', nu: 'Pl.' }); },
      malle: function (ei, P) { tbl(ei, [[['malo', 'mauis', 'mauult', 'malumus', 'mauultis', 'malunt'], 'Präsens', 'Ind.'], [sixOf('maleba', IPE), 'Imperfekt', 'Ind.'], [sixOf('mal', ['am', 'es', 'et', 'emus', 'etis', 'ent']), 'Futur I', 'Ind.'], [sixOf('mal', ['im', 'is', 'it', 'imus', 'itis', 'int']), 'Präsens', 'Konj.'], [sixOf('malle', IPE), 'Imperfekt', 'Konj.']], 'malle', P || 'malu'); },
      fieri: function (ei) { tbl(ei, [[['fio', 'fis', 'fit', 'fimus', 'fitis', 'fiunt'], 'Präsens', 'Ind.'], [sixOf('fieba', IPE), 'Imperfekt', 'Ind.'], [sixOf('fi', ['am', 'es', 'et', 'emus', 'etis', 'ent']), 'Futur I', 'Ind.'], [sixOf('fi', ['am', 'as', 'at', 'amus', 'atis', 'ant']), 'Präsens', 'Konj.'], [sixOf('fiere', IPE), 'Imperfekt', 'Konj.']], 'fieri'); }
    };

    /* Pronomen (nur wenn die Vokabel vorkommt) */
    function pr(ei, g, sg, pl) { sg.forEach(function (f, c) { arr(f).forEach(function (x) { if (x) add(x, ei, { c: c, nu: 'Sg.', g: g }); }); }); if (pl) pl.forEach(function (f, c) { arr(f).forEach(function (x) { if (x) add(x, ei, { c: c, nu: 'Pl.', g: g }); }); }); }
    function qui(suf, nm, nf, nn, pre) { /* Formen von quī/quis + Vorsilbe/Anhängsel */
      pre = pre || ''; var s = function (x) { return arr(x).map(function (y) { return pre + y + suf; }); };
      return { m: [[s(nm), s('cuius'), s('cui'), s('quem'), s('quo')], [s('qui'), s('quorum'), s('quibus'), s('quos'), s('quibus')]], f: [[s(nf), s('cuius'), s('cui'), s('quam'), s('qua')], [s('quae'), s('quarum'), s('quibus'), s('quas'), s('quibus')]], n: [[s(nn), s('cuius'), s('cui'), s(nn), s('quo')], [s('quae'), s('quorum'), s('quibus'), s('quae'), s('quibus')]] };
    }
    function prQ(ei, P) { ['m', 'f', 'n'].forEach(function (g) { pr(ei, g, P[g][0], P[g][1]); }); }
    function prDem(ei, st, nm, nf, nn) { pr(ei, 'm', [nm, st + 'ius', st + 'i', st + 'um', st + 'o'], [st + 'i', st + 'orum', st + 'is', st + 'os', st + 'is']); pr(ei, 'f', [nf, st + 'ius', st + 'i', st + 'am', st + 'a'], [st + 'ae', st + 'arum', st + 'is', st + 'as', st + 'is']); pr(ei, 'n', [nn, st + 'ius', st + 'i', nn, st + 'o'], [st + 'a', st + 'orum', st + 'is', st + 'a', st + 'is']); }
    var PRON = {
      hic: function (ei) { pr(ei, 'm', ['hic', 'huius', 'huic', 'hunc', 'hoc'], ['hi', 'horum', 'his', 'hos', 'his']); pr(ei, 'f', ['haec', 'huius', 'huic', 'hanc', 'hac'], ['hae', 'harum', 'his', 'has', 'his']); pr(ei, 'n', ['hoc', 'huius', 'huic', 'hoc', 'hoc'], ['haec', 'horum', 'his', 'haec', 'his']); },
      ille: function (ei) { prDem(ei, 'ill', 'ille', 'illa', 'illud'); }, iste: function (ei) { prDem(ei, 'ist', 'iste', 'ista', 'istud'); }, ipse: function (ei) { prDem(ei, 'ips', 'ipse', 'ipsa', 'ipsum'); },
      is: function (ei) { pr(ei, 'm', ['is', 'eius', 'ei', 'eum', 'eo'], [['ii', 'ei'], 'eorum', ['iis', 'eis'], 'eos', ['iis', 'eis']]); pr(ei, 'f', ['ea', 'eius', 'ei', 'eam', 'ea'], ['eae', 'earum', ['iis', 'eis'], 'eas', ['iis', 'eis']]); pr(ei, 'n', ['id', 'eius', 'ei', 'id', 'eo'], ['ea', 'eorum', ['iis', 'eis'], 'ea', ['iis', 'eis']]); },
      idem: function (ei) { pr(ei, 'm', ['idem', 'eiusdem', 'eidem', 'eundem', 'eodem'], [['iidem', 'eidem', 'idem'], 'eorundem', ['eisdem', 'iisdem', 'isdem'], 'eosdem', ['eisdem', 'iisdem', 'isdem']]); pr(ei, 'f', ['eadem', 'eiusdem', 'eidem', 'eandem', 'eadem'], ['eaedem', 'earundem', ['eisdem', 'iisdem', 'isdem'], 'easdem', ['eisdem', 'iisdem', 'isdem']]); pr(ei, 'n', ['idem', 'eiusdem', 'eidem', 'idem', 'eodem'], ['eadem', 'eorundem', ['eisdem', 'iisdem', 'isdem'], 'eadem', ['eisdem', 'iisdem', 'isdem']]); },
      qui: function (ei) { prQ(ei, qui('', 'qui', 'quae', 'quod')); }, quis: function (ei) { prQ(ei, qui('', 'quis', 'quae', 'quid')); },
      aliquis: function (ei) { var P = qui('', 'quis', 'qua', 'quid', 'ali'); P.n[1][0] = P.n[1][3] = ['aliqua']; prQ(ei, P); },
      quidam: function (ei) { var P = qui('dam', 'qui', 'quae', ['quod', 'quid']); P.m[0][3] = ['quendam']; P.f[0][3] = ['quandam']; P.m[1][1] = ['quorundam']; P.f[1][1] = ['quarundam']; P.n[1][1] = ['quorundam']; prQ(ei, P); },
      quisque: function (ei) { prQ(ei, qui('que', ['quis', 'qui'], 'quae', ['quid', 'quod'])); }, quicumque: function (ei) { prQ(ei, qui('cumque', 'qui', 'quae', 'quod')); },
      uterque: function (ei) { ['m', 'f', 'n'].forEach(function (g) { var nm = { m: 'uterque', f: 'utraque', n: 'utrumque' }[g], s = function (e) { return 'utr' + e + 'que'; }; pr(ei, g, [nm, s('ius'), s('i'), g === 'n' ? nm : s(g === 'f' ? 'am' : 'um'), s(g === 'f' ? 'a' : 'o')], g === 'f' ? [s('ae'), s('arum'), s('is'), s('as'), s('is')] : [s(g === 'n' ? 'a' : 'i'), s('orum'), s('is'), s(g === 'n' ? 'a' : 'os'), s('is')]); }); },
      ego: function (ei) { pr(ei, '', ['ego', 'mei', 'mihi', 'me', 'me']); }, tu: function (ei) { pr(ei, '', ['tu', 'tui', 'tibi', 'te', 'te']); },
      nos: function (ei) { add('nos', ei, { c: 0, nu: 'Pl.' }); add('nostri', ei, { c: 1, nu: 'Pl.' }); add('nostrum', ei, { c: 1, nu: 'Pl.' }); add('nobis', ei, { c: 2, nu: 'Pl.' }); add('nos', ei, { c: 3, nu: 'Pl.' }); add('nobis', ei, { c: 4, nu: 'Pl.' }); },
      uos: function (ei) { add('uos', ei, { c: 0, nu: 'Pl.' }); add('uestri', ei, { c: 1, nu: 'Pl.' }); add('uestrum', ei, { c: 1, nu: 'Pl.' }); add('uobis', ei, { c: 2, nu: 'Pl.' }); add('uos', ei, { c: 3, nu: 'Pl.' }); add('uobis', ei, { c: 4, nu: 'Pl.' }); },
      duo: function (ei) { pr(ei, 'm', [], ['duo', 'duorum', 'duobus', ['duos', 'duo'], 'duobus']); pr(ei, 'f', [], ['duae', 'duarum', 'duabus', 'duas', 'duabus']); pr(ei, 'n', [], ['duo', 'duorum', 'duobus', 'duo', 'duobus']); },
      tres: function (ei) { pr(ei, 'm/f', [], ['tres', 'trium', 'tribus', 'tres', 'tribus']); pr(ei, 'n', [], ['tria', 'trium', 'tribus', 'tria', 'tribus']); },
      uis: function (ei) { pr(ei, 'f', ['uis', null, null, 'uim', 'ui'], ['uires', 'uirium', 'uiribus', ['uires', 'uiris'], 'uiribus']); },
      domus: function (ei) { pr(ei, 'f', ['domus', ['domus', 'domi'], ['domui', 'domo'], 'domum', ['domo', 'domu']], ['domus', ['domuum', 'domorum'], 'domibus', ['domos', 'domus'], 'domibus']); add('domi', ei, { k: 'Lokativ' }); }
    };

    /* ---------- Vokabeln einlesen ---------- */
    var TAGW = /^(adv|prap|konj|subj|m|akk|abl|dat|gen|nom|inf|ind|indekl|adj|subst|pl|interj|f|n|part|sg|lok|vok)\.?$/;
    function lead(part) { var w = part.trim().split(/\s+/), out = []; for (var i = 0; i < w.length; i++) { if (TAGW.test(w[i].toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')) || /^\(/.test(w[i])) break; out.push(w[i]); } return out; }
    function addExact(ei, w) { add(w, ei, { x: 1 }); }
    var seenInfl = Object.create(null);
    function mk(c, extra) { var e = { f: c.f, b: c.b, src: c.sec || '', srcs: [c.sec || ''] }; for (var k in extra) e[k] = extra[k]; E.push(e); return E.length - 1; }
    function merge(key, c, rank, extra) { /* gleiche flektierte Vokabel mehrfach im Heft: Bedeutungen zusammenführen, die vollständigsten Stammformen nehmen */
      var ei = seenInfl[key];
      if (ei == null) { ei = mk(c, extra); E[ei].rank = rank; seenInfl[key] = ei; return { ei: ei, fresh: true }; }
      var e = E[ei]; if (e.srcs.indexOf(c.sec) < 0) e.srcs.push(c.sec);
      var have = e.b.split(/\s*[;,]\s*/).map(N); c.b.split(/\s*;\s*/).forEach(function (seg) { if (seg.split(/\s*,\s*/).some(function (x) { return have.indexOf(N(x)) < 0; })) e.b += '; ' + seg; });
      if (rank > e.rank) { e.f = c.f; e.rank = rank; for (var k in extra) e[k] = extra[k]; return { ei: ei, fresh: true, again: true }; }
      return { ei: ei, fresh: false };
    }
    var BUILDS = Object.create(null);
    cards.forEach(function (c) {
      if (!c || !c.f || !c.b || c.x) return;
      var raw = String(c.f), noPar = raw.replace(/\([^)]*\)/g, ' '), isPl = /\bPl\./.test(noPar);
      var gen = (noPar.match(/(?:^|\s)([mfn])(?=\s|$)/) || [])[1] || '';
      if (/…|\.\.\./.test(raw)) return; /* Wendungen wie „et … et“ */
      if (/!/.test(raw)) { raw.replace(/[!?]/g, ' ').split(/\s+/).filter(Boolean).forEach(function (w) { addExact(mk(c, { pos: 'x' }), w); }); return; }
      var parts = noPar.split(',').map(function (p) { return lead(p.replace(/[?!]/g, ' ')); });
      var p1 = parts[0] || [];
      if (!p1.length) return;
      if (p1.indexOf('/') >= 0) { if (p1.length !== 3 || p1[1] !== '/') return; var ei0 = mk(c, { pos: 'x' }); p1.filter(function (w) { return w !== '/'; }).forEach(function (w) { addExact(ei0, w); }); return; }
      if (p1.length > 1) { PHR.push({ ei: mk(c, { pos: 'ph' }), w: p1.map(N) }); return; }
      var w1 = N(p1[0]), w2 = parts[1] && parts[1][0] ? N(parts[1][0]) : '', w3 = parts[2] && parts[2][0] ? N(parts[2][0]) : '', w4 = parts[3] && parts[3][0] ? N(parts[3][0]) : '';
      var nParts = parts.filter(function (p) { return p.length; }).length;
      var cap = /^[A-ZÄÖÜ]/.test(String(c.b).trim());
      var lemKey = w1.replace(/que$/, '');
      if (/subst\./.test(noPar) && PRON[w1]) lemKey = w1;
      if (PRON[w1] && (nParts > 1 || ['ego', 'tu', 'nos', 'uos', 'uis', 'domus', 'duo', 'tres', 'quis'].indexOf(w1) >= 0) && !/Nom\.|Akk\.|Dat\./.test(noPar)) {
        var m0 = merge('pr|' + w1, c, nParts, { pos: 'p' }); if (m0.fresh) BUILDS[m0.ei] = function () { PRON[w1](m0.ei); }; return;
      }
      /* Verben */
      var irrInf = { esse: 1, posse: 1, uelle: 1, nolle: 1, malle: 1, fieri: 1 };
      var isVerb = (w2 && /(o|or|sum)$/.test(w2) && /(re|ri|i|sse|lle)$/.test(w1)) || (nParts === 1 && irrInf[w1]);
      if (isVerb) {
        var dep = /or$/.test(w2), P = null, T = null, kind;
        if (dep) { if (w3) T = w3.replace(/us$/, ''); }
        else { if (w3) P = w3.replace(/i$/, ''); if (w4) T = w4.replace(/um$/, '').replace(/us$/, ''); }
        var info = { pos: 'v', inf: w1 };
        var m1 = merge('v|' + w1, c, nParts, info);
        if (!m1.fresh) return;
        var ei1 = m1.ei;
        BUILDS[ei1] = function () {
          if (w1 === 'posse') return esseV(ei1, 'pot', P);
          if (/esse$/.test(w1) && /sum$/.test(w2 || 'sum')) { if (w1 === 'posse') esseV(ei1, 'pot', P); else esseV(ei1, w1.slice(0, -4), P); return; }
          if (IRRV[w1]) return IRRV[w1](ei1, P);
          if (/ferre$/.test(w1)) return ferreV(ei1, w1.slice(0, -5), P, T);
          if (/ire$/.test(w1) && /eo$/.test(w2) && w1.slice(0, -3) === w2.slice(0, -2)) return ireV(ei1, w1.slice(0, -3), P, T);
          var cj, R;
          if (dep) {
            if (/ari$/.test(w1)) { cj = 'a'; R = w1.slice(0, -3); } else if (/eri$/.test(w1) && /eor$/.test(w2)) { cj = 'e'; R = w1.slice(0, -3); } else if (/iri$/.test(w1)) { cj = 'i'; R = w1.slice(0, -3); } else if (/ior$/.test(w2)) { cj = 'm'; R = w2.slice(0, -3); } else { cj = 'c'; R = w2.slice(0, -2); }
          } else if (/are$/.test(w1)) { cj = 'a'; R = w1.slice(0, -3); if (!P) P = R + 'au'; if (!T) T = R === 'd' || R === 'circumd' ? R + 'at' : R + 'at'; }
          else if (/ere$/.test(w1) && /eo$/.test(w2)) { cj = 'e'; R = w1.slice(0, -3); if (!P) P = R + 'u'; }
          else if (/ere$/.test(w1) && /io$/.test(w2)) { cj = 'm'; R = w2.slice(0, -2); }
          else if (/ere$/.test(w1)) { cj = 'c'; R = w2 ? w2.replace(/o$/, '') : w1.slice(0, -3); }
          else if (/ire$/.test(w1)) { cj = 'i'; R = w1.slice(0, -3); if (!P) P = R + 'iu'; if (!T) T = R + 'it'; }
          else { addExact(ei1, w1); return; }
          regVerb(ei1, cj, R, P, T, dep);
        };
        return;
      }
      /* Substantive mit Genitiv */
      var pre = function (a, b) { var k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++; return k; };
      if (w2 && nParts === 2 && !/^(a|e|um|ae)$/.test(w2) && pre(w1, w2) >= (gen && cap ? 1 : Math.min(2, w1.length - 1)) && (gen || cap || isPl)) {
        var d, st;
        if (/arum$/.test(w2) && /ae$/.test(w1)) { d = D1; st = w2.slice(0, -4); } else if (/orum$/.test(w2) && /(i|a)$/.test(w1)) { d = gen === 'n' ? D2n : D2m; st = w2.slice(0, -4); }
        else if (/uum$/.test(w2)) { d = D4; st = w2.slice(0, -3); } else if (isPl && /ium$|um$/.test(w2)) { d = gen === 'n' || /a$/.test(w1) ? D3n : D3; st = w2.replace(/i?um$/, ''); }
        else if (/ae$/.test(w2)) { d = D1; st = w2.slice(0, -2); } else if (/ei$/.test(w2) && /es$/.test(w1)) { d = D5; st = w2.slice(0, -2); }
        else if (/i$/.test(w2)) { d = gen === 'n' || /um$/.test(w1) ? D2n : D2m; st = w2.slice(0, -1); }
        else if (/us$/.test(w2) && /us$/.test(w1)) { d = D4; st = w2.slice(0, -2); } else if (/is$/.test(w2)) { d = gen === 'n' ? D3n : D3; st = w2.slice(0, -2); }
        if (d) { var m2 = merge('n|' + w1 + '|' + w2, c, 2, { pos: 'n', g: gen }); if (m2.fresh) BUILDS[m2.ei] = function () { para(m2.ei, st, w1, d, { g: gen }, isPl); }; return; }
      }
      /* Adjektive nur im Plural (cūnctī, ae, a) */
      if (w2 === 'ae' && /i$/.test(w1) && w3 === 'a') { var m8 = merge('a|' + w1, c, 3, { pos: 'a' }); if (m8.fresh) BUILDS[m8.ei] = function () { var s0 = w1.slice(0, -1); para(m8.ei, s0, w1, D2m, { g: 'm' }, true); para(m8.ei, s0, null, D1, { g: 'f' }, true); para(m8.ei, s0, null, D2n, { g: 'n' }, true); }; return; }
      /* Adjektive */
      if (w2 && (w2 === 'a' || w2 === 'e' || (nParts >= 2 && pre(w1, w2) >= Math.min(2, w1.length - 1)))) {
        var pronom = /Gen\.\s*\S*ius/.test(raw) || ['totus', 'nullus', 'solus', 'unus', 'alius', 'alter', 'ullus', 'neuter', 'uter'].indexOf(w1) >= 0;
        var m3 = merge('a|' + w1, c, nParts, { pos: 'a' }); if (!m3.fresh) return;
        if (['meus', 'tuus', 'suus', 'noster', 'uester'].indexOf(w1) >= 0) pronom = pronom || 0;
        var noSt = pronom || ['meus', 'tuus', 'suus', 'noster', 'uester', 'primus', 'secundus', 'tertius', 'quartus', 'quintus', 'ceterus', 'cunctus'].indexOf(w1) >= 0 || /(ensis|anus)$/.test(w1);
        BUILDS[m3.ei] = function () {
          var ei3 = m3.ei;
          if (w2 === 'a' && /us$/.test(w1)) { var s = w1.slice(0, -2); adjAO(ei3, s, w1, null, {}, pronom); if (!noSt) steigern(ei3, s, w1, true); }
          else if (w2 === 'a') { adjAO(ei3, w1, w1, null, {}, pronom); if (!noSt) steigern(ei3, w1, w1, true); }
          else if (/a$/.test(w2) && w3) { var s2 = w2.slice(0, -1); adjAO(ei3, s2, w1, w3 !== s2 + 'um' ? w3 : null, {}, pronom); if (!noSt) steigern(ei3, s2, w1, true); }
          else if (w2 === 'e') { var s3 = w1.replace(/is$/, ''); adj3(ei3, s3, w1, w1, s3 + 'e', {}); if (!noSt) steigern(ei3, s3, w1, false); }
          else if (/is$/.test(w2) && w3) { var s4 = w2.slice(0, -2); adj3(ei3, s4, w1, w2, w3, {}); steigern(ei3, s4, w1, false); }
          else if (/is$/.test(w2)) { var s5 = w2.slice(0, -2); adj3(ei3, s5, w1, w1, w1, {}); steigern(ei3, s5, w1, false); }
          else addExact(ei3, w1);
        };
        return;
      }
      /* Einzelwörter ohne Stammformen */
      if (nParts === 1 && !/Adv\.|Präp\.|Konj\.|Subj\.|indekl\.|Nom\.|Akk\.|Dat\.|Abl\.|Gen\./.test(noPar)) {
        if (cap && /a$/.test(w1)) { var m4 = merge('n|' + w1, c, 1, { pos: 'n', g: 'f' }); if (m4.fresh) BUILDS[m4.ei] = function () { para(m4.ei, w1.slice(0, -1), w1, D1, { g: 'f' }, isPl); }; return; }
        if (cap && /us$/.test(w1)) { var m5 = merge('n|' + w1, c, 1, { pos: 'n', g: 'm' }); if (m5.fresh) BUILDS[m5.ei] = function () { para(m5.ei, w1.slice(0, -2), w1, D2m, { g: 'm' }, isPl); }; return; }
        if (cap && /um$/.test(w1)) { var m6 = merge('n|' + w1, c, 1, { pos: 'n', g: 'n' }); if (m6.fresh) BUILDS[m6.ei] = function () { para(m6.ei, w1.slice(0, -2), w1, D2n, { g: 'n' }, isPl); }; return; }
        if (!cap && /us$/.test(w1) && w1.length > 4) { var m7 = merge('a|' + w1, c, 1, { pos: 'a' }); if (m7.fresh) BUILDS[m7.ei] = function () { var s = w1.slice(0, -2); adjAO(m7.ei, s, w1, null, {}); steigern(m7.ei, s, w1, true); }; return; }
      }
      if (nParts > 1) return;
      var ex = mk(c, { pos: 'x' }); addExact(ex, w1);
    });
    Object.keys(BUILDS).forEach(function (k) { BUILDS[k](); });

    /* ---------- Deutsch ---------- */
    var PRO = ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'], REFL = ['mich', 'dich', 'sich', 'uns', 'euch', 'sich'];
    var GT = {
      sein: { pr: ['bin', 'bist', 'ist', 'sind', 'seid', 'sind'], pt: 'war', pp: 'gewesen', s: 1 }, haben: { pr: ['habe', 'hast', 'hat', 'haben', 'habt', 'haben'], pt: 'hatte', pp: 'gehabt' },
      werden: { pr: ['werde', 'wirst', 'wird', 'werden', 'werdet', 'werden'], pt: 'wurde', pp: 'geworden', s: 1 }, wissen: { pr: ['weiß', 'weißt', 'weiß', 'wissen', 'wisst', 'wissen'], pt: 'wusste', pp: 'gewusst' },
      können: { pr: ['kann', 'kannst', 'kann', 'können', 'könnt', 'können'], pt: 'konnte', pp: 'gekonnt' }, wollen: { pr: ['will', 'willst', 'will', 'wollen', 'wollt', 'wollen'], pt: 'wollte', pp: 'gewollt' },
      müssen: { pr: ['muss', 'musst', 'muss', 'müssen', 'müsst', 'müssen'], pt: 'musste', pp: 'gemusst' }, sollen: { pr: ['soll', 'sollst', 'soll', 'sollen', 'sollt', 'sollen'], pt: 'sollte', pp: 'gesollt' },
      dürfen: { pr: ['darf', 'darfst', 'darf', 'dürfen', 'dürft', 'dürfen'], pt: 'durfte', pp: 'gedurft' }, mögen: { pr: ['mag', 'magst', 'mag', 'mögen', 'mögt', 'mögen'], pt: 'mochte', pp: 'gemocht' },
      tun: { pr: ['tue', 'tust', 'tut', 'tun', 'tut', 'tun'], pt: 'tat', pp: 'getan' }
    };
    ('befehlen:befiehlst,befiehlt,befahl,befohlen|beginnen:,,begann,begonnen|bieten:,,bot,geboten|bitten:,,bat,gebeten|bleiben:,,blieb,geblieben,s|brechen:brichst,bricht,brach,gebrochen|brennen:,,brannte,gebrannt|bringen:,,brachte,gebracht|denken:,,dachte,gedacht|' +
      'dringen:,,drang,gedrungen,s|essen:isst,isst,aß,gegessen|fahren:fährst,fährt,fuhr,gefahren,s|fallen:fällst,fällt,fiel,gefallen,s|fangen:fängst,fängt,fing,gefangen|finden:,,fand,gefunden|fliegen:,,flog,geflogen,s|fliehen:,,floh,geflohen,s|fließen:,,floss,geflossen,s|' +
      'geben:gibst,gibt,gab,gegeben|gehen:,,ging,gegangen,s|gelingen:,,gelang,gelungen,s|gelten:giltst,gilt,galt,gegolten|genießen:,,genoss,genossen|geschehen:,geschieht,geschah,geschehen,s|gewinnen:,,gewann,gewonnen|greifen:,,griff,gegriffen|halten:hältst,hält,hielt,gehalten|' +
      'heben:,,hob,gehoben|heißen:,,hieß,geheißen|helfen:hilfst,hilft,half,geholfen|kennen:,,kannte,gekannt|kommen:,,kam,gekommen,s|lassen:lässt,lässt,ließ,gelassen|laufen:läufst,läuft,lief,gelaufen,s|leiden:,,litt,gelitten|lesen:liest,liest,las,gelesen|liegen:,,lag,gelegen|' +
      'meiden:,,mied,gemieden|nehmen:nimmst,nimmt,nahm,genommen|nennen:,,nannte,genannt|raten:rätst,rät,riet,geraten|reißen:,,riss,gerissen|rennen:,,rannte,gerannt,s|rufen:,,rief,gerufen|schaffen:,,schuf,geschaffen|scheiden:,,schied,geschieden|scheinen:,,schien,geschienen|' +
      'schlafen:schläfst,schläft,schlief,geschlafen|schlagen:schlägst,schlägt,schlug,geschlagen|schließen:,,schloss,geschlossen|schneiden:,,schnitt,geschnitten|schreiben:,,schrieb,geschrieben|schreien:,,schrie,geschrien|schweigen:,,schwieg,geschwiegen|sehen:siehst,sieht,sah,gesehen|' +
      'singen:,,sang,gesungen|sinken:,,sank,gesunken,s|sitzen:,,saß,gesessen|sprechen:sprichst,spricht,sprach,gesprochen|springen:,,sprang,gesprungen,s|stehen:,,stand,gestanden|stehlen:stiehlst,stiehlt,stahl,gestohlen|steigen:,,stieg,gestiegen,s|sterben:stirbst,stirbt,starb,gestorben,s|' +
      'stoßen:stößt,stößt,stieß,gestoßen|streiten:,,stritt,gestritten|tragen:trägst,trägt,trug,getragen|treffen:triffst,trifft,traf,getroffen|treiben:,,trieb,getrieben|treten:trittst,tritt,trat,getreten|trinken:,,trank,getrunken|verderben:verdirbst,verdirbt,verdarb,verdorben|' +
      'vergessen:vergisst,vergisst,vergaß,vergessen|verlieren:,,verlor,verloren|schwinden:,,schwand,geschwunden,s|wachsen:wächst,wächst,wuchs,gewachsen,s|weichen:,,wich,gewichen,s|weisen:,,wies,gewiesen|wenden:,,wandte,gewandt|werfen:wirfst,wirft,warf,geworfen|ziehen:,,zog,gezogen|' +
      'zwingen:,,zwang,gezwungen|binden:,,band,gebunden|bergen:birgst,birgt,barg,geborgen|werben:wirbst,wirbt,warb,geworben|graben:gräbst,gräbt,grub,gegraben|leihen:,,lieh,geliehen|preisen:,,pries,gepriesen|schreiten:,,schritt,geschritten,s|gleichen:,,glich,geglichen|' +
      'streichen:,,strich,gestrichen|fechten:fichtst,ficht,focht,gefochten|sinnen:,,sann,gesonnen|wägen:,,wog,gewogen|schieben:,,schob,geschoben|schießen:,,schoss,geschossen|fressen:frisst,frisst,fraß,gefressen|messen:misst,misst,maß,gemessen|stechen:stichst,sticht,stach,gestochen|' +
      'erschrecken:erschrickst,erschrickt,erschrak,erschrocken,s|empfehlen:empfiehlst,empfiehlt,empfahl,empfohlen|hängen:,,hing,gehangen|waschen:wäschst,wäscht,wusch,gewaschen|laden:lädst,lädt,lud,geladen|biegen:,,bog,gebogen|lügen:,,log,gelogen|frieren:,,fror,gefroren|' +
      'gebären:,,gebar,geboren|gießen:,,goss,gegossen|zeihen:,,zieh,geziehen|saugen:,,sog,gesogen|stinken:,,stank,gestunken|winken:,,winkte,gewinkt|wiegen:,,wog,gewogen|melken:,,molk,gemolken|schwören:,,schwor,geschworen|bewegen:,,bewegte,bewegt').split('|').forEach(function (r) {
      var a = r.split(':'), b = a[1].split(','); GT[a[0]] = { p2: b[0] || null, p3: b[1] || null, pt: b[2], pp: b[3], s: b[4] === 's' };
    });
    var SEP = ['darunter', 'darüber', 'hinzu', 'herum', 'voraus', 'zurecht', 'davon', 'dazu', 'zurück', 'zusammen', 'heran', 'herab', 'herbei', 'herauf', 'heraus', 'herein', 'hinein', 'hinauf', 'hinaus', 'hinab', 'voran', 'vorbei', 'vorüber', 'weg', 'fort', 'fest', 'los', 'nieder', 'statt', 'teil', 'wahr', 'hin', 'her', 'ab', 'an', 'auf', 'aus', 'bei', 'ein', 'mit', 'nach', 'vor', 'zu', 'um', 'dar', 'empor', 'entgegen', 'frei', 'hoch'];
    SEP.sort(function (a, b) { return b.length - a.length; });
    var INS = ['be', 'ge', 'er', 'ver', 'zer', 'ent', 'emp', 'miss', 'über', 'unter', 'durch', 'wider', 'hinter', 'wieder'];
    var NOSPLIT = { antworten: 1, ankern: 1, umarmen: 1, unterrichten: 1, übersetzen: 1, unterstützen: 1, übernehmen: 1, übertreffen: 1, umgeben: 1, umringen: 1, beantworten: 1, anordnen: 0 };
    function splitPre(v) { /* → {sep, ins, base, irr} */
      var irr = null, base = v, pre = '';
      Object.keys(GT).forEach(function (k) { if (v.length >= k.length && v.slice(-k.length) === k && (!irr || k.length > irr.length)) irr = k; });
      if (irr) { base = irr; pre = v.slice(0, -irr.length); }
      else if (NOSPLIT[v]) return { sep: '', ins: '', base: v, irr: null, nos: /^(über|unter|um|be)/.test(v) ? 1 : 0 };
      else { for (var i = 0; i < SEP.length; i++) { var s = SEP[i]; if (v.indexOf(s) === 0 && v.length - s.length >= 5) { var rest = v.slice(s.length), ins0 = ''; INS.forEach(function (x) { if (rest.indexOf(x) === 0 && rest.length - x.length >= 4 && x.length > ins0.length) ins0 = x; }); return { sep: s, ins: ins0, base: rest.slice(ins0.length), irr: null }; } }
        for (var j = 0; j < INS.length; j++) { var x = INS[j]; if (v.indexOf(x) === 0 && v.length - x.length >= 4) return { sep: '', ins: x, base: v.slice(x.length), irr: null }; } }
      var sep = '', ins = '';
      if (pre) {
        if (NOSPLIT[v]) return { sep: '', ins: pre, base: base, irr: irr };
        INS.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (x) { if (!ins && pre.slice(-x.length) === x && (pre.length === x.length || SEP.indexOf(pre.slice(0, -x.length)) >= 0)) ins = x; });
        sep = pre.slice(0, pre.length - ins.length);
      }
      return { sep: sep, ins: ins, base: base, irr: irr };
    }
    function wStem(v) { return /[^e]n$/.test(v) && !/en$/.test(v) ? v.slice(0, -1) : /(el|er)n$/.test(v) ? v.slice(0, -1) : v.replace(/e?n$/, ''); }
    function needE(st) { return /([dt]|[bcdfgkpt][mn]|ch[mn])$/.test(st); }
    function gPres(v, p) { /* Präsens, p 0–5 → [Verbform, abgetrenntes Präfix] */
      var sp = splitPre(v), g = sp.irr ? GT[sp.irr] : null, pre = sp.ins, f;
      if (g && g.pr) f = g.pr[p];
      else {
        var b = sp.irr || sp.base, st = wStem(b), e = needE(st), sib = /(s|ß|z|x)$/.test(st), elr = /(el|er)$/.test(st);
        f = [elr ? st.replace(/e(l|r)$/, 'e$1e') : st + 'e', st + (e ? 'est' : sib ? 't' : 'st'), st + (e ? 'et' : 't'), b, st + (e ? 'et' : 't'), b][p];
        if (g && p === 1 && g.p2) f = g.p2; if (g && p === 2 && g.p3) f = g.p3; if (g && p === 1 && !g.p2 && g.p3 && !/st$/.test(g.p3)) f = g.p3.replace(/t$/, 'st');
        if (g && p === 2 && !g.p3 && g.p2) f = g.p2.replace(/s?t$/, 't').replace(/sst$/, 'sst');
      }
      return [pre + f, sp.sep];
    }
    function gPret(v, p) {
      var sp = splitPre(v), g = sp.irr ? GT[sp.irr] : null, st, f;
      if (g) { st = g.pt; if (/te$/.test(st)) f = [st, st + 'st', st, st + 'n', st + 't', st + 'n'][p]; else { var e = /(s|ß|z|t|d)$/.test(st); f = [st, st + (e ? 'est' : 'st'), st, st + (/e$/.test(st) ? 'n' : 'en'), st + (/(t|d)$/.test(st) ? 'et' : 't'), st + (/e$/.test(st) ? 'n' : 'en')][p]; } }
      else { st = wStem(sp.base); st += needE(st) ? 'ete' : 'te'; f = [st, st + 'st', st, st + 'n', st + 't', st + 'n'][p]; }
      return [sp.ins + f, sp.sep];
    }
    function gPart(v) {
      var sp = splitPre(v), g = sp.irr ? GT[sp.irr] : null, pp;
      if (g) pp = g.pp; else { var st = wStem(sp.base); pp = (/ieren$/.test(sp.base) || sp.nos ? '' : 'ge') + st + (needE(st) ? 'et' : 't'); }
      if (sp.ins && /^ge/.test(pp)) pp = pp.slice(2); if (sp.nos && /^ge/.test(pp) && !g) pp = pp.slice(2);
      return sp.sep + sp.ins + pp;
    }
    function gAuxS(v) { var sp = splitPre(v); return !!(sp.irr && GT[sp.irr].s && !(sp.ins && sp.ins !== 'er' && sp.ins !== 'ver' && sp.ins !== 'ent') && !/^(an|ab)$/.test(sp.sep)); }
    function items(b) { var out = [], d = 0, cur = ''; String(b).split('').forEach(function (ch) { if (ch === '(') d++; if (ch === ')') d = Math.max(0, d - 1); if (!d && (ch === ',' || ch === ';')) { out.push(cur.trim()); cur = ''; } else cur += ch; }); out.push(cur.trim()); return out.filter(Boolean); }
    function first(b) { return items(b)[0] || ''; }
    function clean(m) { return m.replace(/\([^)]*\)/g, '').replace(/\bm\. ?(Akk|Dat|Abl|Gen|Inf|Konj|Ind)\.?/g, '').replace(/\s+/g, ' ').replace(/\bjmd[nms]?\.?|\betw\.?/g, '').trim(); }
    function vPhrase(b) { /* Bedeutung → {verb, rest, refl} */
      var cands = items(b).map(clean).filter(Boolean), m = cands[0] || '';
      var w = m.split(' '), refl = false; if (w[0] === 'sich') { refl = true; w.shift(); }
      var verb = w.pop() || ''; if (!/(n|sein|tun)$/.test(verb) || /^[A-ZÄÖÜ]/.test(verb)) return null;
      return { verb: verb, rest: w.join(' '), refl: refl, m: m };
    }
    function join() { return Array.prototype.filter.call(arguments, function (x) { return x; }).join(' '); }
    function deVerb(e, t) {
      var ph = vPhrase(e.b); if (!ph) return null;
      var p = t.p == null ? 2 : t.p, pro = PRO[p], rf = ph.refl ? REFL[p] : '', act = t.vo !== 'Pass.', mo = t.mo === 'Konj.' ? ' (Konj.)' : '';
      var fin = function (pair) { return join(pro, pair[0], rf, ph.rest, pair[1]); };
      if (t.k === 'Inf.') { if (t.t === 'Perfekt') return join(rf, ph.rest, gPart(ph.verb), gAuxS(ph.verb) ? 'sein' : 'haben') + ' (Inf. Perf.)'; return act ? join(rf, ph.rest, ph.verb) : join(ph.rest, gPart(ph.verb), 'werden'); }
      if (t.k === 'Imperativ' && e.inf === 'nolle') return t.nu === 'Pl.' ? 'nicht … (Inf.)! (ihr)' : 'nicht … (Inf.)!';
      if (t.k === 'Imperativ') { var im = t.nu === 'Pl.' ? gPres(ph.verb, 4) : gPres(ph.verb, 1); var f0 = t.nu === 'Pl.' ? im[0] : (GT[ph.verb] && GT[ph.verb].pr ? ph.verb === 'sein' ? 'sei' : im[0].replace(/s?t$/, '') : im[0].replace(/e?s?t$/, '')); return join(f0, rf ? (t.nu === 'Pl.' ? 'euch' : 'dich') : '', ph.rest, im[1]) + '!'; }
      if (!act) {
        var pp = gPart(ph.verb);
        if (t.t === 'Präsens') return join(pro, GT.werden.pr[p], ph.rest, pp) + mo;
        if (t.t === 'Imperfekt') return join(pro, gPret('werden', p)[0], ph.rest, pp) + mo;
        if (t.t === 'Futur I') return join(pro, GT.werden.pr[p], ph.rest, pp, 'werden') + mo;
        return null;
      }
      if (t.t === 'Präsens') return fin(gPres(ph.verb, p)) + mo;
      if (t.t === 'Imperfekt' || t.t === 'Perfekt') return fin(gPret(ph.verb, p)) + mo;
      if (t.t === 'Plusquamperfekt') return join(pro, gPret(gAuxS(ph.verb) ? 'sein' : 'haben', p)[0], rf, ph.rest, gPart(ph.verb)) + mo;
      if (t.t === 'Futur I') return join(pro, GT.werden.pr[p], rf, ph.rest, ph.verb) + mo;
      if (t.t === 'Futur II') return join(pro, GT.werden.pr[p], rf, ph.rest, gPart(ph.verb), gAuxS(ph.verb) ? 'sein' : 'haben') + mo;
      return null;
    }
    function dePart(e, t) {
      var ph = vPhrase(e.b); if (!ph) return first(e.b);
      if (t.k === 'PPA') return join(ph.rest, ph.verb + 'd');
      if (t.k === 'PPP') return join(ph.rest, gPart(ph.verb));
      if (t.k === 'PPP (Deponens)') return join(ph.rest, ph.refl ? 'sich' : '', gPart(ph.verb)) + ' (habend)';
      if (t.k === 'PFA') return 'einer, der ' + join(ph.rest, ph.verb) + ' wird';
      if (t.k === 'Gerundium') return 'das ' + ph.verb.charAt(0).toUpperCase() + ph.verb.slice(1);
      if (t.k === 'Gerundivum') return 'zu ' + join(ph.rest, gPart(ph.verb)) + ' (muss ' + gPart(ph.verb) + ' werden)';
      return ph.m;
    }
    function tagLabel(t, e) {
      if (t.x) return { x: 'Wort ohne Formen', v: 'unveränderlich', n: 'Vokabel', a: 'Vokabel', p: 'Vokabel', ph: 'Wendung' }[e.pos] || '';
      if (t.v && t.k === 'Inf.') return 'Infinitiv ' + t.t + ' ' + (t.vo === 'Akt.' ? 'Aktiv' : t.vo === 'Pass.' ? 'Passiv' : '(Deponens)');
      if (t.k === 'Imperativ') return 'Imperativ ' + (t.nu === 'Sg.' ? 'Singular' : 'Plural');
      if (t.v) return PERS[t.p] + ' ' + t.t + ' ' + (t.mo === 'Konj.' ? 'Konjunktiv ' : '') + (t.vo === 'Akt.' ? 'Aktiv' : t.vo === 'Pass.' ? 'Passiv' : '(Deponens)');
      var s = [];
      if (t.k === 'Adv.') return 'Adverb' + (t.st ? ' (' + t.st + ')' : '');
      if (t.k && t.k !== 'Lokativ') s.push(t.k === 'Komp.' ? 'Komparativ' : t.k === 'Superl.' ? 'Superlativ' : t.k);
      if (t.k === 'Lokativ') return 'Lokativ (zu Hause)';
      if (t.k === 'Supinum') return 'Supinum';
      if (t.c != null) s.push(CASES[t.c] + (t.nu ? ' ' + t.nu : ''));
      if (t.g) s.push({ m: 'm', f: 'f', n: 'n', 'm/f': 'm/f' }[t.g] || t.g);
      return s.join(' · ');
    }
    function deOf(e, t) {
      if (t.x || e.pos === 'x' || e.pos === 'ph') return clean(first(e.b)) || first(e.b);
      if (t.v) return deVerb(e, t) || first(e.b);
      if (t.k && t.k !== 'Komp.' && t.k !== 'Superl.' && t.k !== 'Adv.' && t.k !== 'Lokativ') return dePart(e, t);
      var m = clean(first(e.b));
      if (t.k === 'Komp.') return m + 'er';
      if (t.k === 'Superl.') return 'sehr ' + m + ' / der ' + m + 'ste';
      return m;
    }
    function caseQ(c) { return ['wer/was?', 'wessen?', 'wem?', 'wen/was?', 'womit/wodurch/wann/wo?'][c]; }

    /* ---------- Analyse ---------- */
    function look(tok) {
      var n = N(tok), out = [];
      (FORMS[n] || []).forEach(function (v) { out.push({ e: E[Math.floor(v / 4096)], t: TAGS[v % 4096] }); });
      if (!out.length && n.length > 4) [['que', 'und'], ['ne', '(Frage)'], ['ue', 'oder']].some(function (en) {
        if (n.slice(-en[0].length) !== en[0]) return false; var r = look(tok.slice(0, -en[0].length)); if (!r.length) return false;
        r.forEach(function (a) { a.enc = en[0] === 'ue' ? 've' : en[0]; a.encDe = en[1]; }); out = r; return true;
      });
      return out;
    }
    function score(a, prev) {
      var t = a.t, s = 0;
      if (t.x) s += 3; else if (t.v && !t.k) s += 3; else if (a.e.pos === 'n' || a.e.pos === 'p') s += 2.2; else if (a.e.pos === 'a') s += 2; else s += 1.2;
      if (t.k === 'Imperativ') s -= 1.2; if (t.c === 5) s -= 0.8; if (a.e.pos === 'p' && /^qu[iī], quae/.test(a.e.f) && t.g && t.g !== 'n') s += 0.6; if (t.k === 'Adv.') s -= 0.4; if (t.k === 'Supinum' || t.k === 'Lokativ') s -= 1.5; if (t.k === 'Gerundivum' || t.k === 'Gerundium') s -= 0.6; if (t.k === 'PFA') s -= 0.4;
      if (t.c === 0) s += 0.3; if (t.c === 3) s += 0.2; if (t.vo === 'Pass.') s -= 0.2; if (t.mo === 'Konj.') s -= 0.3; if (t.t === 'Futur II' || t.t === 'Plusquamperfekt') s -= 0.2;
      if (t.v && t.t === 'Präsens' && t.p === 2 && t.mo === 'Ind.') s += 0.15;
      if (prev && prev.rect != null) { if (t.c === prev.rect) s += 5; else if (t.c != null) s -= 0.5; }
      if (a.e.pos === 'x' && /Präp\./.test(a.e.f) && prev && prev.word) s -= 0.1;
      return s;
    }
    function rect(a) { if (!a || !/Präp\./.test(a.e.f)) return null; if (/m\. Abl\./.test(a.e.f)) return 4; if (/m\. Akk\./.test(a.e.f)) return 3; return null; }
    function tokenize(txt) { var out = [], re = /([A-Za-zÀ-ɏ̀-ͯ]+)|([.,;:!?»«„“"()–—-]+)|(\s+)/g, m; while ((m = re.exec(txt))) { if (m[1]) out.push({ w: m[1] }); else if (m[2]) out.push({ p: m[2] }); } return out; }
    function analyze(txt, choice) {
      choice = choice || {};
      var toks = tokenize(txt), words = [], i;
      toks.forEach(function (t, k) { if (t.w) { t.i = words.length; words.push(t); } });
      /* Wendungen */
      for (i = 0; i < words.length; i++) {
        var best = null;
        PHR.forEach(function (ph) {
          if (i + ph.w.length > words.length || (best && best.w.length >= ph.w.length)) return;
          for (var j = 0; j < ph.w.length; j++) { var tw = N(words[i + j].w), pw = ph.w[j]; if (tw === pw) continue; var ok = j === ph.w.length - 1 && look(words[i + j].w).some(function (a) { return a.e.inf === pw; }); if (!ok) return; }
          best = ph;
        });
        if (best && choice['ph' + i] !== false) { words[i].phrase = best; words[i].span = best.w.length; for (var j2 = 1; j2 < best.w.length; j2++) words[i + j2].inPhrase = i; i += best.w.length - 1; }
      }
      var prev = null;
      words.forEach(function (w, k) {
        if (w.inPhrase != null) return;
        w.opts = look(w.w);
        var pr0 = prev;
        w.opts.forEach(function (a) { a.s = score(a, pr0); });
        w.opts.sort(function (a, b) { return b.s - a.s; });
        /* doppelte Deutungen gleicher Vokabel + gleiche Bedeutung zusammenfassen */
        var seen = {}; w.opts = w.opts.filter(function (a) { var key = a.e.f + '|' + tagLabel(a.t, a.e); if (seen[key]) return false; seen[key] = 1; return true; });
        w.sel = choice[k] != null && w.opts[choice[k]] ? choice[k] : 0;
        var a = w.opts[w.sel]; prev = a ? { rect: rect(a), word: 1 } : null;
      });
      /* PPP + Form von esse → Perfekt/Plusquamperfekt Passiv bzw. Deponens */
      words.forEach(function (w, k) {
        var a = w.opts && w.opts[w.sel]; if (!a || !/^PPP/.test(a.t.k || '') || a.t.c !== 0) return;
        [k + 1, k - 1].some(function (j) {
          var o = words[j]; if (!o || !o.opts) return false; var b = o.opts[o.sel];
          if (!b || !b.t.v || b.e.inf !== 'esse' || b.t.k) return false;
          var dep = a.t.k === 'PPP (Deponens)', ph = vPhrase(a.e.b); if (!ph) return false;
          var p = b.t.p, pro = PRO[p], pp = gPart(ph.verb), rf = ph.refl ? REFL[p] : '', mo = b.t.mo === 'Konj.' ? ' (Konj.)' : '', de;
          if (b.t.t === 'Präsens') de = dep ? join(pro, gPret(ph.verb, p)[0], rf, ph.rest, gPret(ph.verb, p)[1]) : join(pro, gPret('werden', p)[0], ph.rest, pp);
          else if (b.t.t === 'Imperfekt') de = dep ? join(pro, gPret(gAuxS(ph.verb) ? 'sein' : 'haben', p)[0], rf, ph.rest, pp) : join(pro, gPret('sein', p)[0], ph.rest, pp, 'worden');
          else if (b.t.t === 'Futur I') de = dep ? join(pro, GT.werden.pr[p], rf, ph.rest, pp, gAuxS(ph.verb) ? 'sein' : 'haben') : join(pro, GT.werden.pr[p], ph.rest, pp, 'worden sein');
          else return false;
          w.combo = { de: de + mo, lab: (b.t.t === 'Präsens' ? 'Perfekt' : b.t.t === 'Imperfekt' ? 'Plusquamperfekt' : 'Futur II') + (dep ? ' (Deponens)' : ' Passiv') + ' mit ' + o.w, with: j }; o.comboOf = k; return true;
        });
      });
      var outToks = toks.map(function (t) {
        if (t.p) return { p: t.p };
        var w = words[t.i]; if (w.inPhrase != null) return null;
        if (w.phrase) { var ws = words.slice(t.i, t.i + w.span).map(function (x) { return x.w; }).join(' '); return { w: ws, i: t.i, phrase: true, e: w.phrase.ei != null ? E[w.phrase.ei] : null, de: first(E[w.phrase.ei].b), lab: 'Wendung' }; }
        if (w.comboOf != null) return { w: w.w, i: t.i, skip: true, opts: w.opts.map(function (o) { return { e: o.e, t: o.t, lab: tagLabel(o.t, o.e), de: deOf(o.e, o.t), q: '' }; }), sel: w.sel, de: '', lab: 'gehört zu ' + words[w.comboOf].w };
        if (!w.opts.length) return { w: w.w, i: t.i, unk: true };
        var a = w.opts[w.sel], de = w.combo ? w.combo.de : deOf(a.e, a.t);
        if (a.enc === 'que') de = 'und ' + de; else if (a.enc === 've') de = 'oder ' + de; else if (a.enc === 'ne') de += ' (?)';
        return { w: w.w, i: t.i, cs: a.t.c != null && !a.t.v && !w.combo ? CASES[a.t.c] + (a.t.nu ? ' ' + a.t.nu : '') : '', opts: w.opts.map(function (o) { return { e: o.e, t: o.t, lab: tagLabel(o.t, o.e), de: deOf(o.e, o.t), q: o.t.c != null && !o.t.k ? caseQ(o.t.c) : '' }; }), sel: w.sel, de: de, lab: w.combo ? w.combo.lab : tagLabel(a.t, a.e), q: a.t.c != null && !a.t.k ? caseQ(a.t.c) : '', enc: a.enc };
      }).filter(Boolean);
      return outToks;
    }

    /* ---------- Deutsch → Latein ---------- */
    var DSTOP = { der: 1, die: 1, das: 1, den: 1, dem: 1, des: 1, ein: 1, eine: 1, einen: 1, einem: 1, einer: 1, eines: 1, zu: 0 };
    var DIDX = null;
    function dN(s) { return String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function dIndex() {
      if (DIDX) return DIDX; DIDX = Object.create(null);
      var all = E.slice(); all.forEach(function (e, ei) {
        var b = String(e.b), variants = [b.replace(/[()]/g, ''), b.replace(/\([^)]*\)/g, ' ')];
        variants.forEach(function (v) { dN(v).split(/[^a-z]+/).forEach(function (w) { if (w.length < 2) return; var a = DIDX[w] || (DIDX[w] = []); if (a.indexOf(ei) < 0) a.push(ei); }); });
      });
      return DIDX;
    }
    function deLa(txt) {
      var I = dIndex(), out = [];
      String(txt).split(/[^A-Za-zÄÖÜäöüßÀ-ɏ]+/).filter(Boolean).forEach(function (orig) {
        var w = dN(orig); if (!w) return;
        if (DSTOP[w]) { out.push({ w: orig, stop: true }); return; }
        var cand = [w], hit = [];
        ['en', 'n', 'e', 'es', 's', 'er', 'em', 'st', 't', 'est', 'et', 'te', 'ten'].forEach(function (s) { if (w.length - s.length >= 3 && w.slice(-s.length) === s) { cand.push(w.slice(0, -s.length)); cand.push(w.slice(0, -s.length) + 'en'); cand.push(w.slice(0, -s.length) + 'n'); } });
        cand.push(w + 'en'); cand.push(w + 'n');
        cand.forEach(function (c, k) { (I[c] || []).forEach(function (ei) { if (!hit.some(function (h) { return h.ei === ei; })) hit.push({ ei: ei, r: k === 0 ? 0 : 1 }); }); });
        hit.forEach(function (h) { var its = items(E[h.ei].b).map(function (x) { return dN(clean(x)); }), its2 = items(E[h.ei].b).map(function (x) { return dN(x.replace(/[()]/g, '')); }), all = its.concat(its2);
          h.q = all.some(function (x) { return cand.indexOf(x) >= 0; }) ? 0 : dN(clean(first(E[h.ei].b))).split(/[^a-z]+/).some(function (x) { return cand.indexOf(x) >= 0; }) ? 1 : all.some(function (x) { return x.split(/[^a-z]+/).some(function (y) { return cand.indexOf(y) >= 0; }); }) ? 2 : 3;
          h.cap = /^[A-ZÄÖÜ]/.test(E[h.ei].f) ? 1 : 0; });
        hit.sort(function (a, b) { return (a.q - b.q) || (a.r - b.r) || (a.cap - b.cap) || (E[a.ei].f.length - E[b.ei].f.length); });
        out.push({ w: orig, hits: hit.slice(0, 8).map(function (h) { return E[h.ei]; }), more: Math.max(0, hit.length - 8) });
      });
      return out;
    }
    /* Vokabelsuche: gebeugte Form bestimmen → [{w, f, b, src, enc, labs: ['Dat./Abl. Pl. (m/f/n)', …]}], je Vokabel zusammengefasst */
    function formen(txt) {
      var out = [], W = String(txt).split(/[^A-Za-zÀ-ɏ\u0300-\u036f]+/).filter(function (w) { return w.length > 1; }).slice(0, 6);
      W.forEach(function (w) {
        var by = [];
        look(w).forEach(function (a) { if (a.t.x && W.length < 2) return; /* unveränderliche Wörter findet schon die normale Suche */ var g = by.find(function (x) { return x.e === a.e; }); if (!g) by.push(g = { e: a.e, t: [], enc: a.enc || '' }); g.t.push(a.t); });
        by.forEach(function (g) {
          var labs = [], L = {}, G = [];
          var ts = g.t.filter(function (t) { return t.c !== 5; }); if (!ts.length) ts = g.t; /* Vokativ nur nennen, wenn es sonst nichts gibt */
          ts.forEach(function (t) {
            if (t.v || t.c == null || t.k === 'Adv.' || t.k === 'Lokativ') { var l = tagLabel(t, g.e); if (l && labs.indexOf(l) < 0) labs.push(l); return; }
            var k = (t.k || '') + '|' + (t.st || '') + '|' + t.c + '|' + (t.nu || ''), x = L[k]; if (!x) { x = L[k] = { k: t.k || '', c: t.c, nu: t.nu || '', g: [] }; G.push(x); }
            String(t.g || '').split('/').forEach(function (y) { if (y && x.g.indexOf(y) < 0) x.g.push(y); });
          });
          /* gleiche Zahl und gleiches Geschlecht: Fälle zusammenfassen */
          var M = []; G.forEach(function (x) { var gs = ['m', 'f', 'n'].filter(function (y) { return x.g.indexOf(y) >= 0; }).join('/'), y = M.find(function (z) { return z.k === x.k && z.nu === x.nu && z.g === gs; }); if (!y) M.push(y = { k: x.k, nu: x.nu, g: gs, c: [] }); y.c.push(x.c); });
          M.forEach(function (x) { var kn = x.k === 'Komp.' ? 'Komparativ' : x.k === 'Superl.' ? 'Superlativ' : x.k; labs.push((kn ? kn + ' · ' : '') + x.c.sort().map(function (c) { return CASES[c]; }).join('/') + (x.nu ? ' ' + x.nu : '') + (x.g && g.e.pos !== 'n' ? ' (' + x.g + ')' : '')); });
          if (labs.length) out.push({ w: w, f: g.e.f, b: g.e.b, src: (g.e.srcs || [g.e.src]).filter(Boolean).join(', '), enc: g.enc, labs: labs });
        });
      });
      return out;
    }
    return { formen: formen, analyze: analyze, deLa: deLa, stats: { entries: E.length, forms: Object.keys(FORMS).length }, N: N, _E: E, _FORMS: FORMS, _TAGS: TAGS, _look: look, _gPres: gPres, _gPret: gPret, _gPart: gPart };
  }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { Engine: Engine }; return; }

  /* ---------- Fenster ---------- */
  var D = {}; try { D = JSON.parse(document.getElementById('app-data').textContent); } catch (e) {}
  var LAT = (D.practice || []).find(function (x) { return x.subject === 'Latein'; }); if (!LAT) return;
  var CARDS = []; (LAT.sets || []).forEach(function (s) { (s.cards || []).forEach(function (c) { if (c.f && c.b && !c.x) CARDS.push(c); }); });
  var ENG = null, dlg = null, ui = { dir: 'la', txt: '', ch: {}, open: -1 };
  function eng() { return ENG || (ENG = Engine(CARDS)); }
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var css = document.createElement('style');
  css.textContent = '#lueDlg{position:fixed;inset:0;z-index:70;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}@media (min-width:700px){#lueDlg{align-items:center}}' +
    '#lueDlg .sh{background:var(--bg);color:var(--ink);width:min(720px,100%);max-height:94vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(18px + env(safe-area-inset-bottom));box-sizing:border-box;font-size:15px;line-height:1.5;position:relative}@media (min-width:700px){#lueDlg .sh{border-radius:20px}}' +
    '#lueDlg .hd{display:flex;align-items:center;gap:8px}#lueDlg .hd h3{flex:1;margin:0;font-size:19px}#lueDlg .x{all:unset;cursor:pointer;font-size:28px;padding:0 8px}' +
    '#lueDlg .seg{display:flex;gap:6px;margin:10px 0}#lueDlg .seg button{flex:1;font:inherit;font-weight:600;min-height:40px;border-radius:12px;border:1.5px solid var(--line);background:var(--card);color:inherit;cursor:pointer}#lueDlg .seg button[aria-pressed=true]{border-color:var(--blue);background:var(--blue);color:#fff}' +
    '#lueDlg textarea{width:100%;box-sizing:border-box;font:inherit;font-size:17px;min-height:84px;padding:10px 12px;border:1.5px solid var(--line);border-radius:12px;background:var(--card);color:inherit;resize:vertical}' +
    '#lueDlg .b{font:inherit;font-weight:600;min-height:40px;padding:6px 14px;border-radius:12px;border:1.5px solid var(--blue);background:var(--card);color:var(--blue);cursor:pointer}#lueDlg .row{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;align-items:center}' +
    '#lueDlg .out{margin-top:14px;border-radius:14px;padding:12px 14px;background:color-mix(in srgb,var(--blue) 9%,var(--card));border:1.5px solid color-mix(in srgb,var(--blue) 40%,var(--line))}#lueDlg .out .de{font-size:18px;line-height:1.6}#lueDlg .out .de .u{color:var(--red);text-decoration:underline dotted}#lueDlg .out .de .cs{font-size:11px;color:var(--soft);vertical-align:sub;margin-left:2px;white-space:nowrap}' +
    '#lueDlg .meta{color:var(--soft);font-size:13px}#lueDlg .wl{display:flex;flex-direction:column;gap:6px;margin-top:12px}' +
    '#lueDlg .w{border:1.5px solid var(--line);border-radius:12px;background:var(--card);padding:8px 12px}#lueDlg .w.unk{border-color:var(--red)}#lueDlg .w .top{display:flex;gap:10px;align-items:baseline;flex-wrap:wrap}#lueDlg .w .la{font-weight:700;font-size:17px}#lueDlg .w .ge{flex:1;min-width:140px}' +
    '#lueDlg .w .alt{all:unset;cursor:pointer;color:var(--blue);font-size:13px;font-weight:600}#lueDlg .opts{display:flex;flex-direction:column;gap:4px;margin-top:6px}#lueDlg .opts button{all:unset;cursor:pointer;box-sizing:border-box;border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:14px}#lueDlg .opts button span.ol{all:unset;color:var(--soft);font-size:13px}#lueDlg .opts button[aria-pressed=true]{border-color:var(--blue);background:color-mix(in srgb,var(--blue) 10%,var(--card))}' +
    '#lueDlg .vk{font-size:13px;color:var(--soft)}#lueDlg .hit{display:flex;gap:8px;align-items:baseline;padding:3px 0;border-top:1px solid var(--line)}#lueDlg .hit:first-of-type{border-top:0}#lueDlg .hit b{min-width:40%}';
  document.head.appendChild(css);
  function open() { var s = load('lue-v1'); if (s && typeof s.txt === 'string') { ui.txt = s.txt; ui.dir = s.dir === 'de' ? 'de' : 'la'; } ui.ch = {}; ui.open = -1; if (!dlg) { dlg = document.createElement('div'); dlg.id = 'lueDlg'; document.body.appendChild(dlg); } draw(true); }
  function close() { if (dlg) { dlg.remove(); dlg = null; } }
  function srcOf(e) { var s = (e.srcs || [e.src]).filter(Boolean); return s.length ? s.join(', ') : ''; }
  function result() {
    var t = ui.txt.trim(); if (!t) return '<p class="meta" style="margin-top:12px">' + (ui.dir === 'la' ? 'Tipp einen lateinischen Satz ein. Jedes Wort wird mit deinen Vokabeln (WS 1–' + esc(LAT.current || '') + ' und weiter) bestimmt.' : 'Tipp deutsche Wörter ein – du bekommst die passenden lateinischen Vokabeln.') + '</p>';
    var E = eng();
    if (ui.dir === 'de') {
      return '<div class="wl">' + E.deLa(t).filter(function (r) { return !r.stop; }).map(function (r) {
        return '<div class="w' + (r.hits.length ? '' : ' unk') + '"><div class="top"><span class="la">' + esc(r.w) + '</span>' + (r.hits.length ? '' : '<span class="ge meta">nicht in deinen Vokabeln</span>') + '</div>' +
          r.hits.map(function (e) { return '<div class="hit"><b>' + esc(e.f) + '</b><span>' + esc(e.b) + ' <span class="vk">· ' + esc(srcOf(e)) + '</span></span></div>'; }).join('') + (r.more ? '<div class="meta">… und ' + r.more + ' weitere</div>' : '') + '</div>';
      }).join('') + '</div>';
    }
    var res = E.analyze(t, ui.ch), words = res.filter(function (r) { return r.w; }), known = words.filter(function (r) { return !r.unk; }).length;
    var de = '';
    res.forEach(function (r) { if (r.p) { de += esc(r.p) + ' '; return; } if (r.skip) return; de = de.replace(/ ([.,;:!?)]+) $/, '$1 '); de += r.unk ? '<span class="u">[' + esc(r.w) + ']</span> ' : esc(r.de) + (r.cs ? '<span class="cs">' + esc(r.cs) + '</span>' : '') + ' '; });
    de = de.replace(/ ([.,;:!?)»“]+)/g, '$1');
    var h = '<div class="out"><div class="meta" style="margin-bottom:4px">Wort für Wort (Satzbau und Endungen musst du selbst ordnen)</div><div class="de">' + de + '</div><div class="meta" style="margin-top:6px">' + known + ' von ' + words.length + ' Wörtern in deinen Vokabeln gefunden' + (known < words.length ? ' · rot = unbekannt' : '') + '</div></div><div class="wl">';
    res.forEach(function (r, k) {
      if (!r.w) return;
      if (r.unk) { h += '<div class="w unk"><div class="top"><span class="la">' + esc(r.w) + '</span><span class="ge meta">nicht in deinen Vokabeln (oder eine Form, die der Übersetzer nicht kennt)</span></div></div>'; return; }
      if (r.phrase) { h += '<div class="w"><div class="top"><span class="la">' + esc(r.w) + '</span><span class="ge">' + esc(r.e.b) + '</span></div><div class="vk">Wendung: ' + esc(r.e.f) + ' · ' + esc(srcOf(r.e)) + '</div></div>'; return; }
      var a = r.opts[r.sel], n = r.opts.length;
      h += '<div class="w"><div class="top"><span class="la">' + esc(r.w) + '</span><span class="ge">' + (r.skip ? '<span class="meta">' + esc(r.lab) + '</span>' : '<b>' + esc(r.de) + '</b>') + '</span>' + (n > 1 ? '<button type="button" class="alt" data-lueopt="' + r.i + '">' + (ui.open === r.i ? 'zu' : n + ' Möglichkeiten') + '</button>' : '') + '</div>' +
        '<div class="vk">' + esc(a.e.f) + ' – ' + esc(a.e.b) + '</div><div class="vk">' + esc(r.skip ? a.lab : r.lab) + (r.q ? ' · ' + esc(r.q) : '') + (r.enc ? ' · mit angehängtem -' + esc(r.enc) : '') + ' · ' + esc(srcOf(a.e)) + '</div>';
      if (ui.open === r.i) h += '<div class="opts">' + r.opts.map(function (o, j) { return '<button type="button" data-luesel="' + r.i + ':' + j + '" aria-pressed="' + (j === r.sel) + '"><b>' + esc(o.de) + '</b> <span class="ol">· ' + esc(o.lab) + ' · ' + esc(o.e.f) + '</span></button>'; }).join('') + '</div>';
      h += '</div>';
    });
    return h + '</div>';
  }
  function draw(full) {
    if (!dlg) return;
    if (full || !dlg.querySelector('#lueRes')) {
      dlg.innerHTML = '<div class="sh" role="dialog" aria-modal="true" aria-labelledby="lueH"><div class="hd"><h3 id="lueH">🏛️ Latein-Übersetzer</h3><button type="button" class="x" data-luex aria-label="Schließen">×</button></div>' +
        '<p class="meta" style="margin:2px 0 0">Arbeitet nur mit euren Vokabeln aus Campus C (' + CARDS.length + ' Karten). Formen werden aus den Stammformen gebildet. Tipp bei mehreren Möglichkeiten auf das Wort.</p>' +
        '<div class="seg" role="group" aria-label="Richtung"><button type="button" data-luedir="la" aria-pressed="' + (ui.dir === 'la') + '">Latein → Deutsch</button><button type="button" data-luedir="de" aria-pressed="' + (ui.dir === 'de') + '">Deutsch → Latein</button></div>' +
        '<textarea id="lueIn" rows="3" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + (ui.dir === 'la' ? 'z. B. Amīcī in vīllā sunt.' : 'z. B. Freund, kämpfen, Stadt') + '">' + esc(ui.txt) + '</textarea>' +
        '<div class="row"><button type="button" class="b" data-lueclr>Leeren</button>' + (ui.dir === 'la' ? '<span class="meta">Längezeichen (ā, ē …) sind nicht nötig.</span>' : '') + '</div><div id="lueRes"></div></div>';
      if (window.fixInk) try { fixInk(dlg); } catch (e) {}
      var ta = dlg.querySelector('#lueIn'); setTimeout(function () { try { ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); } catch (e) {} }, 0);
    }
    var box = dlg.querySelector('#lueRes');
    try { box.innerHTML = result(); } catch (e) { box.innerHTML = '<p class="meta">Das konnte nicht übersetzt werden.</p>'; }
  }
  var tmr = 0;
  document.addEventListener('input', function (ev) {
    if (!dlg || ev.target.id !== 'lueIn') return; ui.txt = ev.target.value; ui.ch = {}; ui.open = -1; store('lue-v1', { txt: ui.txt, dir: ui.dir });
    clearTimeout(tmr); tmr = setTimeout(function () { draw(false); }, 180);
  });
  document.addEventListener('click', function (ev) {
    var t = ev.target; if (!t.closest) return;
    if (t.closest('[data-lueopen]')) { ev.preventDefault(); open(); return; }
    if (!dlg || !dlg.contains(t)) return;
    if (t === dlg || t.closest('[data-luex]')) return close();
    var d = t.closest('[data-luedir]'); if (d) { ui.dir = d.dataset.luedir; ui.ch = {}; ui.open = -1; store('lue-v1', { txt: ui.txt, dir: ui.dir }); return draw(true); }
    if (t.closest('[data-lueclr]')) { ui.txt = ''; ui.ch = {}; ui.open = -1; store('lue-v1', { txt: '', dir: ui.dir }); return draw(true); }
    var o = t.closest('[data-lueopt]'); if (o) { var i = +o.dataset.lueopt; ui.open = ui.open === i ? -1 : i; return draw(false); }
    var s = t.closest('[data-luesel]'); if (s) { var p = s.dataset.luesel.split(':'); ui.ch[+p[0]] = +p[1]; return draw(false); }
  });
  document.addEventListener('keydown', function (ev) { if (dlg && ev.key === 'Escape') close(); });
  window.LUE = { open: open, engine: eng, formen: function (t) { try { return eng().formen(t); } catch (e) { return []; } } };
})();
