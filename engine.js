/* options-playground shared pricing + chart engine
   Used by both normal.html and pro.html so the math stays in sync. */
"use strict";

/* ========= Math ========= */
const SQRT2PI = Math.sqrt(2*Math.PI);
function normPdf(x){ return Math.exp(-0.5*x*x)/SQRT2PI; }
function normCdf(x){
  const a1=0.254829592,a2=-0.284496736,a3=1.421413741,a4=-1.453152027,a5=1.061405429,p=0.3275911;
  const sign = x<0?-1:1;
  const ax = Math.abs(x)/Math.SQRT2;
  const t = 1/(1+p*ax);
  const y = 1 - ((((a5*t+a4)*t+a3)*t+a2)*t+a1)*t*Math.exp(-ax*ax);
  return 0.5*(1+sign*y);
}
const N = normCdf, phi = normPdf;

/* Black-Scholes — price + greeks for one option */
function bs(type, S, K, tDays, sigma, r){
  const T = Math.max(tDays,1e-6)/365;
  if (sigma<=0 || T<=0){
    const intr = type==='call'?Math.max(S-K,0):Math.max(K-S,0);
    const d = type==='call'?(S>K?1:(S<K?0:0.5)):(S<K?-1:(S>K?0:-0.5));
    return {price:intr, delta:d, gamma:0, theta:0, vega:0, rho:0};
  }
  const sqT = Math.sqrt(T);
  const d1 = (Math.log(S/K) + (r + 0.5*sigma*sigma)*T)/(sigma*sqT);
  const d2 = d1 - sigma*sqT;
  const disc = Math.exp(-r*T);
  let price, delta, rho;
  if (type==='call'){
    price = S*N(d1) - K*disc*N(d2);
    delta = N(d1);
    rho = K*T*disc*N(d2)/100;
  } else {
    price = K*disc*N(-d2) - S*N(-d1);
    delta = N(d1) - 1;
    rho = -K*T*disc*N(-d2)/100;
  }
  const gamma = phi(d1)/(S*sigma*sqT);
  const theta = (-(S*phi(d1)*sigma)/(2*sqT) - r*K*disc*(type==='call'?N(d2):-N(-d2)))/365;
  const vega = S*phi(d1)*sqT/100;
  return {price, delta, gamma, theta, vega, rho};
}
function intrinsic(type, S, K){ return type==='call'?Math.max(S-K,0):Math.max(K-S,0); }

/* Gaussian random for Monte Carlo */
function gauss(){
  let u=0,v=0; while(u===0)u=Math.random(); while(v===0)v=Math.random();
  return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);
}

/* ========= Helpers ========= */
const $ = s => document.querySelector(s);
const money = (x, sign=false) => {
  if (x===null||x===undefined||isNaN(x)) return '—';
  const s = x<0?'-$':(sign?'+$':'$');
  return s + Math.abs(x).toFixed(2);
};
const num = (x, d=2) => (x===null||x===undefined||isNaN(x))?'—':x.toFixed(d);
function toast(msg){
  const t = document.getElementById('toast'); if(!t) return;
  t.textContent = msg; t.classList.add('show');
  setTimeout(()=>t.classList.remove('show'),1800);
}

/* ========= SVG payoff chart ========= */
/* Theme-aware colors for SVG charts. Reads data-theme on <html>. */
function themeColors(){
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    gridLine: dark ? '#2c2c2e' : '#e8e8ed',
    zeroLine: dark ? '#636366' : '#c7c7cc',
    dim:      dark ? '#98989d' : '#86868b',
    acc:      dark ? '#0a84ff' : '#0071e3',
    today:    dark ? '#ffd60a' : '#ff9f0a',
    strike:   dark ? '#bf5af2' : '#af52de',
    gainFill: dark ? 'rgba(48,209,89,0.14)' : 'rgba(52,199,89,0.10)',
    lossFill: dark ? 'rgba(255,69,58,0.14)' : 'rgba(255,59,48,0.10)'
  };
}

function drawPayoff(opts){
  const svg = document.getElementById(opts.id);
  const W = +svg.viewBox.baseVal.width, H = +svg.viewBox.baseVal.height;
  const C = themeColors();
  const padL=44, padR=14, padT=14, padB=30;
  const iw = W-padL-padR, ih = H-padT-padB;
  const xMin=opts.xMin, xMax=opts.xMax;
  let yMin=opts.yMin, yMax=opts.yMax;
  if (yMin===undefined||yMax===undefined){
    let lo=Infinity, hi=-Infinity; const Np=160;
    for (let i=0;i<=Np;i++){
      const x=xMin+(xMax-xMin)*i/Np;
      const yExp = opts.fExp?opts.fExp(x):0;
      const yToday = opts.fToday?opts.fToday(x):0;
      lo=Math.min(lo,yExp,yToday); hi=Math.max(hi,yExp,yToday);
    }
    const pad=(hi-lo)*0.18||1;
    yMin=Math.floor(lo-pad); yMax=Math.ceil(hi+pad);
  }
  const xPx = x => padL + (x-xMin)/(xMax-xMin)*iw;
  const yPx = y => padT + (yMax-y)/(yMax-yMin)*ih;
  const parts = [];

  const yT = niceTicks(yMin,yMax,5);
  yT.forEach(y=>{
    const py=yPx(y);
    parts.push(`<line x1="${padL}" y1="${py}" x2="${W-padR}" y2="${py}" stroke="${C.gridLine}"/>`);
    parts.push(`<text x="${padL-6}" y="${py+3}" text-anchor="end" fill="${C.dim}" font-size="10">${formatTick(y)}</text>`);
  });
  const xT = niceTicks(xMin,xMax,6);
  xT.forEach(x=>{
    const px=xPx(x);
    parts.push(`<line x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="${C.gridLine}"/>`);
    parts.push(`<text x="${px}" y="${H-padB+14}" text-anchor="middle" fill="${C.dim}" font-size="10">$${Math.round(x)}</text>`);
  });
  if (yMin<0 && yMax>0){
    const py=yPx(0);
    parts.push(`<line x1="${padL}" y1="${py}" x2="${W-padR}" y2="${py}" stroke="${C.zeroLine}" stroke-dasharray="2 2"/>`);
  }
  if (opts.strikeMarker!==undefined){
    const px=xPx(opts.strikeMarker);
    parts.push(`<line x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="${C.strike}" stroke-dasharray="3 3"/>`);
    parts.push(`<text x="${px+4}" y="${padT+10}" fill="${C.strike}" font-size="10">K=${opts.strikeMarker}</text>`);
  }
  (opts.breakevens||[]).forEach(be=>{
    if (be<xMin||be>xMax) return;
    const px=xPx(be);
    parts.push(`<circle cx="${px}" cy="${yPx(0)}" r="3.5" fill="${C.acc}"/>`);
    parts.push(`<text x="${px+5}" y="${yPx(0)-6}" fill="${C.acc}" font-size="10">BE</text>`);
  });

  if (opts.fExp){
    if (opts.fillExp!==false){
      parts.push(svgArea(opts.fExp, xMin, xMax, xPx, yPx, yPx(0), C.gainFill, C.lossFill));
    }
    parts.push(svgPath(opts.fExp, xMin, xMax, xPx, yPx, C.acc, 2.4));
  }
  if (opts.fToday){
    parts.push(svgPath(opts.fToday, xMin, xMax, xPx, yPx, C.today, 1.6, '5 3'));
  }
  parts.push(`<text x="${padL}" y="${H-4}" fill="${C.dim}" font-size="10">Spot at expiration →</text>`);

  // Drag handle
  if (opts.spotMarker!==undefined && opts.fExp){
    const px = xPx(opts.spotMarker);
    const py = yPx(opts.fExp(opts.spotMarker));
    parts.push(`<line id="${opts.id}_dragVline" x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="${C.today}" stroke-width="1" opacity="0.5"/>`);
    parts.push(`<circle id="${opts.id}_dragHandle" cx="${px}" cy="${py}" r="7" fill="${C.today}" stroke="#fff" stroke-width="2" style="cursor:grab"/>`);
    parts.push(`<text id="${opts.id}_dragReadout" x="${px+10}" y="${py-8}" fill="${C.today}" font-size="11" font-weight="600"></text>`);
  }

  svg.innerHTML = parts.join('');

  if (opts.spotMarker!==undefined && opts.fExp && opts.onDrag){
    wireDragHandle(svg, opts, xMin, xMax, padL, iw, yPx);
  }
}

function wireDragHandle(svg, opts, xMin, xMax, padL, iw, yPx){
  const handle = svg.querySelector('#'+opts.id+'_dragHandle');
  const vline = svg.querySelector('#'+opts.id+'_dragVline');
  const readout = svg.querySelector('#'+opts.id+'_dragReadout');
  if (!handle) return;
  let dragging = false;
  const startDrag = (ev)=>{
    dragging = true;
    handle.style.cursor = 'grabbing';
    ev.preventDefault();
  };
  const moveDrag = (ev)=>{
    if (!dragging) return;
    const rect = svg.getBoundingClientRect();
    const cx = (ev.touches ? ev.touches[0].clientX : ev.clientX) - rect.left;
    const W = +svg.viewBox.baseVal.width;
    const svgX = cx/rect.width*W;
    let newS = xMin + ((svgX - padL)/iw)*(xMax - xMin);
    newS = Math.max(xMin, Math.min(xMax, newS));
    const newPx = padL + (newS - xMin)/(xMax-xMin)*iw;
    const newY = yPx(opts.fExp(newS));
    handle.setAttribute('cx', newPx);
    handle.setAttribute('cy', newY);
    if (vline) vline.setAttribute('x1', newPx), vline.setAttribute('x2', newPx);
    if (readout){
      const pnl = opts.fExp(newS);
      readout.setAttribute('x', newPx+10);
      readout.setAttribute('y', newY-8);
      readout.textContent = `$${newS.toFixed(1)} → ${pnl>=0?'+':''}$${pnl.toFixed(2)}`;
    }
    opts.onDrag(newS);
  };
  const endDrag = ()=>{
    dragging = false;
    handle.style.cursor = 'grab';
  };
  handle.addEventListener('mousedown', startDrag);
  handle.addEventListener('touchstart', startDrag, {passive:false});
  window.addEventListener('mousemove', moveDrag);
  window.addEventListener('touchmove', moveDrag, {passive:false});
  window.addEventListener('mouseup', endDrag);
  window.addEventListener('touchend', endDrag);
}
function svgPath(f, xMin, xMax, xPx, yPx, color, w, dash){
  const Np=180; let d='';
  for (let i=0;i<=Np;i++){
    const x=xMin+(xMax-xMin)*i/Np;
    const y=f(x);
    if (isNaN(y)) continue;
    d += (i===0?'M':'L') + xPx(x).toFixed(1)+' '+yPx(y).toFixed(1)+' ';
  }
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" ${dash?`stroke-dasharray="${dash}"`:''}/>`;
}
function svgArea(f, xMin, xMax, xPx, yPx, zeroY, gain, loss){
  const Np=180; let gainD='', lossD='';
  for (let i=0;i<=Np;i++){
    const x=xMin+(xMax-xMin)*i/Np;
    const y=f(x); if (isNaN(y)) continue;
    const py=yPx(y);
    gainD += (i===0?'M':'L') + xPx(x).toFixed(1)+' '+(py<zeroY?py:zeroY).toFixed(1)+' ';
    lossD += (i===0?'M':'L') + xPx(x).toFixed(1)+' '+(py>zeroY?py:zeroY).toFixed(1)+' ';
  }
  gainD += `L ${xPx(xMax).toFixed(1)} ${zeroY} L ${xPx(xMin).toFixed(1)} ${zeroY} Z`;
  lossD += `L ${xPx(xMax).toFixed(1)} ${zeroY} L ${xPx(xMin).toFixed(1)} ${zeroY} Z`;
  return `<path d="${gainD}" fill="${gain}"/><path d="${lossD}" fill="${loss}"/>`;
}
function niceTicks(lo, hi, n){
  const range = hi-lo; if (range<=0) return [lo];
  const step0 = range/n;
  const mag = Math.pow(10, Math.floor(Math.log10(step0)));
  const norm = step0/mag;
  let step;
  if (norm<1.5) step=1; else if (norm<3) step=2; else if (norm<7) step=5; else step=10;
  step*=mag;
  const start = Math.ceil(lo/step)*step;
  const out=[];
  for (let v=start; v<=hi+1e-9; v+=step) out.push(Math.round(v*100)/100);
  return out;
}
function formatTick(y){
  if (Math.abs(y)>=1000) return (y/1000).toFixed(1)+'k';
  if (Math.abs(y)>=10) return Math.round(y).toString();
  return y.toFixed(1);
}

/* ========= Market events (for animated scenario paths) ========= */
/* Each event is a ~20-day market regime: drift, vol multiplier, IV regime, and
   optional one-shot spot jump (gap/earnings). Used by the Pro Playground and
   Strategy Builder to animate how a position reacts to a market event. */
const MARKET_EVENTS = {
  bullish: {
    name:'Bullish breakout', icon:'📈',
    desc:'Stock trends up. Calls gain, puts bleed.',
    days:20,
    // drift/vol/iv are ranges — each run picks a random magnitude within them,
    // so two "bullish breakouts" aren't identical. Drift is strong enough to
    // actually show through over a ~20-day window (per-day vol noise otherwise
    // drowns it out).
    driftMin:1.8, driftMax:3.2, volMulMin:1.05, volMulMax:1.35, ivMulMin:0.95, ivMulMax:1.20,
    jump:null
  },
  bearish: {
    name:'Bearish sell-off', icon:'📉',
    desc:'Stock trends down. Vol spikes as it falls.',
    days:20,
    driftMin:-3.5, driftMax:-2.0, volMulMin:1.20, volMulMax:1.55, ivMulMin:1.15, ivMulMax:1.45,
    jump:null
  },
  sideways: {
    name:'Sideways', icon:'↔️',
    desc:'Stock chops flat. Theta is your friend (or enemy).',
    days:25,
    driftMin:-0.3, driftMax:0.3, volMulMin:0.70, volMulMax:0.95, ivMulMin:0.80, ivMulMax:1.00,
    jump:null
  },
  vol_spike: {
    name:'Volatility spike', icon:'🌊',
    desc:'Realized vol soars. IV follows. Stock whipsaws.',
    days:18,
    driftMin:-0.4, driftMax:0.4, volMulMin:1.40, volMulMax:1.90, ivMulMin:1.35, ivMulMax:1.70,
    jump:null
  },
  iv_crush: {
    name:'IV crush', icon:'💨',
    desc:'IV collapses after an event. Option prices fall even if spot didn\'t move.',
    days:14,
    driftMin:-0.2, driftMax:0.5, volMulMin:0.80, volMulMax:1.00, ivMulMin:0.30, ivMulMax:0.55,
    jump:null
  },
  earnings: {
    name:'Earnings', icon:'📊',
    desc:'Big move on day 1 + IV crush. The classic earnings reaction.',
    days:18,
    driftMin:-0.3, driftMax:0.3, volMulMin:1.00, volMulMax:1.25, ivMulMin:0.40, ivMulMax:0.60,
    // gap magnitude + direction randomized per run — can gap up or down
    jump:{onDay:1, magMin:-0.14, magMax:0.14}
  },
  gap_up: {
    name:'Gap up', icon:'⬆️',
    desc:'Overnight gap up on day 1. Bypasses intraday stops.',
    days:18,
    driftMin:0.3, driftMax:0.9, volMulMin:0.95, volMulMax:1.15, ivMulMin:1.00, ivMulMax:1.25,
    jump:{onDay:1, magMin:0.05, magMax:0.13}
  },
  gap_down: {
    name:'Gap down', icon:'⬇️',
    desc:'Overnight gap down on day 1. Long options get hit.',
    days:18,
    driftMin:-0.9, driftMax:-0.3, volMulMin:0.95, volMulMax:1.15, ivMulMin:1.05, ivMulMax:1.30,
    jump:{onDay:1, magMin:-0.13, magMax:-0.05}
  },
  fed_shock: {
    name:'Fed shock', icon:'🏛️',
    desc:'Rate surprise on day 1. Spot drops, IV spikes.',
    days:18,
    driftMin:-1.2, driftMax:-0.4, volMulMin:1.10, volMulMax:1.40, ivMulMin:1.25, ivMulMax:1.60,
    jump:{onDay:1, magMin:-0.08, magMax:-0.02}
  },
  mean_revert: {
    name:'Mean revert', icon:'🌤️',
    desc:'Vol calms, IV mean-reverts lower. Theta becomes your friend.',
    days:20,
    driftMin:-0.2, driftMax:0.4, volMulMin:0.60, volMulMax:0.85, ivMulMin:0.65, ivMulMax:0.85,
    jump:null
  }
};

/* Generate a full path (array of {day, spot, iv}) for an event starting from
   {startSpot, startIV, baseVol}. Each run samples drift/vol/iv multipliers from
   the event's ranges, so two runs of the same category differ in magnitude. */
function generateEventPath(eventKey, startSpot, startIV, baseVol){
  const ev = MARKET_EVENTS[eventKey];
  if (!ev) throw new Error('unknown event '+eventKey);
  // sample per-run magnitudes
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const drift = rand(ev.driftMin, ev.driftMax);
  const volMul = rand(ev.volMulMin, ev.volMulMax);
  const ivMul = rand(ev.ivMulMin, ev.ivMulMax);
  let jumpMag = null;
  if (ev.jump){
    // jump.mag can be negative (gap_down/fed_shock) or a signed range (earnings ±)
    jumpMag = rand(ev.jump.magMin, ev.jump.magMax);
  }
  const path = [];
  let S = startSpot;
  let iv = startIV;
  const vol = baseVol * volMul;
  for (let d=0; d<=ev.days; d++){
    path.push({day:d, spot:S, iv});
    if (d < ev.days){
      if (ev.jump && d === ev.jump.onDay){
        // gap jump with a little noise around the sampled magnitude
        S = S * (1 + jumpMag + (Math.random()-0.5)*0.03);
      } else {
        const dt = 1/365;
        S = S * Math.exp((drift - 0.5*vol*vol)*dt + vol*Math.sqrt(dt)*gauss());
      }
      const targetIV = startIV * ivMul;
      iv = iv + (targetIV - iv) * 0.15;
      iv = Math.max(0.05, Math.min(1.5, iv));
    }
  }
  // attach the realized magnitudes so callers can display them if they want
  return {path, event:ev, realized:{drift, volMul, ivMul, jumpMag}};
}

/* expose to window */
window.bs = bs;
window.intrinsic = intrinsic;
window.gauss = gauss;
window.$ = $;
window.money = money;
window.num = num;
window.toast = toast;
window.drawPayoff = drawPayoff;
window.niceTicks = niceTicks;
window.formatTick = formatTick;
window.themeColors = themeColors;
window.MARKET_EVENTS = MARKET_EVENTS;
window.generateEventPath = generateEventPath;
