// SVG 차트 (문제 자료용 + 성과 분석용). 가는 막대, 2px 선, 툴팁(data-tip), 2개 이상 계열은 범례 표시
import { esc } from './ui.js';

export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const fmtN = (v) => (v == null ? '—' : Number(v).toLocaleString('ko-KR', { maximumFractionDigits: 1 }));

function niceScale(min, max, ticks = 5) {
  if (min === max) { max = min + 1; }
  const span = max - min; const step0 = span / ticks;
  const mag = 10 ** Math.floor(Math.log10(step0)); const norm = step0 / mag;
  const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
  const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
  const out = []; for (let v = lo; v <= hi + step / 2; v += step) out.push(Math.round(v * 1e6) / 1e6);
  return { lo, hi, ticks: out };
}

function legend(series) {
  if (series.length < 2) return '';
  return `<div class="legend">${series.map((s, i) => `<span><i style="background:${s.color || SERIES[i]}"></i>${esc(s.name)}</span>`).join('')}</div>`;
}
function frame(inner, { w, h, title }) {
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(title || '차트')}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
}

export function barChart({ labels, series, unit = '', h = 240, title = '', yFmt = fmtN, zeroBase = true, fixedTicks = null }) {
  const w = 560, padL = 48, padR = 12, padT = 14, padB = 34;
  const all = series.flatMap((s) => s.values).filter((v) => v != null);
  const sc = fixedTicks ? { lo: fixedTicks[0], hi: fixedTicks[fixedTicks.length - 1], ticks: fixedTicks }
    : niceScale(zeroBase ? Math.min(0, ...all) : Math.min(...all), Math.max(...all, 0.0001));
  const y = (v) => padT + (h - padT - padB) * (1 - (v - sc.lo) / (sc.hi - sc.lo));
  const gw = (w - padL - padR) / labels.length; const bw = Math.min(26, (gw * 0.7) / series.length);
  let g = sc.ticks.map((t) => `<line x1="${padL}" x2="${w - padR}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${padL - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${yFmt(t)}</text>`).join('');
  labels.forEach((lb, i) => {
    const cx = padL + gw * i + gw / 2;
    g += `<text x="${cx}" y="${h - 12}" class="ax" text-anchor="middle">${esc(lb)}</text>`;
    series.forEach((s, k) => {
      const v = s.values[i]; if (v == null) return;
      const x = cx - (bw * series.length + 2 * (series.length - 1)) / 2 + k * (bw + 2);
      const y0 = y(Math.max(0, sc.lo)), y1 = y(v);
      const top = Math.min(y0, y1), hh = Math.max(1, Math.abs(y1 - y0));
      g += `<path d="M${x},${top + hh} V${top + 4} Q${x},${top} ${x + 4},${top} H${x + bw - 4} Q${x + bw},${top} ${x + bw},${top + 4} V${top + hh} Z" fill="${s.color || SERIES[k]}" data-tip="${esc(lb)} · ${esc(s.name || '')}<br><b>${yFmt(v)}${esc(unit)}</b>"/>`;
      g += `<rect x="${x - 2}" y="${padT}" width="${bw + 4}" height="${h - padT - padB}" fill="transparent" data-tip="${esc(lb)} · ${esc(s.name || '')}<br><b>${yFmt(v)}${esc(unit)}</b>"/>`;
    });
  });
  g += `<line x1="${padL}" x2="${w - padR}" y1="${y(Math.max(0, sc.lo))}" y2="${y(Math.max(0, sc.lo))}" class="base"/>`;
  return `<div class="chart-box">${title ? `<div class="chart-title">${esc(title)}</div>` : ''}${legend(series)}${frame(g, { w, h, title })}</div>`;
}

export function lineChart({ labels, series, unit = '', h = 240, title = '', yFmt = fmtN, yMin, yMax }) {
  const w = 560, padL = 48, padR = 16, padT = 14, padB = 34;
  const all = series.flatMap((s) => s.values).filter((v) => v != null);
  if (!all.length) return `<div class="chart-box empty">표시할 데이터가 없습니다.</div>`;
  const sc = niceScale(yMin ?? Math.min(...all) * 0.9, yMax ?? Math.max(...all) * 1.05);
  const y = (v) => padT + (h - padT - padB) * (1 - (v - sc.lo) / (sc.hi - sc.lo));
  const x = (i) => padL + (labels.length === 1 ? (w - padL - padR) / 2 : ((w - padL - padR) * i) / (labels.length - 1));
  let g = sc.ticks.map((t) => `<line x1="${padL}" x2="${w - padR}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${padL - 6}" y="${y(t) + 4}" class="ax" text-anchor="end">${yFmt(t)}</text>`).join('');
  const step = Math.ceil(labels.length / 10);
  labels.forEach((lb, i) => { if (i % step === 0 || i === labels.length - 1) g += `<text x="${x(i)}" y="${h - 12}" class="ax" text-anchor="middle">${esc(lb)}</text>`; });
  series.forEach((s, k) => {
    const col = s.color || SERIES[k];
    let d = ''; let pen = false;
    s.values.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${x(i)},${y(v)} `; pen = true; });
    g += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    s.values.forEach((v, i) => { if (v != null) g += `<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col}" class="gap" stroke="#fff" stroke-width="2"/>`; });
  });
  // 열 단위 호버 영역(크로스헤어 대용)
  labels.forEach((lb, i) => {
    const tip = `${esc(lb)}<br>${series.map((s) => `${esc(s.name || '')} <b>${fmtN(s.values[i])}${esc(unit)}</b>`).join('<br>')}`;
    const cw = (w - padL - padR) / Math.max(1, labels.length - 1);
    g += `<rect x="${x(i) - cw / 2}" y="${padT}" width="${cw}" height="${h - padT - padB}" fill="transparent" class="hov" data-tip="${tip}"/>`;
  });
  return `<div class="chart-box">${title ? `<div class="chart-title">${esc(title)}</div>` : ''}${legend(series)}${frame(g, { w, h, title })}</div>`;
}

export function pieChart({ labels, values, title = '', unit = '%' }) {
  const w = 560, h = 240, cx = 130, cy = 120, R = 100, r0 = 56;
  const tot = values.reduce((a, b) => a + b, 0);
  let a0 = -Math.PI / 2; let g = '';
  values.forEach((v, i) => {
    const a1 = a0 + (v / tot) * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (a, rr) => `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)}`;
    g += `<path d="M${p(a0, R)} A${R},${R} 0 ${large} 1 ${p(a1, R)} L${p(a1, r0)} A${r0},${r0} 0 ${large} 0 ${p(a0, r0)} Z" fill="${SERIES[i]}" class="gap" stroke="#fff" stroke-width="2" data-tip="${esc(labels[i])}<br><b>${fmtN(v)}${esc(unit)}</b>"/>`;
    a0 = a1;
  });
  labels.forEach((lb, i) => { g += `<rect x="270" y="${40 + i * 30}" width="12" height="12" rx="3" fill="${SERIES[i]}"/><text x="290" y="${51 + i * 30}" class="lbl">${esc(lb)}  ${fmtN(values[i])}${esc(unit)}</text>`; });
  return `<div class="chart-box">${title ? `<div class="chart-title">${esc(title)}</div>` : ''}${frame(g, { w, h, title })}</div>`;
}

export function stack100({ labels, series, title = '' }) {
  const w = 560, rowH = 30, padL = 80, padR = 16, h = labels.length * (rowH + 10) + 20;
  let g = '';
  labels.forEach((lb, i) => {
    const y0 = 10 + i * (rowH + 10); let x0 = padL;
    g += `<text x="${padL - 8}" y="${y0 + rowH / 2 + 4}" class="ax" text-anchor="end">${esc(lb)}</text>`;
    series.forEach((s, k) => {
      const ww = ((w - padL - padR) * s.values[i]) / 100;
      g += `<rect x="${x0}" y="${y0}" width="${Math.max(0, ww - 2)}" height="${rowH}" rx="3" fill="${SERIES[k]}" data-tip="${esc(lb)} · ${esc(s.name)}<br><b>${s.values[i]}%</b>"/>`;
      if (ww > 34) g += `<text x="${x0 + ww / 2}" y="${y0 + rowH / 2 + 4}" text-anchor="middle" class="in">${s.values[i]}%</text>`;
      x0 += ww;
    });
  });
  return `<div class="chart-box">${title ? `<div class="chart-title">${esc(title)}</div>` : ''}${legend(series)}${frame(g, { w, h, title })}</div>`;
}

// 복합 그래프: 이중 축 대신 같은 x축을 공유하는 위(막대)·아래(선) 두 패널
export function comboChart({ labels, bars, line, title = '' }) {
  return `<div class="chart-box">${title ? `<div class="chart-title">${esc(title)}</div>` : ''}
    ${barChart({ labels, series: [{ name: bars.name, values: bars.values, color: SERIES[0] }], h: 190, title: bars.name })}
    ${lineChart({ labels, series: [{ name: line.name, values: line.values, color: SERIES[1] }], h: 170, title: line.name, unit: '%' })}
  </div>`;
}

export function renderQChart(c) {
  if (!c) return '';
  if (c.type === 'bar') return barChart({ labels: c.labels, series: c.series, unit: c.unit, title: c.title });
  if (c.type === 'line') return lineChart({ labels: c.labels, series: c.series, unit: c.unit, title: c.title });
  if (c.type === 'pie') return pieChart({ labels: c.labels, values: c.values, title: c.title, unit: c.unit });
  if (c.type === 'stack100') return stack100({ labels: c.labels, series: c.series, title: c.title });
  if (c.type === 'combo') return comboChart(c);
  return '';
}

export function renderTable(t) {
  if (!t) return '';
  return `<div class="data-table">${t.caption ? `<div class="chart-title">〈표〉 ${esc(t.caption)}</div>` : ''}<table class="qtable"><tr>${t.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${t.rows.map((r) => `<tr>${r.map((c, i) => (i === 0 ? `<th>${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</table></div>`;
}

// 히트맵: 정답률 0~1 → 빨강(낮음)–회색(65%)–파랑(높음)
const DIV_LOW = ['#ec4647', '#f28c8c', '#f6c3c3'], DIV_HIGH = ['#cce3fd', '#84b9f3', '#257de0'];
export function heatColor(v) {
  if (v == null) return 'transparent';
  if (v < 0.35) return DIV_LOW[0]; if (v < 0.5) return DIV_LOW[1]; if (v < 0.6) return DIV_LOW[2];
  if (v < 0.7) return 'var(--heat-mid)'; if (v < 0.8) return DIV_HIGH[0]; if (v < 0.9) return DIV_HIGH[1]; return DIV_HIGH[2];
}
// 진한 칸은 흰 글자, 옅은 색 칸은 검은 글자, 가운데 회색 칸은 테마 글자색
function heatText(v) {
  if (v == null) return 'var(--ink)';
  if (v < 0.35 || v >= 0.9) return '#fff';
  if (v >= 0.6 && v < 0.7) return 'var(--ink)';
  return '#191919';
}
export function heatmap({ rows, cols }) {
  return `<div class="heat-wrap"><table class="heat"><tr><th></th>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
  ${rows.map((r) => `<tr><th>${esc(r.label)}</th>${r.cells.map((c) => `<td style="background:${heatColor(c.v)};color:${heatText(c.v)}" data-tip="${esc(c.tip || '')}">${c.v == null ? '' : Math.round(c.v * 100)}</td>`).join('')}</tr>`).join('')}
  </table><div class="heat-legend"><span>정답률</span>${[0.2, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95].map((v) => `<i style="background:${heatColor(v)}"></i>`).join('')}<span>낮음 → 높음</span></div></div>`;
}
