import { Monzo, ExactPhase, Rational, PRESETS, runSelfTests, rationalToNumber } from './exact-core.js';

const $ = s => document.querySelector(s);
const state = {
  voices: PRESETS.slice(0, 4).map((p, i) => ({ id: crypto.randomUUID(), name: p.name, monzo: p.monzo, enabled: true })),
  audio: null, node: null, analyser: null, scopeData: null, raf: 0
};

function approxRatio(r) { return rationalToNumber(r.num, r.den); }
function transposition() { return Monzo.parse($('#transpose').value); }
function effectiveMonzo(v) { return Monzo.from(v.monzo).transpose(transposition()); }
function baseRational() {
  const raw = $('#baseHz').value.trim();
  if (!/^\d+(?:\.\d+)?$/.test(raw)) throw new Error('基準周波数は正の有限小数で入力してください');
  const [whole, frac = ''] = raw.split('.');
  return new Rational(BigInt(whole + frac), 10n ** BigInt(frac.length));
}
function renderPresets() {
  $('#presets').innerHTML = '';
  PRESETS.forEach(p => {
    const b = document.createElement('button'); b.textContent = `+ ${p.name}`;
    b.onclick = () => { state.voices.push({ id: crypto.randomUUID(), name: p.name, monzo: p.monzo, enabled: true }); renderVoices(); syncEngine(); };
    $('#presets').append(b);
  });
}
function renderVoices() {
  const root = $('#voices'); root.innerHTML = '';
  let base; try { base = baseRational(); } catch { base = new Rational(438n); }
  const sr = BigInt(state.audio?.sampleRate || 48000);
  state.voices.forEach(v => {
    const row = document.createElement('div'); row.className = 'voice'; row.dataset.id = v.id;
    let ratio, phase;
    try { ratio = effectiveMonzo(v).ratio(); phase = ExactPhase.fromFrequencyRatio(base.num, base.den, ratio, sr); }
    catch { ratio = new Rational(0n); phase = new ExactPhase(new Rational(0n)); }
    row.innerHTML = `<input class="toggle" type="checkbox" ${v.enabled?'checked':''} aria-label="${v.name}を有効化">
      <div class="voice-name"><input class="name" value="${escapeHtml(v.name)}" aria-label="名称"><input class="monzo" value="${v.monzo.join(', ')}" aria-label="Monzo"></div>
      <span class="ratio">${ratio}</span><span class="hz">${(approxRatio(base)*approxRatio(ratio)).toFixed(6)} Hz</span>
      <span class="phase">ζ<sub>${phase.order}</sub><sup class="exp">${phase.exponent}</sup></span><button class="remove" aria-label="削除">×</button>`;
    row.querySelector('.toggle').onchange = e => { v.enabled = e.target.checked; syncEngine(); };
    row.querySelector('.name').onchange = e => { v.name = e.target.value; };
    row.querySelector('.monzo').onchange = e => {
      try { v.monzo = Monzo.parse(e.target.value).exponents.map(Number); renderVoices(); syncEngine(); }
      catch (err) { e.target.setCustomValidity(err.message); e.target.reportValidity(); }
    };
    row.querySelector('.remove').onclick = () => { state.voices = state.voices.filter(x => x.id !== v.id); renderVoices(); syncEngine(); };
    root.append(row);
  });
}
function escapeHtml(s) { const d = document.createElement('div'); d.textContent = s; return d.innerHTML; }
function config() {
  const base = baseRational();
  return { type:'config', baseNum:base.num.toString(), baseDen:base.den.toString(), gain:Number($('#gain').value), voices:state.voices.map(v => ({...v, monzo:effectiveMonzo(v).exponents.map(String)})) };
}
function syncEngine() { if (state.node) { try { state.node.port.postMessage(config()); } catch (e) { console.error(e); } } renderVoices(); }

async function startAudio() {
  if (!state.audio) {
    state.audio = new AudioContext({ latencyHint:'interactive' });
    await state.audio.audioWorklet.addModule('./engine-worklet.js');
    state.node = new AudioWorkletNode(state.audio, 'exact-ji-renderer', { outputChannelCount:[2] });
    state.analyser = state.audio.createAnalyser(); state.analyser.fftSize = 2048;
    state.scopeData = new Float32Array(state.analyser.fftSize);
    state.node.connect(state.analyser).connect(state.audio.destination);
    state.node.port.onmessage = ({ data }) => {
      if (data.type !== 'state') return;
      $('#clock').textContent = BigInt(data.clock).toLocaleString('ja-JP');
      data.voices.forEach(p => { const el = document.querySelector(`.voice[data-id="${p.id}"] .exp`); if (el) el.textContent = p.exponent; });
    };
    $('#sampleRate').textContent = `${state.audio.sampleRate.toLocaleString()} samples/s（実測）`;
  }
  await state.audio.resume(); state.node.port.postMessage(config());
  $('#start').disabled = true; $('#stop').disabled = false; drawScope(); renderVoices(); runTests();
}
async function stopAudio() { if (state.audio) await state.audio.suspend(); cancelAnimationFrame(state.raf); $('#start').disabled=false; $('#stop').disabled=true; }
function drawScope() {
  if (!state.analyser || state.audio.state !== 'running') return;
  state.analyser.getFloatTimeDomainData(state.scopeData);
  const canvas=$('#scope'), ctx=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  ctx.fillStyle='#050a0e';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#132b37';ctx.lineWidth=1;
  for(let x=0;x<w;x+=w/8){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}for(let y=0;y<h;y+=h/4){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  ctx.strokeStyle='#63e6ff';ctx.lineWidth=2;ctx.beginPath();
  state.scopeData.forEach((v,i)=>{const x=i/(state.scopeData.length-1)*w,y=(.5-v*.44)*h;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
  state.raf=requestAnimationFrame(drawScope);
}
function runTests() {
  const sr=BigInt(state.audio?.sampleRate||48000), results=runSelfTests(sr), ok=results.filter(x=>x.ok).length;
  $('#testSummary').className=`test-summary ${ok===results.length?'ok':'fail'}`; $('#testSummary').textContent=`${ok}/${results.length} PASS @ ${sr} samples/s`;
  $('#tests').innerHTML=results.map(t=>`<div class="test ${t.ok?'':'fail'}"><span>${escapeHtml(t.name)}${t.detail?`: ${escapeHtml(t.detail)}`:''}</span><b>${t.ok?'PASS':'FAIL'}</b></div>`).join('');
}
async function benchmark() {
  const btn=$('#benchmark'); btn.disabled=true; $('#benchNote').textContent='ウォームアップ後に測定しています…';
  await new Promise(r=>setTimeout(r,30));
  const voices=state.voices.map(v=>ExactPhase.fromFrequencyRatio(438n,1n,effectiveMonzo(v).ratio(),BigInt(state.audio?.sampleRate||48000)));
  const loops=Math.max(20000,Math.floor(500000/Math.max(1,voices.length)));
  for(let i=0;i<5000;i++) voices.forEach(v=>v.advance());
  const t0=performance.now(); for(let i=0;i<loops;i++) voices.forEach(v=>v.advance()); const elapsed=performance.now()-t0;
  const ops=loops*voices.length, ns=elapsed*1e6/Math.max(1,ops), sr=state.audio?.sampleRate||48000, rt=1e9/(ns*sr*Math.max(1,voices.length));
  $('#benchOps').textContent=ops.toLocaleString();$('#benchNs').textContent=ns.toFixed(1);$('#benchRt').textContent=`${rt.toFixed(2)}×`;
  $('#benchNote').textContent=`このページのメインスレッドで ${elapsed.toFixed(1)} ms 実測。AudioWorkletのスケジューリングや正弦評価は含みません。`;
  btn.disabled=false;
}

$('#start').onclick=()=>startAudio().catch(e=>alert(`音声開始に失敗しました: ${e.message}`)); $('#stop').onclick=stopAudio;
$('#addVoice').onclick=()=>{state.voices.push({id:crypto.randomUUID(),name:'custom',monzo:[0,0,0,0],enabled:true});renderVoices();syncEngine()};
$('#baseHz').onchange=syncEngine; $('#transpose').onchange=e=>{try{transposition();e.target.setCustomValidity('');syncEngine()}catch(err){e.target.setCustomValidity(err.message);e.target.reportValidity()}}; $('#gain').oninput=e=>{$('#gainOut').textContent=Number(e.target.value).toFixed(3);state.node?.port.postMessage({type:'gain',value:Number(e.target.value)})};
$('#runTests').onclick=runTests; $('#benchmark').onclick=benchmark; $('#copyApi').onclick=async()=>{await navigator.clipboard.writeText($('#apiCode').textContent);$('#copyApi').textContent='コピー済み';setTimeout(()=>$('#copyApi').textContent='コピー',1200)};
renderPresets();renderVoices();runTests();
