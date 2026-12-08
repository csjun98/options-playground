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
function drawPayoff(opts){
  const svg = document.getElementById(opts.id);
  const W = +svg.viewBox.baseVal.width, H = +svg.viewBox.baseVal.height;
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
    parts.push(`<line x1="${padL}" y1="${py}" x2="${W-padR}" y2="${py}" stroke="#21262d"/>`);
    parts.push(`<text x="${padL-6}" y="${py+3}" text-anchor="end" fill="#8b949e" font-size="10">${formatTick(y)}</text>`);
  });
  const xT = niceTicks(xMin,xMax,6);
  xT.forEach(x=>{
    const px=xPx(x);
    parts.push(`<line x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="#21262d"/>`);
    parts.push(`<text x="${px}" y="${H-padB+14}" text-anchor="middle" fill="#8b949e" font-size="10">$${Math.round(x)}</text>`);
  });
  if (yMin<0 && yMax>0){
    const py=yPx(0);
    parts.push(`<line x1="${padL}" y1="${py}" x2="${W-padR}" y2="${py}" stroke="#6e7681" stroke-dasharray="2 2"/>`);
  }
  if (opts.strikeMarker!==undefined){
    const px=xPx(opts.strikeMarker);
    parts.push(`<line x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="#bc8cff" stroke-dasharray="3 3"/>`);
    parts.push(`<text x="${px+4}" y="${padT+10}" fill="#bc8cff" font-size="10">K=${opts.strikeMarker}</text>`);
  }
  if (opts.spotMarker!==undefined){
    const px=xPx(opts.spotMarker);
    parts.push(`<line x1="${px}" y1="${padT}" x2="${px}" y2="${H-padB}" stroke="#d29922" stroke-width="1"/>`);
    if (opts.fExp){
      parts.push(`<circle cx="${px}" cy="${yPx(opts.fExp(opts.spotMarker))}" r="4" fill="#d29922"/>`);
    }
  }
  (opts.breakevens||[]).forEach(be=>{
    if (be<xMin||be>xMax) return;
    const px=xPx(be);
    parts.push(`<circle cx="${px}" cy="${yPx(0)}" r="3.5" fill="#58a6ff"/>`);
    parts.push(`<text x="${px+5}" y="${yPx(0)-6}" fill="#58a6ff" font-size="10">BE</text>`);
  });

  if (opts.fExp){
    if (opts.fillExp!==false){
      parts.push(svgArea(opts.fExp, xMin, xMax, xPx, yPx, yPx(0), 'rgba(63,185,80,0.10)', 'rgba(248,81,73,0.10)'));
    }
    parts.push(svgPath(opts.fExp, xMin, xMax, xPx, yPx, '#58a6ff', 2.4));
  }
  if (opts.fToday){
    parts.push(svgPath(opts.fToday, xMin, xMax, xPx, yPx, '#d29922', 1.6, '5 3'));
  }
  parts.push(`<text x="${padL}" y="${H-4}" fill="#8b949e" font-size="10">Spot at expiration →</text>`);
  svg.innerHTML = parts.join('');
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
