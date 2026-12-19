/* v18-exp3 · 5-limit lattice. Ratios are source data, not note-name lookups. */
(() => {
  'use strict';
  const s = 32805 / 32768;
  const g = (3/2) * s ** (-1/8);
  const cache = new Map();
  // 2^a 3^b 5^c ↦ 2^x g^y. 12-EDO gets the homomorphic semitone map.
  function fromExponents(a,b,c) {
    if (![a,b,c].every(Number.isSafeInteger)) throw new RangeError('Non-integral exponents');
    const x = a+b+7*c, y = b-8*c;
    // g^8=128/5. Reduce y first so that unisons share exactly the same evaluation.
    const q = Math.trunc(y/8), r = y-8*q;
    const value = (2 ** (x+7*q) * 5 ** (-q)) * g ** r;
    return Object.freeze({a,b,c,x,y,value,et:12*a+19*b+28*c,id:x+':'+y});
  }
  function point(ratio) {
    if (cache.has(ratio)) return cache.get(ratio);
    if (typeof ratio!=='string' || !/^[1-9]\d*\/[1-9]\d*$/.test(ratio)) throw new TypeError('Invalid ratio');
    const parts = ratio.split('/').map(Number);
    if (!parts.every(Number.isSafeInteger)) throw new RangeError('Ratio too large');
    const e=[0,0,0];
    parts.forEach((value,i)=>{
      [2,3,5].forEach((p,k)=>{
        while (value%p===0) {value/=p; e[k]+=i===0?1:-1;}
      });
      if (value!==1) throw new RangeError('Outside 5-limit lattice: '+ratio);
    });
    const ans=fromExponents(...e); cache.set(ratio,ans); return ans;
  }
  const product=(t,k,oct=0)=>fromExponents(t.a+k.a+oct,t.b+k.b,t.c+k.c);
  function shiftFactor(mode,step,method) {
    if (![-1,0,1].includes(step) || !['ji','sch','et'].includes(mode) || !['A','B'].includes(method))
      throw new RangeError('Invalid comma setting');
    if (!step || mode==='et') return 1;
    if (mode==='ji'||method==='B') return step===1 ? 81/80 : 80/81;
    const comma=point('81/80').value;
    return step===1 ? comma : 1/comma;
  }
  // Spelling in the fifth/syntonic-comma basis. B is B-flat in German notation.
  function latticeName({b,c}) {
    const n=b+4*c, k=-c;
    const sharps=Math.floor((n+1)/7);
    const letter=['F','C','G','D','A','E','H'][n+1-7*sharps];
    const altered=sharps===-1 && letter==='H' ? 'B' :
      letter+(sharps<0?'♭'.repeat(-sharps):'×'.repeat(Math.floor(sharps/2))+'♯'.repeat(sharps%2));
    return altered+(k<0?'−'+(-k):k>0?'+'+k:'');
  }
  window.TanakaTemperament=Object.freeze({s,g,point,fromExponents,product,shiftFactor,latticeName});
})();
