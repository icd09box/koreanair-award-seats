// 교차 왕복 survey: data/stayover.json from STAYOVER (cities[] same city both trips, pairs[] first trip code → second trip cityB).
import {el,won,koreanAirLink} from './ui.js?v=20261217a';

const NAMES={NRT:'도쿄 나리타',HND:'도쿄 하네다',KIX:'오사카',NGO:'나고야',FUK:'후쿠오카',CTS:'삿포로',OKA:'오키나와',KOJ:'가고시마',KMQ:'고마쓰',OKJ:'오카야마',KIJ:'니가타',AOJ:'아오모리',
  PEK:'베이징',PVG:'상하이',CAN:'광저우',SZX:'선전',TAO:'칭다오',SHE:'선양',DLC:'다롄',XMN:'샤먼',TSN:'톈진',XIY:'시안',WEH:'웨이하이',YNJ:'옌지',CKG:'충칭',NKG:'난징',TPE:'타이베이',KHH:'가오슝',HKG:'홍콩',MFM:'마카오',UBN:'울란바토르',
  BKK:'방콕',HKT:'푸껫',CNX:'치앙마이',SIN:'싱가포르',KUL:'쿠알라룸푸르',BKI:'코타키나발루',CGK:'자카르타',DPS:'발리',MNL:'마닐라',CEB:'세부',CRK:'클락',SGN:'호찌민',HAN:'하노이',DAD:'다낭',CXR:'나트랑',PQC:'푸꾸옥',PNH:'프놈펜',RGN:'양곤',VTE:'비엔티안',
  DEL:'델리',BOM:'뭄바이',KTM:'카트만두',MLE:'몰디브',CMB:'콜롬보',TAS:'타슈켄트',ALA:'알마티',NQZ:'아스타나',DXB:'두바이',TLV:'텔아비브',
  SYD:'시드니',BNE:'브리즈번',AKL:'오클랜드',GUM:'괌',SPN:'사이판',NAN:'난디',
  LAX:'로스앤젤레스',SFO:'샌프란시스코',SEA:'시애틀',LAS:'라스베이거스',JFK:'뉴욕',IAD:'워싱턴',ORD:'시카고',ATL:'애틀랜타',BOS:'보스턴',DFW:'댈러스',HNL:'호놀룰루',YVR:'밴쿠버',YYZ:'토론토',
  LHR:'런던',CDG:'파리',FRA:'프랑크푸르트',AMS:'암스테르담',FCO:'로마',MXP:'밀라노',MAD:'마드리드',BCN:'바르셀로나',PRG:'프라하',VIE:'빈',ZRH:'취리히',IST:'이스탄불',BUD:'부다페스트',ZAG:'자그레브',CPH:'코펜하겐'};
const GROUPS={'일본':'NRT HND KIX NGO FUK CTS OKA KOJ KMQ OKJ KIJ AOJ','중화권':'PEK PVG CAN SZX TAO SHE DLC XMN TSN XIY WEH YNJ CKG NKG TPE KHH HKG MFM UBN','동남아':'BKK HKT CNX SIN KUL BKI CGK DPS MNL CEB CRK SGN HAN DAD CXR PQC PNH RGN VTE',
  '서·남아시아':'DEL BOM KTM MLE CMB TAS ALA NQZ DXB TLV','대양주':'SYD BNE AKL GUM SPN NAN','미주':'LAX SFO SEA LAS JFK IAD ORD ATL BOS DFW HNL YVR YYZ','유럽':'LHR CDG FRA AMS FCO MXP MAD BCN PRG VIE ZRH IST BUD ZAG CPH'};
const region=c=>Object.keys(GROUPS).find(k=>GROUPS[k].split(' ').includes(c))||'기타';
const name=c=>NAMES[c]||c;
const md=s=>Number(s.slice(5,7))+'/'+Number(s.slice(8,10));
const kd=s=>`${Number(s.slice(5,7))}월 ${Number(s.slice(8,10))}일(${'일월화수목금토'[new Date(s+'T00:00:00Z').getUTCDay()]})`;
const when=s=>s?new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'-';
const nights=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const nl=(a,b)=>{const n=nights(a,b);return n===0?'당일':n+'박';};
const longest=b=>Math.max(nights(b.dates[0],b.dates[1]),nights(b.dates[2],b.dates[3]));
// Data made with flexible trip lengths (plan.trips) carries a result per night cap (byNights[n]; missing n = same as n+1).
const flexible=data=>Array.isArray(data.plan?.trips)&&data.plan.trips.length>1;
function capped(c,cap){
  if(cap==null||!c.best)return c.best;
  if(!c.byNights)return longest(c.best)<=cap?c.best:null;
  for(let n=cap;n<40;n++)if(n in c.byNights)return c.byNights[n];
  return c.best;
}
// Flight time per direction (data.flightTimes['ICN-AKL']={minutes,stops}), read off the flight list of a search.
const hm=m=>`${Math.floor(m/60)}시간${m%60?` ${m%60}분`:''}`;
const fly=(times,from,to)=>{const t=times?.[from+'-'+to];return t?(t.stops?`${t.stops}회 경유 `:'직항 ')+hm(t.minutes):null;};
// "Ordinary" is the cheapest two round trips under the same rules (other dates allowed) when baselineDates is present.
const baseText=b=>b.baselineDates?`같은 조건에서 가장 싼 일반 왕복 두 번 ${won(b.baseline)} (${md(b.baselineDates[0])}~${md(b.baselineDates[1])} ${nl(b.baselineDates[0],b.baselineDates[1])}, ${md(b.baselineDates[2])}~${md(b.baselineDates[3])} ${nl(b.baselineDates[2],b.baselineDates[3])})`:`같은 날짜 일반 왕복 두 번 ${won(b.baseline)}`;

// Korean Air has no pre-filled booking links, so each card spells out what to enter.
function guideText(c,people,times){
  const b=c.best,t=b.parts,A=c.code,B=c.cityB||A,a=`${name(A)} (${A})`,bb=`${name(B)} (${B})`,same=A===B;
  const kind=same?'왕복':'다구간 (출발지와 귀국지가 달라 다구간으로 검색)';
  const by=(f,t)=>{const x=fly(times,f,t);return x?` · ${x}`:'';};
  return [`[${same?name(A):name(A)+' + '+name(B)} 교차 왕복 · 성인 ${people}명 · 일반석]`,'',
    `■ 표① 인천 출발 장기 왕복 (약 ${won(t.outer)})`,`  대한항공 > 항공권 예매 > ${kind}`,
    same?`  출발지: 서울/인천 (ICN) → 도착지: ${a}`:`  여정1: 서울/인천 (ICN) → ${a}`,
    same?`  가는 날: ${kd(b.dates[0])} / 오는 날: ${kd(b.dates[3])}`:`  여정1 날짜: ${kd(b.dates[0])}\n  여정2: ${bb} → 서울/인천 (ICN), 날짜: ${kd(b.dates[3])}`,
    `  확인: 운임 규정의 최대 체류 기간이 ${kd(b.dates[3])} 귀국을 허용하는지`,'',
    `■ 표② ${name(A)} 출발 왕복 (약 ${won(t.inner)})`,`  대한항공 > 항공권 예매 > ${kind}`,
    same?`  출발지: ${a} → 도착지: 서울/인천 (ICN)`:`  여정1: ${a} → 서울/인천 (ICN)`,
    same?`  가는 날: ${kd(b.dates[1])} / 오는 날: ${kd(b.dates[2])}`:`  여정1 날짜: ${kd(b.dates[1])}\n  여정2: 서울/인천 (ICN) → ${bb}, 날짜: ${kd(b.dates[2])}`,
    '  확인: 해외 출발이라 현지 통화로 보이면 통화를 KRW로 바꿔 비교 (원화 결제는 한국 발행 카드만 가능)','',
    '■ 실제 탑승 순서',`  1) ${kd(b.dates[0])} 인천→${name(A)} — 표① 첫 구간${by('ICN',A)}`,`     (${name(A)} ${nl(b.dates[0],b.dates[1])})`,`  2) ${kd(b.dates[1])} ${name(A)}→인천 — 표② 첫 구간${by(A,'ICN')}`,`     (한국 ${b.stay}일 체류)`,
    `  3) ${kd(b.dates[2])} 인천→${name(B)} — 표② 둘째 구간${by('ICN',B)}`,`     (${name(B)} ${nl(b.dates[2],b.dates[3])})`,`  4) ${kd(b.dates[3])} ${name(B)}→인천 — 표① 둘째 구간${by(B,'ICN')}`,'',
    '■ 주의','  · 두 표는 각각 따로 예약합니다 (예약번호 2개).','  · 각 표는 순서대로 모두 타야 합니다. 앞 구간을 안 타면 뒤 구간이 자동 취소됩니다.',
    `  · ${baseText(b)} 대비 ${b.saving>0?won(b.saving)+' 절약':won(-b.saving)+' 더 비쌈'} (조회 ${when(c.observedAt)} 기준, 결제 전 재확인)`].join('\n');
}

// Explorer-style row; clicking it opens the tickets, booking guide and link underneath.
function row(c,people,open,toggle,times){
  const b=c.best,t=b.parts,A=c.code,B=c.cityB||A,same=A===B;
  // Flight time to each destination under the itinerary (2026-12-14); left out until a search has read it.
  const flights=(same?[A]:[A,B]).map(x=>{const f=fly(times,'ICN',x);return f&&`인천→${name(x)} ${f}`;}).filter(Boolean).join(' · ');
  const tr=el('tr',{className:'item'+(open?' open':''),tabIndex:0},
    el('td',{className:'name'},el('span',{className:'icon'+(same?'':' pair')},same?'●':'⇄'),el('span',{},same?name(A):`${name(A)} → ${name(B)}`),el('small',{},same?' 같은 도시':' 다른 도시'),flights?el('small',{className:'flight'},flights):null),
    el('td',{},`${md(b.dates[0])}~${md(b.dates[1])} ${nl(b.dates[0],b.dates[1])} · ${md(b.dates[2])}~${md(b.dates[3])} ${nl(b.dates[2],b.dates[3])}`),
    el('td',{className:'num'},b.stay+'일'),
    el('td',{className:'num strong'},won(b.hack)),
    el('td',{className:'num muted'},won(b.baseline)),
    el('td',{className:'num'},el('span',{className:'save'+(b.saving>0?'':' worse')},b.saving>0?`${won(b.saving)} (${Math.round(b.saving/b.baseline*100)}%)`:won(-b.saving)+' 비쌈')));
  tr.onclick=toggle;tr.onkeydown=e=>{if(e.key==='Enter')toggle();};
  if(!open)return [tr];
  const pre=el('pre',{},guideText(c,people,times)),copy=el('button',{type:'button'},'예매 안내 복사');
  copy.onclick=async e=>{e.stopPropagation();try{await navigator.clipboard.writeText(pre.textContent);copy.textContent='복사했습니다';}catch{copy.textContent='길게 눌러 선택해 복사하세요';}setTimeout(()=>copy.textContent='예매 안내 복사',2500);};
  const detail=el('tr',{className:'detail'},el('td',{colSpan:6},
    el('ul',{className:'tickets'},
      el('li',{},`① 인천→${name(A)} ${md(b.dates[0])} / ${name(B)}→인천 ${md(b.dates[3])} (인천 출발 장기 왕복) · ${won(t.outer)}`),
      el('li',{},`② ${name(A)}→인천 ${md(b.dates[1])} / 인천→${name(B)} ${md(b.dates[2])} (${name(A)} 출발 왕복) · ${won(t.inner)}`),
      el('li',{className:'muted'},`일반: ${name(A)} 왕복 ${won(t.rtA)} + ${name(B)} 왕복 ${won(t.rtB)} — ${baseText(b)} · 조회 ${when(c.observedAt)}`)),
    el('details',{className:'guide'},el('summary',{},'예매 방법 보기'),pre,copy),
    same?el('div',{className:'links'},
      el('a',{className:'cta',href:koreanAirLink({trip:'RT',from:'ICN',to:A,date:b.dates[0],ret:b.dates[3],adults:people}),target:'_blank',rel:'noopener'},'표① 예매 열기 (입력 완료)'),
      el('a',{className:'cta',href:koreanAirLink({trip:'RT',from:A,to:'ICN',date:b.dates[1],ret:b.dates[2],adults:people}),target:'_blank',rel:'noopener'},'표② 예매 열기 (입력 완료)'))
    :el('div',{className:'links'},el('a',{className:'cta',href:'https://www.koreanair.com/booking/search',target:'_blank',rel:'noopener'},'대한항공 예매 열기'),
      el('small',{},' 다른 도시 조합은 다구간이라 대한항공이 미리 채운 링크를 지원하지 않습니다. 위 예매 방법대로 입력하세요.'))));
  return [tr,detail];
}

// index: data/stayover-index.json (one entry per surveyed departure month); each month's results load on demand.
// extra: months surveyed once on another PC (e.g. the current month), merged into the selector.
export function mount(root,index,extra){
  const months=[...(extra?.months||[]),...(index?.months||[]).filter(m=>!extra?.months?.some(x=>x.month===m.month))].filter(m=>m.month).sort((a,b)=>a.month.localeCompare(b.month));
  if(!months.length){root.append(el('p',{className:'empty'},'아직 조사 결과가 없습니다.'));return;}
  const label=m=>`${m.month.slice(0,4)}년 ${Number(m.month.slice(5))}월 출국`+(m.citiesDone?` · 도시 ${m.citiesDone}/${m.cities}곳 조사`:' · 조사 전');
  const monthSel=el('select',{},...months.map(m=>el('option',{value:m.month,disabled:!m.citiesDone},label(m))));
  const start=months.find(m=>m.citiesDone)?.month||months[0].month;
  monthSel.value=start;
  root.append(el('div',{className:'bar grouped month-bar'},el('div',{className:'group grow'},el('span',{className:'group-label'},'첫 출국월'),monthSel),
    el('div',{className:'group'},el('span',{className:'group-label'},'수집'),el('small',{},'다음 달부터 12개월을 가까운 달부터 차례로 조사합니다 (새벽 자동 수집)'))));
  const body=el('div',{}),loaded={};
  root.append(body);
  async function load(m){
    body.replaceChildren(el('p',{className:'empty'},'불러오는 중…'));
    try{loaded[m]??=await fetch(`data/stayover-${m}.json?t=${Date.now()}`).then(r=>{if(!r.ok)throw new Error('HTTP '+r.status);return r.json();});}
    catch(e){body.replaceChildren(el('p',{className:'empty'},'이 달의 결과를 불러오지 못했습니다. '+e.message));return;}
    body.replaceChildren();show(body,loaded[m]);
  }
  monthSel.onchange=()=>load(monthSel.value);
  load(start);
}

function show(root,data){
  const p=data.state?.progress||{},people=data.job?.settings?.people||1,regions=Object.keys(GROUPS).concat('기타').filter(r=>[...(data.cities||[]),...(data.pairs||[])].some(c=>region(c.code)===r||(c.cityB&&region(c.cityB)===r)));
  const flex=flexible(data),maxN=flex?Math.max(...data.plan.trips,...data.plan.trips2)-1:5,minN=flex?Math.min(...data.plan.trips,...data.plan.trips2)-1:5;
  const raw=localStorage.getItem('stayover.maxNights'),saved=raw===null||raw==='all'?NaN:Number(raw);
  const ui={view:'results',cheaper:true,regions:new Set(regions),term:'',kind:'all',max:Infinity,stay:'all',cap:flex&&saved>=minN&&saved<maxN?saved:null};
  root.append(el('div',{className:'head'},el('h1',{},`교차 왕복 조사 · ${data.job?.month||''} 출국`),
    el('p',{},`도시 ${p.citiesDone??0}/${p.cities??0}곳 조사 · 같은 도시 싸지는 곳 ${p.cheaper??0}곳 · 다른 도시 조합 ${p.pairsChecked??0}건 중 ${p.pairsCheaper??0}건 · ${when(data.generatedAt)} 갱신 (밤·새벽 자동 수집)`),
    el('p',{className:'note'},flex?`현지 여행은 ${minN===0?'당일':minN+'박'}~${maxN}박 중 표 두 장 합계가 가장 싼 날짜를 보여 줍니다. '일반 왕복 두 번'은 같은 조건(이 달 출국·같은 여행 길이·한국 체류 기간)에서 가장 싼 일반 왕복 두 번이라 날짜가 다를 수 있습니다. 짧은 일정은 일부 출발일만 비교됩니다.`
      :'이 달은 현지 여행 5박 고정으로 조사했습니다. \'일반 왕복 두 번\'은 같은 날짜의 일반 왕복 두 번입니다.')));

  const viewSel=el('select',{},el('option',{value:'results'},'교차 왕복 결과'),el('option',{value:'cities'},'전체 도시 표'));
  const kinds=[['all','전체'],['same','같은 도시'],['pair','다른 도시']],kindSeg=el('div',{className:'segmented',role:'radiogroup'});
  const priceSel=el('select',{},...[['','제한 없음'],[1000000,'100만 원 이하'],[2000000,'200만 원 이하'],[3000000,'300만 원 이하'],[4000000,'400만 원 이하'],[5000000,'500만 원 이하']].map(([v,t])=>el('option',{value:v},t)));
  const staySel=el('select',{},...[['all','전체'],['90-100','90~100일'],['101-110','101~110일'],['111-120','111~120일']].map(([v,t])=>el('option',{value:v},t)));
  const capSel=el('select',{},...Array.from({length:maxN-minN+1},(_,i)=>minN+i).map(n=>el('option',{value:n===maxN?'all':String(n)},n===maxN?`전체 (최대 ${maxN}박)`:n===0?'당일만':`${n}박 이하`)));
  capSel.value=ui.cap==null?'all':String(ui.cap);capSel.disabled=!flex;
  const cheaper=el('input',{type:'checkbox',checked:true}),search=el('input',{type:'search',placeholder:'도시 검색'}),chips=el('div',{className:'chips'});
  root.append(el('div',{className:'bar grouped'},
    el('div',{className:'group'},el('span',{className:'group-label'},'보기'),viewSel),
    el('div',{className:'group'},el('span',{className:'group-label'},'종류'),kindSeg),
    el('div',{className:'group'},el('span',{className:'group-label'},'교차 왕복 가격대'),priceSel),
    el('div',{className:'group'},el('span',{className:'group-label'},'현지 여행 길이'),capSel),
    el('div',{className:'group'},el('span',{className:'group-label'},'한국 체류'),staySel),
    el('div',{className:'group'},el('span',{className:'group-label'},'조건'),el('label',{},cheaper,'싸지는 것만')),
    el('div',{className:'group'},el('span',{className:'group-label'},'지역'),chips),
    el('div',{className:'group grow'},el('span',{className:'group-label'},'검색'),search)));
  const count=el('p',{className:'count'}),list=el('div',{});
  root.append(count,list);
  ui.sort={key:'saving',desc:true};ui.open=null;ui.closed=new Set();

  const match=c=>(ui.regions.has(region(c.code))||(c.cityB&&ui.regions.has(region(c.cityB))))&&(!ui.term||[c.code,c.cityB||'',name(c.code),name(c.cityB||c.code)].join(' ').toLowerCase().includes(ui.term));
  function render(){
    const view=c=>({...c,best:capped(c,ui.cap)});
    kindSeg.replaceChildren(...kinds.map(([v,t])=>{const b=el('button',{type:'button',role:'radio'},t);b.setAttribute('aria-checked',ui.kind===v);b.onclick=()=>{ui.kind=v;render();};return b;}));
    chips.replaceChildren(...regions.map(r=>{const b=el('button',{type:'button',className:'chip'},r);b.setAttribute('aria-pressed',ui.regions.has(r));b.onclick=()=>{ui.regions.has(r)?ui.regions.delete(r):ui.regions.add(r);render();};return b;}));
    if(ui.view==='cities'){
      const rows=(data.cities||[]).map(view).filter(match).sort((a,b)=>(b.best?.saving??-Infinity)-(a.best?.saving??-Infinity));
      count.textContent=`도시 ${rows.length}곳`;
      list.replaceChildren(el('div',{className:'table-wrap'},el('table',{className:'table'},
        el('tr',{},...['도시','지역',`${Number((data.job?.month||'-01').slice(-2))}월 최저 왕복`,'교차 왕복','일반 왕복 두 번','차이','상태'].map(h=>el('th',{},h))),
        ...rows.map(c=>{const b=c.best,f=c.cheapestFirstTrip;return el('tr',{className:c.done?'':'pending'},el('td',{},`${name(c.code)} ${c.code}`),el('td',{},region(c.code)),
          el('td',{className:'num'},f?`${won(f.price)} (${md(f.dates[0])}~${md(f.dates[1])})`:'-'),el('td',{className:'num'},b?won(b.hack):'-'),el('td',{className:'num'},b?won(b.baseline):'-'),
          el('td',{className:'num'},b?(b.saving>0?won(b.saving)+' 절약':won(-b.saving)+' 비쌈'):'-'),el('td',{},c.done?(c.reason||'완료'):'조사 중'));}))));
      return;
    }
    const cols=[['name','여정'],['date','일정'],['stay','체류'],['hack','교차 왕복'],['baseline','일반 왕복 두 번'],['saving','절약']];
    const val={name:c=>name(c.code)+(c.cityB||''),date:c=>c.best.dates[0],stay:c=>c.best.stay,hack:c=>c.best.hack,baseline:c=>c.best.baseline,saving:c=>c.best.saving};
    const k=ui.sort.key,dir=ui.sort.desc?-1:1,cmp=(a,b)=>{const x=val[k](a),y=val[k](b);return (x<y?-1:x>y?1:0)*dir;};
    const [s0,s1]=ui.stay==='all'?[0,999]:ui.stay.split('-').map(Number);
    const rows=[...(data.cities||[]),...(data.pairs||[])].map(view).filter(c=>c.best&&(!ui.cheaper||c.best.saving>0)&&match(c)
      &&(ui.kind==='all'||(ui.kind==='pair')===!!c.cityB)&&c.best.hack<=ui.max&&c.best.stay>=s0&&c.best.stay<=s1).sort(cmp);
    count.textContent=`${rows.length}건 (같은 도시 ${rows.filter(c=>!c.cityB).length} · 다른 도시 조합 ${rows.filter(c=>c.cityB).length}) · 행을 누르면 표 2장과 예매 방법이 펼쳐집니다`;
    if(!rows.length){list.replaceChildren(el('p',{className:'empty'},'조건에 맞는 결과가 아직 없습니다.'));return;}
    const head=el('tr',{},...cols.map(([key,label])=>{const th=el('th',{className:['stay','hack','baseline','saving'].includes(key)?'num':''},label+(k===key?(ui.sort.desc?' ▾':' ▴'):''));
      th.onclick=()=>{ui.sort=k===key?{key,desc:!ui.sort.desc}:{key,desc:['saving','stay'].includes(key)};render();};return th;}));
    const body=[];
    // Explorer-like sections by region of the first trip, each collapsible.
    for(const g of regions){
      const inGroup=rows.filter(c=>region(c.code)===g);if(!inGroup.length)continue;
      const closed=ui.closed.has(g);
      const h=el('tr',{className:'section'},el('td',{colSpan:6},`${closed?'▸':'▾'} ${g}`,el('small',{},` ${inGroup.length}건 · 최대 ${won(Math.max(...inGroup.map(c=>c.best.saving)))} 절약`)));
      h.onclick=()=>{closed?ui.closed.delete(g):ui.closed.add(g);render();};body.push(h);
      if(closed)continue;
      for(const c of inGroup){const id=c.code+'>'+(c.cityB||c.code);body.push(...row(c,people,ui.open===id,()=>{ui.open=ui.open===id?null:id;render();},data.flightTimes));}
    }
    list.replaceChildren(el('div',{className:'table-wrap'},el('table',{className:'files'},el('thead',{},head),el('tbody',{},...body))));
  }
  viewSel.onchange=()=>{ui.view=viewSel.value;render();};
  capSel.onchange=()=>{ui.cap=capSel.value==='all'?null:Number(capSel.value);localStorage.setItem('stayover.maxNights',capSel.value);ui.open=null;render();};
  priceSel.onchange=()=>{ui.max=priceSel.value?Number(priceSel.value):Infinity;render();};staySel.onchange=()=>{ui.stay=staySel.value;render();};
  cheaper.onchange=()=>{ui.cheaper=cheaper.checked;render();};search.oninput=()=>{ui.term=search.value.trim().toLowerCase();render();};
  render();
}
