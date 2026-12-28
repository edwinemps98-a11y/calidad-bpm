/* Generador de PDF propio: funciona sin internet y sin librerías. Usa Helvetica (incluida en todo lector de PDF). */
'use strict';
const ANCHOS = {n: [278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,1000,222,556,333,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,222,222,333,333,350,556,1000,333,1000,500,333,944,1000,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],
  b: [278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,1000,278,556,500,1000,556,556,333,1000,667,333,1000,1000,611,1000,1000,278,278,500,500,350,556,1000,333,1000,556,333,944,1000,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]};

/* Texto a WinAnsi: tildes y ñ se conservan; lo que la fuente no tiene (emojis) se quita. */
const CP = {'€': 128, '…': 133, '‘': 145, '’': 146, '“': 147, '”': 148, '•': 149, '–': 150, '—': 151};
function codigos(s) {
  const o = [];
  for (const ch of String(s ?? '').normalize('NFC').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/\t/g, ' ')) {
    const c = ch.codePointAt(0);
    if (CP[ch]) o.push(CP[ch]); else if ((c >= 32 && c < 127) || (c >= 160 && c < 256)) o.push(c);
  }
  return o;
}
class PDF {
  constructor(titulo) { this.W = 595.28; this.H = 841.89; this.titulo = titulo || ''; this.pags = []; this.imgs = []; this.nueva(); }
  nueva() { this.p = {c: [], i: new Set()}; this.pags.push(this.p); }
  _n(v) { return (+v).toFixed(2); }
  _col(h) { return [1, 3, 5].map(i => (parseInt(h.substr(i, 2), 16) / 255).toFixed(3)).join(' '); }
  ancho(s, tam, neg) { const a = neg ? ANCHOS.b : ANCHOS.n; return codigos(s).reduce((t, c) => t + a[c - 32], 0) * tam / 1000; }
  /* Parte un texto en líneas que entran en el ancho dado (respeta saltos y corta palabras demasiado largas). */
  lineas(s, tam, neg, w) {
    const out = [];
    for (const par of String(s ?? '').split(/\r?\n/)) {
      let l = '';
      for (let pal of par.trim().split(/\s+/)) {
        if (pal && !codigos(pal).length) continue;
        const t = l ? l + ' ' + pal : pal;
        if (this.ancho(t, tam, neg) <= w) { l = t; continue; }
        if (l) out.push(l);
        while (this.ancho(pal, tam, neg) > w && pal.length > 1) {
          let n = pal.length - 1; while (n > 1 && this.ancho(pal.slice(0, n), tam, neg) > w) n--;
          out.push(pal.slice(0, n)); pal = pal.slice(n);
        }
        l = pal;
      }
      out.push(l);
    }
    return out;
  }
  texto(x, y, s, {tam = 9, neg = false, color = '#14242a', al = 'i'} = {}) {   // y = línea base
    const w = al === 'i' ? 0 : this.ancho(s, tam, neg); if (al === 'd') x -= w; else if (al === 'c') x -= w / 2;
    const hex = codigos(s).map(c => c.toString(16).padStart(2, '0')).join('');
    this.p.c.push(`BT /${neg ? 'B' : 'N'} ${tam} Tf ${this._col(color)} rg ${this._n(x)} ${this._n(this.H - y)} Td <${hex}> Tj ET`);
  }
  caja(x, y, w, h, relleno, borde) {
    this.p.c.push(`${relleno ? this._col(relleno) + ' rg ' : ''}${borde ? this._col(borde) + ' RG 0.6 w ' : ''}${this._n(x)} ${this._n(this.H - y - h)} ${this._n(w)} ${this._n(h)} re ${relleno && borde ? 'B' : relleno ? 'f' : 'S'}`);
  }
  linea(x1, y1, x2, y2, color = '#c4d0d4', g = 0.6, guion) {
    this.p.c.push(`${this._col(color)} RG ${g} w ${guion ? '[3 2]' : '[]'} 0 d ${this._n(x1)} ${this._n(this.H - y1)} m ${this._n(x2)} ${this._n(this.H - y2)} l S [] 0 d`);
  }
  imagen(bytes, pw, ph, x, y, w, h) {
    this.imgs.push({bytes, pw, ph}); const n = this.imgs.length; this.p.i.add(n);
    this.p.c.push(`q ${this._n(w)} 0 0 ${this._n(h)} ${this._n(x)} ${this._n(this.H - y - h)} cm /I${n} Do Q`);
  }
  blob() {
    const enc = new TextEncoder(), partes = [], pos = []; let len = 0;
    const add = b => { const u = typeof b === 'string' ? enc.encode(b) : b; partes.push(u); len += u.length; };
    const nP = this.pags.length, nI = this.imgs.length, idImg = n => 5 + n, idPag = i => 6 + nI + i * 2;
    const obj = (id, dic, flujo) => { pos[id] = len; add(`${id} 0 obj\n${dic}`); if (flujo) { add('\nstream\n'); add(flujo); add('\nendstream'); } add('\nendobj\n'); };
    const hex16 = s => '<FEFF' + [...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('') + '>';
    add('%PDF-1.4\n'); add(new Uint8Array([37, 226, 227, 207, 211, 10]));
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(es-PE)>>');
    obj(2, `<</Type/Pages/Count ${nP}/Kids[${this.pags.map((_, i) => idPag(i) + ' 0 R').join(' ')}]>>`);
    obj(3, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');
    obj(4, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
    obj(5, `<</Title ${hex16(this.titulo)}/Producer(Calidad BPM)>>`);
    this.imgs.forEach((m, i) => obj(idImg(i + 1), `<</Type/XObject/Subtype/Image/Width ${m.pw}/Height ${m.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${m.bytes.length}>>`, m.bytes));
    this.pags.forEach((p, i) => {
      const x = [...p.i].map(n => `/I${n} ${idImg(n)} 0 R`).join(' '), c = enc.encode(p.c.join('\n'));
      obj(idPag(i), `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.W} ${this.H}]/Resources<</Font<</N 3 0 R/B 4 0 R>>${x ? `/XObject<<${x}>>` : ''}>>/Contents ${idPag(i) + 1} 0 R>>`);
      obj(idPag(i) + 1, `<</Length ${c.length}>>`, c);
    });
    const ini = len, tot = 6 + nI + nP * 2;
    add(`xref\n0 ${tot}\n0000000000 65535 f \n` + [...Array(tot - 1)].map((_, i) => String(pos[i + 1]).padStart(10, '0') + ' 00000 n \n').join(''));
    add(`trailer\n<</Size ${tot}/Root 1 0 R/Info 5 0 R>>\nstartxref\n${ini}\n%%EOF`);
    return new Blob(partes, {type: 'application/pdf'});
  }
}
