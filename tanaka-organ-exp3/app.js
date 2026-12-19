/* 田中正平 純正調オルガン Web試作版
 * 基準音・18調・P/O・長短調の比率は TanakaOrgan_15_18keys.py から移植。
 * 音声はWeb Audioで再合成。PythonとPCM一致ではないためiPad実機の聴感調整が必要。
 */
(() => {
  'use strict';
  const DEFAULT_C = 261.625565;
  const T=window.TanakaTemperament;
  // A single, unrounded anchor. Neither comma position changes this object.
  const DEFAULT_ANCHOR=Object.freeze({key:'C',hz:DEFAULT_C});
  let anchor=DEFAULT_ANCHOR;
  const A_SCH=T.point('5/3').value;
  const toC=(entry,mode)=>entry.key==='C' ? entry.hz :
    mode==='sch' ? entry.hz/A_SCH : Math.round(entry.hz*1e6)*3/5e6;
  const referenceC=()=>toC(anchor,state.mode);
  const latticeA=c=>state.mode==='sch'?c*A_SCH:c*5/3;
  const referenceA=()=>anchor.key==='A'?anchor.hz:latticeA(referenceC());
  let english = false;
  const text = (ja,en) => english ? en : ja;
  const modeName = minor => minor ? text('短調','minor') : text('長調','major');
  const pitchDialog = document.getElementById('pitch-dialog');
  const MAX_SHIFT = 2, MIN_SHIFT = -2;
  const TONICS = [
    ['G−1','20/27',false],['g−1','20/27',true],['A♭','64/81',false],
    ['A−1','5/6',false],['a−1','5/6',true],['b−1','640/729',true],
    ['B','8/9',false],['H−1','15/16',false],['c−1','80/81',true],
    ['C','1/1',false],['D♭','256/243',false],['D−1','10/9',false],
    ['d−1','10/9',true],['E♭','32/27',false],['E−1','5/4',false],
    ['f−1','320/243',true],['F','4/3',false],['F♯−1','45/32',false],
  ];
  const BASE = {
    Z:'1/1',S:'10/9',E:'135/128','4':'25/24',
    X:'9/8',D:'81/64',R:'75/64',C:'5/4',F:'675/512',V:'4/3',
    G:'40/27',Y:'45/32','7':'25/18',B:'3/2',H:'27/16',U:'25/16',
    N:'5/3',J:'16/9',I:'225/128',M:'15/8',K:'2025/1024',',':'2/1'
  };
  const P = {'4':'16/15',R:'6/5',F:'27/20','7':'64/45',U:'8/5',I:'9/5'};
  const O = {X:'800/729',D:'100/81',G:'3200/2187',H:'400/243'};
  const MINOR = {Z:'1/1',X:'9/8',C:'6/5',V:'4/3',B:'3/2',N:'8/5',M:'9/5',',':'2/1'};
  const MINOR_P = {R:'5/4',U:'5/3',I:'15/8'};
  // 鍵盤上の音名はドイツ音名（B=変ロ、H=ロ）。比率を正確な音高の根拠とする。
  // 下記は「比率に対して確定できる表記」。その他の移調後の比率は
  // 12平均律で最も近い音名に ≈ を付ける（歴史的な綴りを断定しない）。
  // C♯−2 は 25/24、C♯−1 は 135/128。差は正確に 81/80（シントニックコンマ）。
  const EXACT_NAMES = Object.freeze({
    '1/1':'C','10/9':'D−1','135/128':'C♯−1','25/24':'C♯−2',
    '9/8':'D','81/64':'E','75/64':'D♯−2','5/4':'E−1',
    '675/512':'E♯−2','4/3':'F','40/27':'G−1','45/32':'F♯−1',
    '25/18':'F♯−2','3/2':'G','27/16':'A','25/16':'G♯−2',
    '5/3':'A−1','16/9':'B','225/128':'A♯−2','15/8':'H−1',
    '2025/1024':'H♯−2',
    // A−1調で元の25/24鍵を弾いた音の指定音名。
    // (5/6)×(25/24)=125/144、オクターブ正規化すると125/72。
    '125/72':'B−2',
    // E−1調で元のG♯−2(25/16)鍵を押すと(5/4)×(25/16)=125/64。
    // 近似音名 ≈C ではなく、指定どおり B♯−3 と表示する。
    '125/64':'B♯−3',
    '16/15':'D♭+1','6/5':'E♭','27/20':'F+1',
    '8/5':'A♭','9/5':'B+1',
    '800/729':'D−2','100/81':'E−2','3200/2187':'G−2',
    '400/243':'A−2',
    // 18調の既知の固定音高。Cを1とし、Cより下は1オクターブ上に正規化する。
    '128/81':'A♭','1280/729':'B−1','160/81':'C−1',
    '256/243':'D♭','32/27':'E♭','320/243':'F−1',
  });
  // G−1調（通常モード）で比率と照合済みの6音。ほかの調・P/Oには影響させない。
  const G_MINUS_ONE_CONFIRMED = Object.freeze({
    '125/81':'G♯−3',   // (20/27) × (25/24)  → オクターブ正規化
    '50/27':'H−2',     // (20/27) × (5/4)   → オクターブ正規化
    '250/243':'C♯−3', // (20/27) × (25/18)
    '125/108':'D♯−3', // (20/27) × (25/16)
    '125/96':'E♯−3',  // (20/27) × (225/128)
    '375/256':'F×−3'  // (20/27) × (2025/1024)
  });
  const CHROMATIC_GERMAN = ['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B','H'];
  // 12平均律用の移調板：シントニックコンマ補正表記や長短調の重複は不要。
  // 純正調の18調データは一切変更しない。各ボタンは従来の代表調を選ぶ。
  // ドイツ式音名 B=変ロ、H=ロ。
  const EDO_TONIC_CHOICES = [
    ['C',9],['D♭',10],['D',11],['E♭',13],['E',14],['F',16],
    ['F♯',17],['G',0],['A♭',2],['A',3],['B',6],['H',7]
  ];
  function gcd(a,b){while(b!==0){const tmp=b;b=a%b;a=tmp;}return a;}
  function normalizedRatio(a,b){
    while(a<b)a*=2;
    while(a>=2*b)b*=2;
    const common=gcd(a,b);
    return `${a/common}/${b/common}`;
  }
  function nameFor(oct,key){
    if(key==='Z'){
      const tonicName=TONICS[state.tonic][0];
      return tonicName[0].toUpperCase()+tonicName.slice(1);
    }
    // 正確な有理数比で移調後の音名を求める。数値丸めは一切しない。
    const [tn,td]=TONICS[state.tonic][1].split('/').map(Number);
    const [kn,kd]=ratioFor(key).split('/').map(Number);
    const ratio=normalizedRatio(tn*kn,td*kd);
    // C調・P切替の64/45はユーザー確認済みのG♭+1。
    // F♯への平均律的な異名同音変換を防ぐ。別調での同一比率には流用しない。
    if(state.tonic===9 && state.p && key==='7' && ratio==='64/45')return 'G♭+1';
    // この6音はG−1調の通常モードだけで確定。移調先全体には流用しない。
    if(state.tonic===0 && !state.p && !effectiveO() &&
       Object.prototype.hasOwnProperty.call(G_MINUS_ONE_CONFIRMED,ratio)){
      return G_MINUS_ONE_CONFIRMED[ratio];
    }
    if(Object.prototype.hasOwnProperty.call(EXACT_NAMES,ratio))return EXACT_NAMES[ratio];
    // tonicの名前そのものは、同じ比率の異名があっても選択した調名を優先。
    // ほかの音は既知の表にない場合、近似を明記する。
    const x=tn*kn/(td*kd);
    const cents=1200*Math.log2(x);
    const semitone=((Math.round(cents/100)%12)+12)%12;
    return '≈'+CHROMATIC_GERMAN[semitone];
  }
  const WHITES = ['Z','X','C','V','B','N','M',','];
  const COLUMNS = [['S','E','4'],['D','R'],['F'],['G','Y','7'],['H','U'],['J','I'],['K']];
  // 既存のC～C（白鍵15本）から、下へ合計7本分、上は5本分まで表示する。
  // 白鍵位置は元の下端Cを0、1オクターブ上を7、2オクターブ上を14とする。
  const LOW_WHITE_OFFSET = -7, HIGH_WHITE_OFFSET = 19;
  const WHITE_COUNT = HIGH_WHITE_OFFSET - LOW_WHITE_OFFSET + 1;
  const el = id => document.getElementById(id);
  const state = {tonic:9, p:false,o:false,octave:0,sustain:false,mode:'ji',layout:'grid',
    majorComma:0,minorComma:0,method:'A',get equal(){return this.mode==='et';}};
  const classic=()=>state.equal && state.layout==='classic';
  const commaKey=()=>minorMode()?'minorComma':'majorComma';
  const position=()=>state.equal?0:state[commaKey()];
  const factor=()=>T.shiftFactor(state.mode,position(),state.method);
  const signed=i=>['−1','0','+1'][i+1];
  // state.o は画面ボタンによる保持状態。ペダルは独立した一時入力。
  let pedalHeld=false;
  const effectiveO=()=>state.o||pedalHeld;
  const keyElements = new Map();
  const pointerNotes = new Map();
  const heldCounts = new Map();
  const voices = new Map();
  const echoNodes = new Set();
  let context=null, periodic=null, master=null, compressor=null;
  const parseRatio = text => { const [n,d] = text.split('/').map(Number);return n/d; };
  const minorMode = () => TONICS[state.tonic][2];
  // The exp2 table order is significant, in particular MINOR_P before P.
  function sourceRatio(key,minor,p,o) {
    if (o && Object.hasOwn(O,key)) return O[key];
    if (minor && p && Object.hasOwn(MINOR_P,key)) return MINOR_P[key];
    if (p && Object.hasOwn(P,key) && !(minor && Object.hasOwn(MINOR,key))) return P[key];
    if (minor && Object.hasOwn(MINOR,key)) return MINOR[key];
    return BASE[key];
  }
  const ratioFor=key=>sourceRatio(key,minorMode(),!state.equal&&state.p,!state.equal&&effectiveO());
  const tonicRatio=()=>TONICS[state.tonic][1];
  const pair=(t,k,oct=0)=>T.product(T.point(t),T.point(k),oct);
  function pitchClass(t,k){
    const [a,b]=t.split('/').map(Number), [c,d]=k.split('/').map(Number);
    return normalizedRatio(a*c,b*d);
  }
  // Only attainable, octave-normalised source ratios are eligible as aliases.
  // Matching both integers (x,y) proves equality. A row of keys need not
  // contain both names. No cents tolerance or spelling-based matching.
  const spellings=new Map();
  const catalog=new Map();
  for(const [,t,minor] of TONICS)for(const p of [false,true])for(const o of [false,true]){
    for(const key of Object.keys(BASE)){
      const r=pitchClass(t,sourceRatio(key,minor,p,o));
      const pt=T.point(r);
      if(!catalog.has(pt.id))catalog.set(pt.id,new Set());
      catalog.get(pt.id).add(r);
    }
  }
  for(const set of catalog.values())for(const r of set){
    const aliases=[...set].filter(a=>a!==r).map(a=>Object.freeze({ratio:a,name:T.latticeName(T.point(a))}));
    spellings.set(r,Object.freeze(aliases));
  }
  // Always start from the spelling at position zero, never from DOM text.
  // A displayed index may exceed ±1, but it never becomes a shift setting.
  function shiftedName(base,step) {
    if(!step)return base;
    const suffix=/([+−-])(\d+)$/.exec(base);
    const n=step+(suffix?(suffix[1]==='+'?1:-1)*Number(suffix[2]):0);
    return (suffix?base.slice(0,suffix.index):base)+(n<0?'−'+(-n):n>0?'+'+n:'');
  }
  function labelFor(oct,key) {
    const legacy=nameFor(oct,key), r=pitchClass(tonicRatio(),ratioFor(key));
    const grid=T.latticeName(T.point(r)), step=position();
    const sch=state.mode==='sch';
    const basePrimary=state.equal?equalName(T.point(ratioFor(key)).et+12*oct):
      sch&&(legacy.startsWith('≈')||r==='125/72'||r==='125/64')?grid:legacy;
    // Apply the same shift to both members of the original exact pair.
    // Method B adds a common residual in Hz, without changing equivalence.
    const aliases=sch?spellings.get(r).map(a=>({
      ratio:a.ratio,baseName:a.name,name:shiftedName(a.name,step)
    })):[];
    return {primary:shiftedName(basePrimary,step),basePrimary,legacy,grid,
      shiftedGrid:shiftedName(grid,step),source:r,aliases};
  }
  const offsetFromA=()=>state.mode==='sch'&&state.method==='B'&&position()!==0
    ? 1200*Math.log2(factor()/T.shiftFactor('sch',position(),'A')) : 0;
  function frequency(oct,key) {
    if(state.equal) return equalFrequency(T.point(ratioFor(key)).et+12*oct);
    const f=state.mode==='ji'
      ? referenceC()*parseRatio(tonicRatio())*parseRatio(ratioFor(key))*Math.pow(2,oct+state.octave)
      : referenceC()*pair(tonicRatio(),ratioFor(key),oct+state.octave).value;
    return f*factor();
  }
  function describeKey(oct,key) {
    const k=ratioFor(key),pt=pair(tonicRatio(),k,oct+state.octave);
    return {key,oct,tonic:tonicRatio(),relative:k,...labelFor(oct,key),point:pt,
      step:position(),factor:factor(),offsetFromA:offsetFromA(),frequency:frequency(oct,key)};
  }
  // 12平均律では純正調と同じモデル基準Cを使う。
  // 18調は最も近い100セント単位へ写像し、すべての鍵間隔を厳密に2^(1/12)とする。
  const EDO_WHITE_SEMITONES = [0,2,4,5,7,9,11];
  const EDO_BLACK_AFTER = new Set([0,1,3,4,5]);
  function equalTonicSemitones(){
    return Math.round(12*Math.log2(parseRatio(TONICS[state.tonic][1])));
  }
  function equalWhiteSemitone(position){
    const octave=Math.floor(position/7);
    const index=((position%7)+7)%7;
    return octave*12+EDO_WHITE_SEMITONES[index];
  }
  function equalName(semitone){
    const n=((semitone+equalTonicSemitones())%12+12)%12;
    return CHROMATIC_GERMAN[n];
  }
  function equalCents(semitone){
    return `${semitone*100}¢`;
  }
  function equalFrequency(semitone){
    return referenceC()*Math.pow(2,(equalTonicSemitones()+semitone+12*state.octave)/12);
  }
  // 鍵盤上の分数は選択された調の主音を1とした比率。
  // 拡張した下の音は÷2、3オクターブ目は×4。表示用の分数も正確に約分。
  // 調の主音基準の比率なので、移調操作だけでは分数は変えない。
  function displayedRatio(oct,key) {
    let [n,d]=ratioFor(key).split('/').map(Number);
    if(oct>0)n*=2**oct;
    else if(oct<0)d*=2**(-oct);
    const factor=gcd(n,d);
    return `${n/factor}/${d/factor}`;
  }
  // Only JI has a rational tonic readout. Include the family-specific
  // shift and the octave control, unlike the within-keyboard fractions.
  function tonicAgainstC(index) {
    const [,source,minor]=TONICS[index];
    let [n,d]=source.split('/').map(Number);
    const step=minor?state.minorComma:state.majorComma;
    if(step){n*=step>0?81:80;d*=step>0?80:81;}
    n*=2**Math.max(0,state.octave);
    d*=2**Math.max(0,-state.octave);
    const common=gcd(n,d);
    return `${n/common}/${d/common}`;
  }
  const idFor = (oct,key) => `${oct}:${key}`;
  function noteFromId(id) { const [oct,key]=id.split(':');return {oct:Number(oct),key}; }

  /* Python 1.3の7倍音+非線形tanhに対応する周期波形をフーリエ解析する。
     WebAudioオシレータは基音周波数を直接指定するため、再生速度の2倍化を防げる。 */
  function buildPeriodicWave(ctx) {
    const N=2048, H=128, real=new Float32Array(H+1), imag=new Float32Array(H+1);
    const harmonics=[[1,1],[2,.73],[3,.52],[4,.41],[5,.31],[6,.27],[7,.24]];
    const norm=harmonics.reduce((acc,x)=>acc+x[1],0), v=new Float64Array(N);
    for(let n=0;n<N;n++) {
      const theta=2*Math.PI*n/N;
      let s=0;
      for (const [h,amp] of harmonics) s+=amp*Math.sin(h*theta+0.10*h);
      v[n]=Math.tanh(1.55*s/norm)/Math.tanh(1.55);
    }
    for(let k=1;k<=H;k++) {
      let a=0,b=0;
      for(let n=0;n<N;n++) {
        const theta=2*Math.PI*k*n/N;
        a+=v[n]*Math.cos(theta);b+=v[n]*Math.sin(theta);
      }
      real[k]=2*a/N;imag[k]=2*b/N;
    }
    return ctx.createPeriodicWave(real,imag,{disableNormalization:true});
  }
  function audioReadyUI(ready) {
    el('audio-light').classList.toggle('ready',ready);
    el('audio-status').textContent=ready?text('音声ON','Sound on'):text('音声を有効にしてください','Enable sound to play');
    el('sound-on').hidden=ready;
  }
  function ensureAudio() {
    try {
      if(!context){
        const AC=window.AudioContext||window.webkitAudioContext;
        if(!AC)throw new Error(text('Web Audio非対応','Web Audio unavailable'));
        context=new AC({latencyHint:'interactive'});
        periodic=buildPeriodicWave(context);
        compressor=context.createDynamicsCompressor();
        compressor.threshold.value=-8;
        compressor.knee.value=8;
        compressor.ratio.value=4;
        compressor.attack.value=.003;
        compressor.release.value=.18;
        master=context.createGain();master.gain.value=.86;
        master.connect(compressor);compressor.connect(context.destination);
      }
      if(!fitsAudio(referenceC())){
        el('note-status').textContent=bandError();
        return false;
      }
      if(context.state!=='running')context.resume().then(()=>audioReadyUI(true)).catch(console.warn);
      if(context.state==='running')audioReadyUI(true);
      return true;
    }catch(err){
      el('audio-status').textContent=text('音声エラー ','Audio error ')+String(err.message||err);
      console.error(err);return false;
    }
  }
  function makeOscillator(freq, at) {
    const osc=context.createOscillator();osc.setPeriodicWave(periodic);
    osc.frequency.setValueAtTime(freq,at);
    return osc;
  }
  function attackEcho(voice,now) {
    const freq=voice.freq;
    // 1.3の起音エコー：最初のアタックと85ms/170msの2回の短い反射
    [1,.18,.18*.42].forEach((amp,i)=>{
      const at=now+i*.085;
      const osc=makeOscillator(freq,at),gain=context.createGain();
      gain.gain.setValueAtTime(0,at);
      gain.gain.linearRampToValueAtTime(.065*amp,at+.006);
      gain.gain.exponentialRampToValueAtTime(.00006,at+.36);
      gain.gain.setValueAtTime(0,at+.37);
      osc.connect(gain);gain.connect(master);
      const echoNode={osc,gain,voice};echoNodes.add(echoNode);
      osc.start(at);osc.stop(at+.38);
      osc.onended=()=>{echoNodes.delete(echoNode);try{osc.disconnect();gain.disconnect();}catch(_){}};
    });
  }
  function stopVoice(id,immediate=false) {
    const voice=voices.get(id);if(!voice)return;
    voices.delete(id);
    const t=context?context.currentTime:0;
    if(context){
      try {
        voice.gain.gain.cancelScheduledValues(t);
        voice.gain.gain.setValueAtTime(voice.gain.gain.value,t);
        voice.gain.gain.linearRampToValueAtTime(0,t+(immediate?.002:.009));
        voice.osc.stop(t+(immediate?.003:.012));
      } catch(_){}
    }
    updateKeyVisual(id);
  }
  function startVoice(id) {
    if(!ensureAudio())return;
    if(voices.has(id))stopVoice(id,true); // サステイン保持中に再打鍵→再発音
    const edo=id.startsWith('edo:');
    const semitone=edo?Number(id.slice(4)):null;
    const {oct,key}=edo?{oct:null,key:null}:noteFromId(id);
    const freq=edo?equalFrequency(semitone):frequency(oct,key),now=context.currentTime;
    if(!validHz(freq)){el('note-status').textContent=bandError();return;}
    const osc=makeOscillator(freq,now),gain=context.createGain();
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(.13,now+.010);
    osc.connect(gain);gain.connect(master);
    osc.start(now);
    osc.onended=()=>{try{osc.disconnect();gain.disconnect();}catch(_){}};
    const voice={osc,gain,freq};
    voices.set(id,voice);
    attackEcho(voice,now);
    updateNoteStatus(id,freq);
    updateKeyVisual(id);
  }
  let lastNoteId=null;
  function updateNoteStatus(id,freq){
    lastNoteId=id;
    const edo=id.startsWith('edo:');
    const semitone=edo?Number(id.slice(4)):null;
    const {oct,key}=edo?{oct:null,key:null}:noteFromId(id);
    if(state.equal&&!edo){
      const n=T.point(ratioFor(key)).et+oct*12;
      el('note-status').textContent=`${equalName(n)} · ${text('12平均律','12-TET')} · ${equalCents(n)} · ${text('計算値','Calculated')} ${freq.toFixed(3)} Hz`;
      return;
    }
    if(!edo){
      const {primary,basePrimary,aliases,legacy}=labelFor(oct,key);
      const prior=basePrimary!==legacy&&!legacy.startsWith('≈')?text(' 旧 ',' prev. ')+shiftedName(legacy,position()):'';
      const note=[primary,...aliases.map(x=>'('+x.name+')')].join(' ')+prior;
      const mode=state.mode==='sch'?text('1/8スキスマ','⅛ schisma')+' '+state.method:
        TONICS[state.tonic][0]+' '+modeName(minorMode())+' · '+text('主音比 ','Ratio ')+displayedRatio(oct,key);
      el('note-status').textContent=`${note} · ${mode} · ${text('コンマ','Comma')} ${signed(position())} · ${text('計算値','Calculated')} ${freq.toFixed(3)} Hz`;
      return;
    }
    el('note-status').textContent=!english
      ? `${equalName(semitone)} · 12平均律 · 基準主音から ${equalCents(semitone)} · 計算値 ${freq.toFixed(3)} Hz`
      : `${equalName(semitone)} · 12-TET · ${equalCents(semitone)} from tonic · Calculated ${freq.toFixed(3)} Hz`;
  }
  // ペダルによる実効O変更時のみ、鳴っている音を同一時刻で再調律する。
  // オシレータ・ゲイン・押鍵情報は保持し、再アタックやグライドを加えない。
  function retuneActiveVoices(){
    if(!context||state.equal)return;
    const now=context.currentTime;
    const changed=new Map();
    let lastId=null;
    for(const [id,voice] of voices){
      if(id.startsWith('edo:'))continue;
      const {oct,key}=noteFromId(id);
      const freq=frequency(oct,key);
      if(!validHz(freq)){stopAll();el('note-status').textContent=bandError();return;}
      if(freq===voice.freq)continue;
      voice.osc.frequency.setValueAtTime(freq,now);
      voice.freq=freq;
      changed.set(voice,freq);
      lastId=id;
    }
    // 現在の発音に属する起音エコーも追従。まだ始まっていない反射の
    // 旧周波数予約を取り消す。離鍵済みの残響は従来どおり減衰させる。
    for(const node of echoNodes){
      if(!changed.has(node.voice))continue;
      node.osc.frequency.cancelScheduledValues(now);
      node.osc.frequency.setValueAtTime(changed.get(node.voice),now);
    }
    if(lastId!==null)updateNoteStatus(lastId,voices.get(lastId).freq);
  }
  function updateKeyVisual(id){
    const elem=keyElements.get(id);if(elem)elem.classList.toggle('pressed',voices.has(id));
  }
  function hold(id) {
    const before=heldCounts.get(id)||0;
    heldCounts.set(id,before+1);
    if(before===0)startVoice(id);
  }
  function release(id) {
    const n=heldCounts.get(id)||0;
    if(n<=1){
      heldCounts.delete(id);
      if(!state.sustain)stopVoice(id);
    }else heldCounts.set(id,n-1);
  }
  function stopAll() {
    pointerNotes.clear();heldCounts.clear();
    for(const id of Array.from(voices.keys()))stopVoice(id,true);
    // 全消音では起音エコーも残さない（通常の鍵盤リリース時は従来どおり）。
    if(context){
      const now=context.currentTime;
      for(const node of Array.from(echoNodes)){
        try{
          node.gain.gain.cancelScheduledValues(now);
          node.gain.gain.setValueAtTime(0,now);
          node.osc.stop(now+.002);
        }catch(_){}
      }
    }
    echoNodes.clear();
    el('note-status').textContent=text('すべての音を停止','All notes stopped');
  }
  function changeSustain(force) {
    state.sustain=typeof force==='boolean'?force:!state.sustain;
    if(!state.sustain)for(const id of Array.from(voices.keys()))if(!heldCounts.has(id))stopVoice(id);
    el('toggle-sustain').setAttribute('aria-pressed',String(state.sustain));
    el('toggle-sustain').querySelector('span').textContent=state.sustain?'ON':'OFF';
  }
  function renderTuning() {
    const container=el('tonic-grid');container.replaceChildren();
    container.classList.toggle('equal-tonics',classic());
    if(classic()){
      // 12平均律は1半音につき1個のボタン。選択中の純正調名の−1は表示しない。
      const active=((equalTonicSemitones()%12)+12)%12;
      EDO_TONIC_CHOICES.forEach(([name,tonicIndex],semitone)=>{
        const selected=semitone===active;
        const b=document.createElement('button');b.type='button';
        b.className='tonic-btn'+(selected?' active':'');
        b.textContent=name;
        b.setAttribute('aria-label',text(`${name}へ移調（12平均律）`,`Transpose to ${name} (12-TET)`));
        b.setAttribute('aria-pressed',String(selected));
        b.addEventListener('click',()=>{
          if(selected)return;
          stopAll();state.tonic=tonicIndex;renderTuning();updateUI();updateRatios();
        });container.appendChild(b);
      });
      return;
    }
    // 純正調は元の18調、長短調、−1補正の文字をすべて維持。
    TONICS.forEach(([name,,minor],index)=>{
      const b=document.createElement('button');b.type='button';
      b.className='tonic-btn'+(minor?' minor':'')+(state.tonic===index?' active':'');
      b.textContent=name;
      b.setAttribute('aria-pressed',String(state.tonic===index));
      b.addEventListener('click',()=>{
        if(state.tonic===index)return;
        stopAll();state.tonic=index;renderTuning();updateUI();updateRatios();
      });container.appendChild(b);
    });
  }
  const octaveLabel = oct => english ? `Octave ${oct+1}` : oct===-1?'低音拡張':oct===2?'高音拡張':`第${oct+1}オクターブ`;
  function createKey({id,left,width,top,height,kind,key,oct,center=false,upperCenter=false,edoSemi=null}){
    const isEqual=edoSemi!==null;
    const div=document.createElement('div');
    div.className='play-key '+(kind==='white'?'white-key':'upper-key')+(kind==='gray'?' gray-key':'')+(isEqual?' edo-piano-key':'');
    // 上段と同化しやすい3か所の下段・中段の鍵だけを別の色にする。
    // E=C♯−1、Y=F♯−1、J=B（基準Cでの表示）。音名は移調後も切り替わる。
    if(!isEqual && kind==='black' && ['E','Y','J'].includes(key)) div.classList.add('lower-black-contrast');
    div.dataset.note=id;if(!isEqual)div.dataset.key=key;
    div.style.left=`${left}%`;div.style.width=`${width}%`;
    if(kind!=='white'){div.style.top=`${top}%`;div.style.height=`${height}%`;}
    div.setAttribute('role','button');
    const note=document.createElement('span');note.className='key-note-name';
    const ratio=document.createElement('span');ratio.className=state.mode==='sch'?'key-alias':'key-ratio';
    div.appendChild(note);div.appendChild(ratio);
    if(kind==='white'){
      const octlabel=document.createElement('span');octlabel.className='key-oct';
      octlabel.textContent=center?'Ⅰ→Ⅱ':upperCenter?'Ⅱ→Ⅲ':oct===-1?text('低','L'):oct===2?'Ⅲ':oct===0?'Ⅰ':'Ⅱ';
      div.appendChild(octlabel);
    }
    el('keyboard').appendChild(div);keyElements.set(id,div);
  }
  function renderKeyboard(){
    const area=el('keyboard');area.replaceChildren();keyElements.clear();
    if(classic()){renderEqualKeyboard();return;}
    const w=100/WHITE_COUNT;
    // 白鍵27本：元のC～C（15本）＋左にC・D・E・F・G・A・H（7本）＋右にD・E・F・G・A（5本）。
    for(let position=LOW_WHITE_OFFSET;position<=HIGH_WHITE_OFFSET;position++){
      // 既存の鍵IDは変更しない。下側だけoct=-1、上側だけoct=2を使用する。
      // 基準Cの2オクターブ上は従来通り1:','で一回だけ生成。
      let oct,key;
      if(position<0){oct=-1;key=WHITES[position+7];}
      else if(position<7){oct=0;key=WHITES[position];}
      else if(position<=14){oct=1;key=WHITES[position-7];}
      else {oct=2;key=WHITES[position-14];}
      createKey({
        id:idFor(oct,key),left:(position-LOW_WHITE_OFFSET)*w,width:w,
        kind:'white',key,oct,center:position===7,upperCenter:position===14
      });
    }
    // 各Cの左端を境界として表示（既存の中央境界も位置を補正）。
    for(const position of [0,7,14]){
      const marker=document.createElement('div');marker.className='octave-marker';
      marker.style.left=`${(position-LOW_WHITE_OFFSET)*w}%`;
      area.appendChild(marker);
    }
    // 上鍵の配列と高さは元の史料準拠設計を再利用する。
    // 左端は前のオクターブの後半2列、右端は次のオクターブの前半5列。
    for(let position=LOW_WHITE_OFFSET;position<HIGH_WHITE_OFFSET;position++){
      const oct=Math.floor(position/7);
      const col=((position%7)+7)%7;
      const keys=COLUMNS[col];
      const center=(position-LOW_WHITE_OFFSET+1)*w;
      // 3段：上 0–30.5%、中 30.5–45%、下 45–63.5%。
      // 2段：上 0–45%、下 45–63.5%。1段：E♯−2とH♯−2もD♯−2と同じ0–45%。
      let specs=[];
      if(keys.length===3)specs=[['gray',45,18.5],['black',30.5,14.5],['black',0,30.5]];
      else if(keys.length===2)specs=[[keys[0]==='J'?'black':'gray',45,18.5],['black',0,45]];
      else specs=[['black',0,45]];
      keys.forEach((key,i)=>{
        const [kind,top,height]=specs[i],width=w*.94;
        createKey({id:idFor(oct,key),left:center-width/2,width,top,height,kind,key,oct});
      });
    }
  }
  // 同じ27白鍵・同じC位置に12平均律46鍵を描く。
  // 黒鍵はC-D、D-E、F-G、G-A、A-Hの間だけに1本ずつ置く。
  function renderEqualKeyboard(){
    const area=el('keyboard');
    const w=100/WHITE_COUNT;
    for(let position=LOW_WHITE_OFFSET;position<=HIGH_WHITE_OFFSET;position++){
      const oct=Math.floor(position/7),semitone=equalWhiteSemitone(position);
      createKey({id:`edo:${semitone}`,left:(position-LOW_WHITE_OFFSET)*w,width:w,
        kind:'white',oct,edoSemi:semitone,center:position===7,upperCenter:position===14});
    }
    for(const position of [0,7,14]){
      const marker=document.createElement('div');marker.className='octave-marker';
      marker.style.left=`${(position-LOW_WHITE_OFFSET)*w}%`;
      area.appendChild(marker);
    }
    for(let position=LOW_WHITE_OFFSET;position<HIGH_WHITE_OFFSET;position++){
      const col=((position%7)+7)%7;
      if(!EDO_BLACK_AFTER.has(col))continue;
      const semitone=equalWhiteSemitone(position)+1;
      const width=w*.94,center=(position-LOW_WHITE_OFFSET+1)*w; // 純正調の上鍵と同じ横幅
      createKey({id:`edo:${semitone}`,left:center-width/2,width,top:0,height:60,
        kind:'black',oct:Math.floor(position/7),edoSemi:semitone});
    }
  }
  // Shared JI typography. Keep the original font size and touch targets.
  // Compress just the lines which would otherwise exceed their key's width.
  function fitSpellings(){
    const labels=el('keyboard').querySelectorAll('.key-note-name,.key-alias:not(:empty),.key-ratio');
    const measured=Array.from(labels,label=>[label,Math.min(1,(label.parentElement.clientWidth-2)/Math.max(1,label.offsetWidth))]);
    for(const [label,scale] of measured){
      const style=scale<1?'scaleX('+scale+')':'';
      if(label.style.transform!==style)label.style.transform=style;
    }
  }
  window.addEventListener('resize',fitSpellings);
  document.fonts?.addEventListener?.('loadingdone',fitSpellings);
  function updateRatios(){
    for(const [id,elem] of keyElements){
      const {oct,key}=noteFromId(id);
      const title=elem.querySelector('.key-note-name');
      if(state.equal){
        const semitone=classic()?Number(id.slice(4)):T.point(ratioFor(key)).et+oct*12;
        const name=equalName(semitone),pitch=equalCents(semitone);
        elem.querySelector('.key-ratio').textContent=pitch;
        title.textContent=name;
        elem.setAttribute('aria-label',text(`12平均律 ${name}、主音から${pitch}`,`12-TET ${name}, ${pitch} from tonic`));
        elem.classList.remove('ratio-switched');
      }else{
        const {primary,aliases,shiftedGrid}=labelFor(oct,key);
        title.textContent=primary;
        if(primary===shiftedGrid)elem.removeAttribute('title');
        else elem.title=text('格子表記 ','Grid spelling ')+shiftedGrid;
        if(state.mode==='sch'){
          const alias=aliases.map(a=>'('+a.name+')').join(' ');
          elem.querySelector('.key-alias').textContent=alias;
          elem.setAttribute('aria-label',`${octaveLabel(oct)} ${primary} ${alias}`.trim());
        }else{
          const ratio=displayedRatio(oct,key);
          elem.querySelector('.key-ratio').textContent=ratio;
          elem.setAttribute('aria-label',`${octaveLabel(oct)} ${primary}${text('、比率 ',', ratio ')}${ratio}`);
        }
        elem.classList.toggle('ratio-switched',ratioFor(key)!==BASE[key]);
      }
    }
    fitSpellings();
  }
  function updateUI(){
    el('toggle-p').setAttribute('aria-pressed',String(state.p));
    el('toggle-o').setAttribute('aria-pressed',String(effectiveO()));
    el('toggle-o').querySelector('span').textContent=pedalHeld?'PEDAL':'7th';
    el('toggle-p').disabled=state.equal;
    el('toggle-o').disabled=state.equal;
    const sch=state.mode==='sch';
    el('keyboard').classList.toggle('schisma',sch);
    el('method').hidden=!sch;el('method').value=state.method;
    el('et-view').hidden=!state.equal;el('et-view').value=state.layout;
    for(const b of el('tunings').children)b.setAttribute('aria-pressed',String(state.mode===b.dataset.mode));
    el('comma-label').textContent=state.equal?text('コンマ無効','Comma off'):
      modeName(minorMode())+text('コンマ',' comma');
    for(const b of el('commas').children){
      b.disabled=state.equal;
      b.setAttribute('aria-pressed',String(!state.equal&&Number(b.dataset.step)===position()));
    }
    el('octave-text').textContent=(state.octave>=0?'+':'')+state.octave;
    const tonicName=TONICS[state.tonic][0];
    el('mode-label').textContent=classic()?equalName(0)+' · '+text('12平均律','12-TET'):
      tonicName+' '+modeName(minorMode())+(state.equal?'':' · '+signed(position()));
    el('tuning-value').textContent=text('主音 ','Tonic ')+frequency(0,'Z').toFixed(3)+' Hz';
    const againstC=text('主音 / 基準C₀ ','Tonic / C₀ ');
    if(!classic())TONICS.forEach(([name,,minor],i)=>{
      const info=state.mode==='ji'?' · '+againstC+tonicAgainstC(i):'';
      el('tonic-grid').children[i].setAttribute('aria-label',name+' '+modeName(minor)+info);
    });
    const offset=offsetFromA(),notice=el('sch-offset');
    notice.hidden=!offset;
    notice.textContent=offset?text('A比 ','vs A ')+(offset>0?'+':'−')+Math.abs(offset).toFixed(3)+'¢':'';
    el('tuning-value').title=state.mode==='ji'?againstC+tonicAgainstC(state.tonic):
      text('コンマとオクターブ移動を含む計算値','Calculated with octave and comma offsets');
    el('mode-description').textContent=state.equal?(classic()?text('12主音 · 100¢刻み','12 tonics · 100¢'):text('コンマは同度 · P/O休止','Comma = 0¢ · P/O off')):
      sch ? text('括弧内は同じ音高','( ) = same pitch'):text('18調 · 分数は主音からの比','18 keys · ratios from tonic');
    el('instrument').setAttribute('aria-label',
      (state.equal?text('12平均律','12-TET'):sch?text('1/8スキスマ・テンペラメント','1/8-schisma temperament'):text('純正調','Just intonation'))+
      text('・白鍵27本・',' · 27 white keys · ')+(classic()?46:80)+text('鍵',' keys'));
    showReferences();
  }
  function experiment(change) {
    const next={...state,...change};
    if(!['ji','sch','et'].includes(next.mode)||!['grid','classic'].includes(next.layout)||
       !['A','B'].includes(next.method)||![next.majorComma,next.minorComma].every(k=>[-1,0,1].includes(k)))return;
    if(Object.keys(change).every(k=>change[k]===state[k]))return;
    const c=toC(anchor,next.mode);
    if(!(c>=220&&c<=400)||!fitsAudio(c,next)){
      el('note-status').textContent=!(c>=220&&c<=400)?
        text('切替後のC₀が範囲外です。基準音を再設定してください。','C₀ would be outside 220–400 Hz. Edit the reference first.'):bandError();
      updateUI();return;
    }
    stopAll();
    pedalHeld=false;
    const redraw=next.mode!==state.mode||next.layout!==state.layout;
    Object.assign(state,change);
    if(redraw){renderTuning();renderKeyboard();}
    updateUI();updateRatios();
    el('note-status').textContent=state.equal?
      text('12平均律 · コンマは同度（0¢）','12-TET · Comma maps to unison (0¢)'):
      (state.mode==='sch'?text('1/8スキスマ・テンペラメント','1/8-schisma temperament')+' '+state.method:text('純正調','Just intonation'))+
      ' · '+modeName(minorMode())+text('コンマ ',' comma ')+signed(position())+
      ' · '+text('発音倍率 ','Multiplier ')+factor().toFixed(9);
  }
  function changeMode(which){
    if(state.equal)return;
    // 画面ボタンは従来の全消音動作を維持。ただしペダルON中に
    // Oの保持状態だけ変わる場合は実効比率が変わらないので消音しない。
    if(which!=='o'||!pedalHeld)stopAll();
    state[which]=!state[which];updateUI();updateRatios();
  }
  function setPedal(pressed){
    if(pressed&&state.equal)return;
    if(pedalHeld===pressed)return;
    const before=effectiveO();
    pedalHeld=pressed;
    const changed=before!==effectiveO()&&!state.equal;
    if(changed)retuneActiveVoices();
    updateUI();
    if(changed){
      updateRatios();
      // G−1 has O-dependent spelling exceptions even on unchanged pitches.
      const active=voices.get(lastNoteId);
      if(active)updateNoteStatus(lastNoteId,active.freq);
    }
  }
  const isPedalKey=e=>e.code==='KeyB';
  function installPedal(){
    window.addEventListener('keydown',e=>{
      if(!isPedalKey(e)||e.ctrlKey||e.altKey||e.metaKey||state.equal||pitchDialog.open||el('credits-dialog').open)return;
      e.preventDefault();
      if(!e.repeat)setPedal(true);
    });
    window.addEventListener('keyup',e=>{
      if(!isPedalKey(e))return;
      if(pedalHeld||!state.equal)e.preventDefault();
      setPedal(false);
    });
  }
  function resetOnFocusLoss(){
    stopAll();setPedal(false);
  }
  function octaveStep(n){
    const next=Math.max(MIN_SHIFT,Math.min(MAX_SHIFT,n));
    if(next!==state.octave){stopAll();state.octave=next;updateUI();}
  }
  function hitKeyAt(clientX,clientY){
    const item=document.elementFromPoint(clientX,clientY);
    const key=item&&item.closest?item.closest('.play-key'):null;
    if(!key||!el('keyboard').contains(key))return null;
    return key.dataset.note;
  }
  function installPointers(){
    const area=el('keyboard');
    // Windowsのタッチパネルで長押しが右クリック扱いになる場合への対策。
    // 鍵盤内だけでブラウザ標準の右クリックメニューを禁止する（他のUIはそのまま）。
    area.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();});
    area.addEventListener('selectstart',e=>e.preventDefault());
    area.addEventListener('dragstart',e=>e.preventDefault());
    // タッチ長押しの既定動作を抑え、PointerEventでの演奏を継続する。
    area.addEventListener('touchstart',e=>{
      if(e.cancelable)e.preventDefault();
    },{passive:false});
    area.addEventListener('pointerdown',e=>{
      // マウスの右クリック・中クリックは発音に使わない。
      if(e.pointerType==='mouse' && e.button!==0)return;
      const note=hitKeyAt(e.clientX,e.clientY);if(!note)return;
      e.preventDefault();
      // 鍵盤全体で指を追い、スライド中もキー移動を認識。
      try{area.setPointerCapture(e.pointerId);}catch(_){}
      pointerNotes.set(e.pointerId,note);hold(note);
    });
    area.addEventListener('pointermove',e=>{
      if(!pointerNotes.has(e.pointerId))return;
      e.preventDefault();
      const prev=pointerNotes.get(e.pointerId),next=hitKeyAt(e.clientX,e.clientY);
      if(prev===next)return;
      if(prev)release(prev);
      if(next)hold(next);
      pointerNotes.set(e.pointerId,next);
    });
    const up=e=>{
      if(!pointerNotes.has(e.pointerId))return;
      e.preventDefault();
      const note=pointerNotes.get(e.pointerId);if(note)release(note);
      pointerNotes.delete(e.pointerId);
    };
    area.addEventListener('pointerup',up);
    area.addEventListener('pointercancel',up);
    area.addEventListener('lostpointercapture',up);
  }
  // exp2's 2^(63/12) covers the unshifted 5-limit keyboards too (verified
  // exhaustively). Extend the bound by the largest active positive offset.
  const fitsAudio=(value,settings=state)=>{
    const step=Math.max(0,settings.majorComma,settings.minorComma);
    const upper=value*2**(63/12)*T.shiftFactor(settings.mode,step,settings.method);
    return Number.isFinite(upper)&&value>0&&(!context||upper<context.sampleRate/2);
  };
  const validHz=f=>Number.isFinite(f)&&f>0&&Math.fround(f)<context.sampleRate/2;
  const bandError = () => !fitsAudio(220)
    ? text('音声出力のサンプルレートが低すぎます。別の出力環境でお試しください。','Sample rate too low for any setting. Try a different audio output.')
    : text('音声出力のサンプルレートが低すぎます。基準Cを下げてください。','Sample rate too low. Lower model C.');
  const pitch = el('pitch');
  function setError(message=''){
    el('pitch-error').textContent=message;
    el('pitch-error').hidden=!message;
    pitch.setAttribute('aria-invalid',String(!!message));
  }
  // Readouts are never used to derive the other pitch unless explicitly edited.
  const shown = n => String(Number(n.toFixed(6)));
  const approx = n => Math.abs(n - Number(shown(n))) > 1e-10;
  const reading = (name,n) => name + (approx(n) ? ' ≈ ' : ' = ') + shown(n) + ' Hz';
  let editingA = false;
  let pitchEdited = false;
  function showReferences(){
    const a=referenceA(),c=referenceC();
    el('a-kind').textContent=state.mode==='sch'?text('基準','Ref.'):text('純正調','JI');
    el('current-c').textContent=shown(c);
    el('current-a').textContent=shown(a);
    el('approx-c').textContent=approx(c)?'≈':'';
    el('approx-a').textContent=approx(a)?'≈':'';
    el('active-c').textContent=reading('C₀',c);
    el('active-a').textContent=reading('A₋₁',a);
    for(const [id,key,name] of [['pitch-open','C','C₀'],['pitch-a-open','A','A₋₁']]){
      const locked=anchor.key===key;
      el(id).classList.toggle('fixed-ref',locked);
      el(id).title=locked?text('音律切替時に固定','Held when switching tuning'):text('固定音から換算','Derived from the fixed reference');
      el(id).setAttribute('aria-label',reading(name,key==='C'?c:a)+' '+el(id).title+' '+text('変更','Edit'));
    }
  }
  function applyAnchor(entry){
    if(!fitsAudio(toC(entry,state.mode))){setError(bandError());return;}
    resetOnFocusLoss();changeSustain(false);
    anchor=entry;
    updateUI();
    pitchDialog.close();
  }
  function candidate(){
    const str=pitch.value.trim().replace(/[０-９．]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0));
    if(!/^[0-9]{3}(?:\.[0-9]{1,6})?$/.test(str))return null;
    const hz=Number(str);
    if(!pitchEdited && hz===Number(shown(editingA?referenceA():referenceC())))return anchor;
    const entry=Object.freeze({key:editingA?'A':'C',hz});
    const c=toC(entry,state.mode);
    return c>=220&&c<=400 ? entry : null;
  }
  function previewPitch(){
    setError();
    const entry=candidate();
    const c=entry&&toC(entry,state.mode);
    el('pitch-preview').textContent=!entry?'—':editingA?reading('C₀',c):reading('A₋₁',latticeA(c));
  }
  function openPitch(asA){
    resetOnFocusLoss();
    editingA=asA;pitchEdited=false;
    const sch=state.mode==='sch';
    el('pitch-title').textContent=asA?(sch?text('基準A₋₁の変更','Edit reference A₋₁'):text('純正調 A₋₁の変更','Edit JI A₋₁')):text('基準C₀の変更','Edit reference C₀');
    el('pitch-label').textContent=(asA?'A₋₁':'C₀')+text('の周波数（Hz）',' frequency (Hz)');
    const limits=asA?(Math.ceil(latticeA(220)*1e6)/1e6)+'–'+(Math.floor(latticeA(400)*1e6)/1e6):'220–400';
    el('pitch-range').textContent=text('入力範囲 ','Input ')+limits+text(' Hz・小数点以下6桁まで',' Hz · Up to 6 decimal places');
    el('pitch-explain').textContent=text('音律切替時に固定する音は ','Held when switching tunings · ')+(anchor.key==='A'?'A₋₁':'C₀')+
      (sch?text('。1/8スキスマでは A₋₁＝C₀ × 5/(2g) です。',' · 1/8 schisma uses A₋₁ = C₀ × 5/(2g).'):
      text('。純正調の A₋₁＝C₀ × 5/3 です。移調前の12平均律 A4 は C₀ × 2^(9/12) です。',' · JI A₋₁ = C₀ × 5/3. Untransposed 12-TET A4 = C₀ × 2^(9/12).'));
    pitch.value=shown(asA?referenceA():referenceC());
    previewPitch();
    pitchDialog.showModal();
    pitchDialog.scrollTop=0;pitch.focus();pitch.select();
  }
  el('pitch-open').addEventListener('click',()=>openPitch(false));
  el('pitch-a-open').addEventListener('click',()=>openPitch(true));
  pitch.addEventListener('input',()=>{pitchEdited=true;previewPitch();});
  el('pitch-form').addEventListener('submit',event=>{
    event.preventDefault();
    const entry=candidate();
    if(!entry){
      setError(text('上記の範囲で数値を入力してください。','Enter a number within the range above.'));
      pitch.focus();
      return;
    }
    applyAnchor(entry);
  });
  el('pitch-reset').addEventListener('click',()=>applyAnchor(DEFAULT_ANCHOR));
  el('pitch-close').addEventListener('click',()=>pitchDialog.close());
  // The keyboard scrolls only from this control, never during a glissando.
  const viewport=document.querySelector('.key-window');
  const panKeyboard=()=>{viewport.scrollLeft=(viewport.scrollWidth-viewport.clientWidth)*Number(el('pan').value)/100;};
  el('pan').addEventListener('input',panKeyboard);
  window.addEventListener('resize',panKeyboard);
  panKeyboard();

  const jaTitle=document.title;
  const oHint=el('toggle-o').title;
  el('language').addEventListener('click',()=>{
    english=!english;
    document.documentElement.lang=english?'en':'ja';
    document.title=text(jaTitle,'Shōhei Tanaka Just Intonation Organ Simulator · Experimental research model v18-exp3');
    for(const node of document.querySelectorAll('[data-en]')){
      if(!node.dataset.ja)node.dataset.ja=node.textContent;
      node.textContent=text(node.dataset.ja,node.dataset.en);
    }
    for(const node of document.querySelectorAll('[data-en-label]')){
      if(!node.dataset.jaLabel)node.dataset.jaLabel=node.getAttribute('aria-label');
      node.setAttribute('aria-label',text(node.dataset.jaLabel,node.dataset.enLabel));
    }
    const language=el('language');
    language.textContent=text('EN','日本語');
    language.lang=text('en','ja');
    language.setAttribute('aria-label',text('Switch to English','日本語に切り替える'));
    el('toggle-o').title=text(oHint,'5-limit approximation of 7/4 · Tap to latch or hold the USB pedal (B)');
    const playing=Array.from(voices.entries()).pop();
    if(playing)updateNoteStatus(playing[0],playing[1].freq);
    else el('note-status').textContent=text('鍵盤に触れるか、マウスでクリックして演奏','Touch or click a key to play');
    audioReadyUI(!!context && context.state==='running');
    renderTuning();
    renderKeyboard();
    updateUI();
    updateRatios();
    for(const id of voices.keys())updateKeyVisual(id);
    panKeyboard();
  });

  // どちらの説明も同じダイアログを使い、従来の全消音・ペダル入力制御を共有する。
  const creditsDialog=el('credits-dialog');
  function openInfo(showUsage){
    if(creditsDialog.open)return;
    resetOnFocusLoss();
    el('credits-title').textContent=showUsage?text('ご利用にあたって','User notes'):'Credits';
    el('usage-content').hidden=!showUsage;
    el('credits-content').hidden=showUsage;
    creditsDialog.classList.toggle('show-usage',showUsage);
    creditsDialog.showModal();
    creditsDialog.scrollTop=0;
  }
  el('usage-open').addEventListener('click',()=>openInfo(true));
  el('credits-open').addEventListener('click',()=>openInfo(false));
  el('credits-close').addEventListener('click',()=>creditsDialog.close());
  creditsDialog.addEventListener('click',e=>{
    if(e.target!==creditsDialog)return;
    const r=creditsDialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)creditsDialog.close();
  });
  el('sound-on').addEventListener('click',ensureAudio);
  for(const btn of el('tunings').children){
    btn.addEventListener('click',()=>{
      if(btn.dataset.mode!==state.mode)experiment({mode:btn.dataset.mode,layout:'grid'});
    });
  }
  for(const btn of el('commas').children){
    const step=Number(btn.dataset.step);
    btn.addEventListener('click',()=>{if(!state.equal)experiment({[commaKey()]:step});});
  }
  el('method').addEventListener('change',e=>{if(state.mode==='sch')experiment({method:e.target.value});});
  el('et-view').addEventListener('change',e=>{if(state.equal)experiment({layout:e.target.value});});
  el('toggle-p').addEventListener('click',()=>changeMode('p'));
  el('toggle-o').addEventListener('click',()=>changeMode('o'));
  el('toggle-sustain').addEventListener('click',()=>changeSustain());
  el('panic').addEventListener('click',()=>{stopAll();changeSustain(false);});
  el('octave-down').addEventListener('click',()=>octaveStep(state.octave-1));
  el('octave-up').addEventListener('click',()=>octaveStep(state.octave+1));
  el('octave-reset').addEventListener('click',()=>octaveStep(0));
  window.addEventListener('blur',resetOnFocusLoss);
  window.addEventListener('pagehide',resetOnFocusLoss);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)resetOnFocusLoss();});
  // iPad Safari: 複数指で弾いてもWebページ自体を拡大させない。
  // Web AudioやPointerEventによるマルチタッチ演奏には触れない。
  for (const eventName of ['gesturestart','gesturechange']) {
    document.addEventListener(eventName, event => {
      if (event.cancelable) event.preventDefault();
    }, {passive:false});
  }
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  }, {passive:false});
  installPointers();installPedal();renderTuning();renderKeyboard();updateUI();updateRatios();
  // GitHub Pages (HTTPS) 配置時のみ、舞台での回線途絶に備えて静的資材を保存。
  // 初回閲覧後、機内モードでの再起動テストが必要（キャッシュ動作は保証しない）。
  const scope=new URL('./',location.href);
  if('serviceWorker' in navigator && location.protocol==='https:' &&
     scope.pathname!=='/' && !/^\/(?:tanaka-organ|tanaka-organ-variable)\//.test(scope.pathname)) {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js',{scope:scope.href}).catch(err=>console.warn('Offline cache:',err)));
  }
  // 開発者向け読み取り専用の比率検査（演奏時には使用しない）
  window.TanakaInspect=Object.freeze({
    referenceC,latticeA:referenceA,anchor:()=>({...anchor}),
    describeKey,commaFactor:factor,tonicAgainstC:()=>state.mode==='ji'?tonicAgainstC(state.tonic):null,
    aliases:()=>[...spellings].map(([ratio,aliases])=>({ratio,aliases})),
    voices:()=>Array.from(voices,([id,v])=>({id,hz:v.freq})),echoCount:()=>echoNodes.size,
    tonics:()=>TONICS.map(x=>({label:x[0],ratio:x[1],minor:x[2]})),
    ratioFor:key=>ratioFor(key),displayedRatio:(oct,key)=>displayedRatio(oct,key),frequency:(oct,key)=>frequency(oct,key),
    state:()=>({...state,o:effectiveO(),oLatched:state.o,pedalHeld}),activeVoices:()=>voices.size,whiteCount:()=>el('keyboard').querySelectorAll('.white-key').length,
    noteCount:()=>el('keyboard').querySelectorAll('.play-key').length,
    equalTonicSemitones:()=>equalTonicSemitones(),equalFrequency:semitone=>equalFrequency(semitone),
    equalWhiteSemitone:position=>equalWhiteSemitone(position)
  });
})();
