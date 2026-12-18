// 근교 · 모든 항공사: data/near.json from STAYOVER near.cjs (Google Flights, every airline, 2026-12-17~).
// Per city the biggest saving found among combinations checked in the last ttlDays; the Japan-departure ticket is
// compared in won and in yen (converted at the day's rate).
import {el,won} from './ui.js?v=20261217a';

const md=s=>Number(s.slice(5,7))+'/'+Number(s.slice(8,10));
const wd=s=>'일월화수목금토'[new Date(s+'T00:00:00Z').getUTCDay()];
const nl=(a,b)=>{const n=Math.round((Date.parse(b)-Date.parse(a))/86400000);return n===0?'당일':n+'박';};
const when=s=>s?new Date(s).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}):'-';
const yen=n=>Number.isFinite(n)?'¥'+n.toLocaleString('ja-JP'):'-';
const trip=(a,b)=>`${md(a)}(${wd(a)})~${md(b)}(${wd(b)}) ${nl(a,b)}`;
const look=(p,text)=>p?.url?el('a',{className:'d',href:p.url,target:'_blank',rel:'noopener'},text||'구글에서 보기'):null;
const carrier=p=>p?.separate?' · 편도 두 장':p?.airline?` · ${p.airline}`:'';

function status(data){
  const s=data.state||{},r=data.rate;
  const blocked=s.blockedUntil&&Date.parse(s.blockedUntil)>Date.now();
  return [
    `최근 ${data.ttlDays??7}일 조합 ${data.totalFresh??0}개 확인`,
    `마지막 조사 ${when(s.lastRunAt)}`,
    r?.value?`1엔 = ${r.value.toFixed(2)}원 (${r.date} 기준)`:'환율 없음 (원화 값만 비교)',
    blocked?`구글이 접근을 제한해 ${when(s.blockedUntil)}까지 쉬는 중`:s.lastStatus==='error'?s.lastMessage:null,
  ].filter(Boolean).join(' · ');
}

function innerText(b){
  const i=b.inner;
  if(i.jpy==null)return `원화 ${won(i.krw)}`;
  if(i.krw==null)return `엔화 ${yen(i.jpy)}${i.jpyKrw!=null?` (약 ${won(i.jpyKrw)})`:''}`;
  if(i.jpyKrw==null)return `원화 ${won(i.krw)} · 엔화 ${yen(i.jpy)}`;
  const gap=Math.abs(i.krw-i.jpyKrw);
  return `원화 ${won(i.krw)} · 엔화 ${yen(i.jpy)} (약 ${won(i.jpyKrw)}) — `+(gap===0?'같음':i.pick==='JPY'?`엔화로 사면 ${won(gap)} 더 쌈`:`원화가 ${won(gap)} 더 쌈`);
}

function rows(c,open,toggle){
  const b=c.best,home=c.fromName||'인천';
  // Cheongju departures are their own rows (12/18); Seoul rows stay as they were.
  const label=()=>[el('span',{className:'icon'},'●'),el('span',{},c.name),c.from&&c.from!=='ICN'?el('small',{},` ${home} 출발`):null];
  if(!b)return [el('tr',{},el('td',{className:'name'},...label()),
    el('td',{colSpan:4,className:'muted'},c.checked?`확인한 조합 ${c.checked}개 모두 비교할 값이 없음 (항공편 없는 날짜 등)`:'조사 전'))];
  const [d0,d1,d2,d3]=b.dates,p=b.parts||{};
  const tr=el('tr',{className:'item'+(open?' open':''),tabIndex:0},
    el('td',{className:'name'},...label(),el('small',{},` ${c.cheaper}/${c.priced} 조합 이득`)),
    el('td',{},`${trip(d0,d1)} · ${trip(d2,d3)}`),
    el('td',{className:'num strong'},won(b.cross)+(b.inner.pick==='JPY'?' (엔화)':'')),
    el('td',{className:'num muted'},won(b.ordinary)),
    el('td',{className:'num'},el('span',{className:'save'+(b.saving>0?'':' worse')},b.saving>0?`${won(b.saving)} (${Math.round(b.saving/b.ordinary*100)}%)`:b.saving===0?'같음':won(-b.saving)+' 비쌈')));
  tr.onclick=toggle;tr.onkeydown=e=>{if(e.key==='Enter')toggle();};
  if(!open)return [tr];
  const others=(c.top||[]).slice(1);
  const detail=el('tr',{className:'detail'},el('td',{colSpan:5},
    el('ul',{className:'tickets'},
      el('li',{},`① ${home}→${c.name} ${md(d0)} / ${c.name}→${home} ${md(d3)} (${home} 출발 긴 왕복) · ${won(p.outer?.price)}${carrier(p.outer)} `,look(p.outer)),
      el('li',{},`② ${c.name}→${home} ${md(d1)} / ${home}→${c.name} ${md(d2)} (${c.name} 출발 왕복) · ${innerText(b)}${carrier(b.inner.pick==='JPY'?p.innerJpy:p.inner)} `,look(p.inner,'원화로 보기'),' ',look(p.innerJpy,'엔화로 보기')),
      el('li',{className:'muted'},`일반: 첫 여행 왕복 ${won(p.rtA?.price)} + 두 번째 여행 왕복 ${won(p.rtB?.price)} = ${won(b.ordinary)} `,look(p.rtA,'첫 여행'),' ',look(p.rtB,'두 번째 여행')),
      el('li',{className:'muted'},`두 여행 사이 ${b.gap}일 · 조회 ${when(b.observedAt)}`)),
    others.length?el('ul',{className:'tickets'},el('li',{className:'muted'},'다른 후보'),
      ...others.map(o=>el('li',{className:'muted'},`${trip(o.dates[0],o.dates[1])} · ${trip(o.dates[2],o.dates[3])} — 교차 ${won(o.cross)} / 일반 ${won(o.ordinary)} (${o.saving>0?won(o.saving)+' 이득':o.saving===0?'같음':won(-o.saving)+' 비쌈'})`))):null));
  return [tr,detail];
}

export function mount(root,data){
  const cities=[...(data.cities||[])].sort((a,b)=>(b.best?.saving??-Infinity)-(a.best?.saving??-Infinity));
  const opened=new Set();
  root.append(el('div',{className:'head'},el('h1',{},'근교 · 모든 항공사'),
    el('p',{},'저가항공까지 포함한 구글 항공권 최저가로 교차 왕복과 일반 왕복 두 번을 비교합니다. 도시마다 지금까지 찾은 가장 이득인 날짜 조합을 보여 줍니다.'),
    el('p',{className:'note'},status(data))));
  const tbody=el('tbody');
  const render=()=>tbody.replaceChildren(...cities.flatMap(c=>rows(c,opened.has(c.code),()=>{opened.has(c.code)?opened.delete(c.code):opened.add(c.code);render();})));
  render();
  root.append(el('div',{className:'table-wrap'},el('table',{className:'files'},
    el('thead',{},el('tr',{},el('th',{},'도시'),el('th',{},'두 여행 날짜'),el('th',{className:'num'},'교차 왕복'),el('th',{className:'num'},'일반 두 번'),el('th',{className:'num'},'차이'))),tbody)));
  root.append(el('p',{className:'count'},`가격은 구글 항공권 조회 시각 기준이라 예매 전 다시 확인하세요. 엔화 값은 그날 환율로 바꿨고 카드 수수료 ${data.yenFeePct??0}%로 계산했습니다. 일본 출발 표(②)는 엔화가 싸면 엔화로 사는 기준입니다.`));
}
