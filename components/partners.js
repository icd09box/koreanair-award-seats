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
    el('p',{className:'note'},`대한항공 공식 안내 ${data.checkedAt} 확인 · 세금·수수료(최소 USD 5.60)는 따로 냅니다 · 빈자리는 이 사이트에서 조사하지 않습니다. 찾고 예약하는 순서는 아래 '자리 찾고 타는 법'에 있습니다.`)));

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

  // How to actually get a seat (2026-12-19): look without logging in, then confirm and book at Korean Air.
  const link=(href,text)=>el('a',{href,target:'_blank',rel:'noopener'},text);
  root.append(el('section',{className:'partners'},
    el('h2',{},'자리 찾고 타는 법'),
    el('h3',{},'① 어디에 쓸지 정하기'),
    el('ul',{className:'rules'},
      el('li',{},'한국 출발 미주·유럽·대양주·동남아는 대한항공 자체 보너스가 더 적게 듭니다. 먼저 \'마일리지 빈자리\' 탭을 봅니다.'),
      el('li',{},'제휴가 이득인 경우: 대한항공이 안 가는 도시, 현지에서 타는 구간(미국 안·유럽 안 비즈니스 45,000, 미국↔유럽 80,000), 일본항공 한국↔일본 비즈니스 45,000.')),
    el('h3',{},'② 빈자리 미리 보기 (로그인 없이)'),
    el('ul',{className:'rules'},
      el('li',{},'스카이팀: ',link('https://seats.aero/','seats.aero'),'에서 프로그램을 Flying Blue(에어프랑스·KLM)나 Virgin Atlantic으로 두고 비즈니스(J) 좌석을 찾습니다. 이 두 프로그램에 기본 마일(세이버)로 보이는 좌석이 스카이팀 제휴사에 풀린 좌석과 대체로 같다는 게 여행 리뷰 사이트들의 공통 조언입니다. 무료는 60일 안 출발만 보이고, 그 뒤는 유료(Pro)입니다.'),
      el('li',{},'에어프랑스·KLM 홈페이지의 마일 검색도 같은 좌석을 보여 줍니다. 실제로는 없는 좌석이 가끔 보이니 ③에서 꼭 확인합니다.'),
      el('li',{},'델타 운항편은 델타 홈페이지 마일 검색도 참고합니다. 델타는 비즈니스를 제휴사에 잘 풀지 않는다는 평이 많습니다.'),
      el('li',{},'일본항공: seats.aero의 Alaska 결과나 알래스카항공 마일 검색에 일본항공 편이 나올 수 있습니다. 일본항공이 대한항공에 내주는 좌석과 같다는 보장은 없어 ③에서 편명으로 확인합니다.')),
    el('h3',{},'③ 대한항공에서 확인하고 예약'),
    el('ul',{className:'rules'},
      el('li',{},'스카이팀: 대한항공 로그인 → 마일리지 예매 → \'스카이팀 여정\' → 같은 날짜로 검색합니다. 보이면 왕복 전 구간을 한 번에 확약해 발권합니다(전 구간이 확약돼야 발권됩니다).'),
      el('li',{},'기타 제휴(일본항공·에미레이트 등): 대한항공 서비스센터에 전화해 편명과 날짜를 불러 주고 발권합니다.'),
      el('li',{},'②에서 보였는데 대한항공에서 안 잡히면 그 좌석은 제휴사에 안 풀린 것입니다. 앞뒤 날짜를 봅니다.')),
    el('h3',{},'④ 더 잘 잡는 요령'),
    el('ul',{className:'rules'},
      el('li',{},'왕복 조건이라 편도로 타도 왕복 마일이 빠집니다. 돌아오는 편까지 한 표에 넣습니다.'),
      el('li',{},'도중 체류 1번(24시간 이상)과 방향마다 2번 경유로 두 도시를 한 표에 다닐 수 있습니다.'),
      el('li',{},'좋은 자리는 먼저 잡아 둡니다. 발권 24시간 안, 출발 91일 전까지는 환불 수수료가 없습니다.'),
      el('li',{},'대한항공 보너스 성수기에는 대한항공 운항편에만 못 쓰고, 제휴사 운항편은 됩니다.'),
      el('li',{},'스카이팀은 가족 마일 합산이 안 되니 필요한 마일을 한 계좌에 미리 모아 둡니다(등록 가족 한 명에게 전부 양도받는 것은 됩니다).'),
      el('li',{},'세금·수수료는 항공사와 노선에 따라 크게 다를 수 있습니다. 발권 화면의 금액을 확인합니다.'))));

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
