// Ponto gravado: [lat, lng, altitude, instante em ms]. Pausa: [inicio, fim] em ms.
function metrosEntre(a, b) {
  const r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}
// Acumula distância (m) e tempo (s), sem contar as pausas.
function percurso(pontos, pausas = []) {
  let d = 0, t = 0;
  return pontos.map((p, i) => {
    if (i) {
      const a = pontos[i - 1];
      const parado = pausas.reduce((s, [x, y]) => s + Math.max(0, Math.min(y, p[3]) - Math.max(x, a[3])), 0);
      if (!parado) d += metrosEntre(a, p);
      t += (p[3] - a[3] - parado) / 1000;
    }
    return { d, t, alt: p[2] };
  });
}
function parciais(perc) {
  const lista = [], fim = perc[perc.length - 1];
  if (!fim) return lista;
  let inicio = 0, alvo = 1000;
  for (let i = 1; i < perc.length; i++) {
    const a = perc[i - 1], b = perc[i];
    while (b.d >= alvo) {
      const t = a.t + (b.t - a.t) * (alvo - a.d) / (b.d - a.d);
      lista.push({ metros: 1000, tempo: t - inicio });
      inicio = t; alvo += 1000;
    }
  }
  const resto = fim.d - (alvo - 1000);
  if (resto >= 50) lista.push({ metros: resto, tempo: fim.t - inicio });
  return lista;
}
// Suaviza a altitude do GPS, que oscila, e ignora variações menores que 3 m.
function subida(brutas) {
  const alts = brutas.map((_, i) => { const k = Math.min(15, i, brutas.length - 1 - i), v = brutas.slice(i - k, i + k + 1); return v.reduce((s, a) => s + a, 0) / v.length; });
  let base = alts[0], ganho = 0;
  for (const a of alts) {
    if (a - base >= 3) { ganho += a - base; base = a; } else if (a < base) base = a;
  }
  return ganho;
}
// Estimativa em kcal. A pé: equações do ACSM (inclui o gasto de repouso). Bicicleta: MET pela velocidade média.
function calorias(mod, peso, metros, segundos, subiu = 0) {
  const min = segundos / 60;
  if (!(peso > 0 && metros > 0 && min > 0)) return null;
  if (mod === 'pedalada') { const v = metros / min * .06; return (v < 16 ? 4 : v < 19 ? 6.8 : v < 22.5 ? 8 : v < 26 ? 10 : 12) * peso * min / 60; }
  return peso / 200 * ((mod === 'corrida' ? .2 * metros + .9 * subiu : .1 * metros + 1.8 * subiu) + 3.5 * min);
}
const km = m => (m / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function relogio(s) {
  s = Math.max(0, Math.floor(s));
  const dois = n => String(n).padStart(2, '0'), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h}:${dois(m)}:${dois(s % 60)}` : `${m}:${dois(s % 60)}`;
}
const ritmo = (s, m) => { const r = s / (m / 1000); return r > 0 && r < 3600 ? relogio(Math.round(r)) : '–'; };
const diaISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// Aceita só um número (hoje) ou linhas "2026-12-29;8123". Devolve null se não entender.
function lerPassos(texto, hoje) {
  const linhas = texto.split('\n').map(l => l.replace(/\s*passos?\s*$/i, '').trim()).filter(Boolean), saida = {};
  if (!linhas.length) return null;
  for (const l of linhas) {
    const m = l.match(/^(\d{4}-\d{2}-\d{2})[^;]*;\s*(.+)$/), bruto = m ? m[2] : l;
    if (!m && linhas.length > 1) return null; // vários números sem data: não dá para saber qual vale
    // Ponto, vírgula ou espaço antes de 3 algarismos separa milhar; senão é decimal.
    const q = bruto.match(/^(\d{1,3}(?:([.,\s])\d{3})(?:\2\d{3})*|\d+)([.,]\d+)?$/);
    if (!q) return null;
    const n = Math.round(Number(q[1].replace(/\D/g, '') + (q[3] || '').replace(',', '.')));
    if (!(n < 200000)) return null;
    saida[m ? m[1] : hoje] = n;
  }
  return saida;
}
if (typeof module !== 'undefined') module.exports = { calorias, metrosEntre, percurso, parciais, subida, km, relogio, ritmo, diaISO, lerPassos };
