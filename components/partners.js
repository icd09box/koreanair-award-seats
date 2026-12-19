// Partner-airline awards with Korean Air miles: data/partner-awards.json (official SKYPASS charts, copied by hand, 2026-12-19).
// Reference only — seat availability needs a Korean Air login (SkyTeam) or a phone call (other partners), which this site never does.
import {el} from './ui.js?v=20261217a';

const mi=n=>Number.isFinite(n)?n.toLocaleString('ko-KR'):'-';
const range=([a,b])=>`${mi(a)}~${mi(b)}`;
const KOREA='한국/일본';
// Cheap legs outside Korea: business class at or under this many miles (round trip).
const CHEAP=80000;

function table(head,rows,numFrom=1){
  return el('div',{className:'table-wrap'},el('table',{className:'files partners-table'},
    el('thead',{},el('tr',{},...head.map((h,i)=>el('th',{className:i>=numFrom?'num':''},h)))),
    el('tbody',{},...rows)));
}

function skyteamChart(data,from){
  const chart=data.skyteam.charts.find(c=>c.from===from),ke=data.skyteam.ke,home=from===KOREA;
  const head=['도착 지역','일반석','비즈니스석','일등석',...(home?['대한항공 자체 프레스티지','대한항공 자체 일등석']:[])];
  const rows=chart.rows.map(([to,e,b,f])=>{
    const k=home?ke[to]:null;
    return el('tr',{},el('td',{},to),el('td',{className:'num'},mi(e)),
      el('td',{className:'num'+(b<=CHEAP&&!home?' strong':'')},mi(b)),el('td',{className:'num muted'},mi(f)),
      ...(home?[el('td',{className:'num muted'},k?`${range(k.P)} (${k.label})`:'운항 없음'),el('td',{className:'num muted'},k?range(k.F):'운항 없음')]:[]));
  });
  return table(head,rows);
}

// Every departure region's legs with business class at or under CHEAP miles, cheapest first. Legs to or from
// Korea/Japan are left out (that is the Korea table), and the same pair seen from the other side is listed once.
const words=s=>new Set(s.split(/[,/ ]+/).filter(Boolean));
const meets=(a,b)=>[...a].some(w=>b.has(w));
function cheapLegs(data){
  const out=[];
  for(const c of data.skyteam.charts){
    if(c.from===KOREA)continue;
    for(const [to,e,b,f] of c.rows){
      if(b>CHEAP||to.includes('한국'))continue;
      const F=words(c.from),T=words(to);
      if(out.some(x=>x.e===e&&x.b===b&&x.f===f&&meets(x.F,T)&&meets(x.T,F)))continue;
      out.push({from:c.from,to,e,b,f,F,T});
    }
  }
  return out.sort((x,y)=>x.b-y.b||x.e-y.e);
}

export function mount(root,data){
  const sky=data.skyteam,src=data.sources;
  root.append(el('div',{className:'head partners'},el('h1',{},'제휴 항공사 마일리지'),
    el('p',{},'대한항공 마일리지로 다른 항공사 표를 살 때 빠지는 마일입니다. 모두 1인 왕복 기준이며, 편도로 타도 왕복 마일이 빠집니다.'),
    el('p',{className:'note'},`대한항공 공식 안내 ${data.checkedAt} 확인 · 세금·수수료(최소 USD 5.60)는 따로 냅니다 · 빈자리는 이 사이트에서 조사하지 않습니다(스카이팀은 대한항공 로그인 후 '스카이팀 여정', 기타 제휴는 서비스센터 전화).`)));

  // SkyTeam: pick a departure region.
  let from=KOREA;
  const chips=el('div',{className:'chips'});
  const holder=el('div',{});
  const draw=()=>{
    chips.replaceChildren(...sky.charts.map(c=>el('button',{className:'chip',type:'button','aria-pressed':String(c.from===from),onclick:()=>{from=c.from;draw();}},c.from+' 출발')));
    holder.replaceChildren(skyteamChart(data,from),
      from===KOREA?el('p',{className:'muted small'},'대한항공 자체 보너스는 비수기~성수기 왕복(편도 공제표 × 2)입니다. 한국 출발이면 대부분 대한항공 자체 보너스가 더 적게 듭니다.'):null);
  };
  draw();
  root.append(el('section',{className:'partners'},
    el('h2',{},'스카이팀 항공사'),
    el('p',{className:'muted small'},sky.airlines.join(', ')),
    el('p',{className:'muted small'},'일등석 값이 표에 있어도, 일등석을 운영하는 스카이팀 항공사가 적고 제휴 좌석으로는 거의 나오지 않는다고 알려져 있습니다(공식 안내가 아닌 여행 리뷰 사이트들의 평가).'),
    chips,holder));

  // The sweet spots: legs that start outside Korea.
  const legs=cheapLegs(data);
  root.append(el('section',{className:'partners'},
    el('h2',{},`한국 밖에서 출발하면 싼 구간 (비즈니스 ${mi(CHEAP)}마일 이하)`),
    el('p',{className:'muted small'},'교차 왕복으로 유럽·미주에 간 김에 현지에서 한 구간 더 다닐 때 쓸 만한 구간입니다. 출발 지역과 도착 지역을 바꿔도 같은 값입니다.'),
    table(['출발 → 도착','일반석','비즈니스석','일등석'],legs.map(l=>el('tr',{},
      el('td',{},`${l.from} → ${l.to}`),el('td',{className:'num'},mi(l.e)),el('td',{className:'num strong'},mi(l.b)),el('td',{className:'num muted'},mi(l.f)))))));

  // Other partners: booked only through the service centre.
  root.append(el('section',{className:'partners'},
    el('h2',{},'기타 제휴 항공사'),
    el('p',{className:'muted small'},'서비스센터나 지점에서만 발권됩니다. 하나의 항공사로만 여정을 짜야 하고, 공동운항편은 안 됩니다.'),
    ...data.others.map(o=>el('div',{className:'partner'},
      el('h3',{},o.name),o.note?el('p',{className:'muted small'},o.note):null,
      table(['구간',...o.cols],o.rows.map(([leg,...n])=>el('tr',{},el('td',{className:'wrap-cell'},leg),...n.map(x=>el('td',{className:'num'},mi(x))))))))));

  root.append(el('section',{className:'partners'},
    el('h2',{},'알아둘 점'),
    el('ul',{className:'rules'},
      el('li',{},'스카이팀: 홈페이지·앱의 마일리지 예매에서 \'스카이팀 여정\'을 고르거나 서비스센터·지점에서 발권합니다.'),
      el('li',{},'직항이 기본이고, 직항이 없을 때만 갈아타는 경유가 됩니다. 방향마다 2번까지 경유, 목적지 말고 1번 도중 체류(24시간 이상)가 됩니다.'),
      el('li',{},'여행은 출발한 나라에서 끝나야 하고, 출발지·최종 목적지를 다시 거쳐 갈 수 없습니다.'),
      el('li',{},'인천-파리·인천-암스테르담·인천-자카르타 말고는 공동운항편에 쓸 수 없습니다.'),
      el('li',{},'대한항공 보너스 성수기에는 대한항공이 운항하는 편에 스카이팀 보너스를 쓸 수 없습니다.'),
      el('li',{},'스카이팀 보너스는 가족 마일리지 합산이 안 됩니다(등록 가족 한 명에게서 전부 양도받는 것은 됩니다). 기타 제휴는 합산·양도 모두 됩니다.'),
      el('li',{},'아에로플로트는 안 되고, 체코항공은 2024년 10월 27일 탑승분부터 안 됩니다.'),
      el('li',{},'여정 변경은 30,000원. 환불은 출발 91일 전까지 무료, 90일 이내 3,000마일, 유효기간(발권 후 1년) 지나면 10,000마일.')),
    el('details',{className:'guide'},el('summary',{},'보너스 지역 구분 보기'),
      el('ul',{className:'rules'},...Object.entries(sky.regions).map(([k,v])=>el('li',{},el('b',{},k+': '),v)))),
    el('p',{className:'muted small'},'출처: ',
      el('a',{href:src.skyteamGuide,target:'_blank',rel:'noopener'},'스카이팀 보너스 안내'),' · ',
      el('a',{href:src.skyteamChart,target:'_blank',rel:'noopener'},'스카이팀 공제 마일리지'),' · ',
      el('a',{href:src.othersGuide,target:'_blank',rel:'noopener'},'기타 제휴 안내'),' · ',
      el('a',{href:src.othersChart,target:'_blank',rel:'noopener'},'기타 제휴 공제 마일리지'))));
}
