// Public school information only. No student data, login, or database access.
const BOARD='https://school.busanedu.net/isabelle-m/na/ntt/selectNttList.do?bbsId=1029617&mi=647589';
const CALENDAR='https://school.busanedu.net/isabelle-m/dv/dietView/selectDietCalendarView.do?mi=647590';
const DETAIL='https://school.busanedu.net/isabelle-m/na/ntt/selectNttInfo.do?mi=647589&nttSn=';
const SCHOOL='7191040', HIGH_SCHOOL='7150344';
const BUILD='MEAL-DIAG-3';
const decode=s=>String(s||'').replace(/&(?:nbsp|#160);/gi,' ').replace(/&amp;/gi,'&').replace(/&lt;/gi,'<').replace(/&gt;/gi,'>').replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'").replace(/&#(\d+);/g,(_,n)=>{const v=Number(n);return v<=0x10ffff?String.fromCodePoint(v):'';});
const text=s=>decode(String(s).replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
function dateObj(key){if(!/^\d{8}$/.test(key))return null;const iso=key.slice(0,4)+'-'+key.slice(4,6)+'-'+key.slice(6,8),d=new Date(iso+'T00:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===iso?d:null;}
function schoolToday(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()).replace(/-/g,'');}
function json(body,status=200,ttl=300){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':status===200?`public, max-age=${ttl}`:'no-store','X-Content-Type-Options':'nosniff'}});}
function attr(markup,name){const m=markup.match(new RegExp('(?:^|\\s)'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))','i'));return decode(m?.[1]??m?.[2]??m?.[3]??'');}
// Read only explicit post IDs from public meal-board rows. Never follow arbitrary links.
export function findNotice(html,month){const year=Number(month.slice(0,4)),mon=Number(month.slice(4)),candidates=[];for(const match of html.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)){const row=match[1],rowText=text(row);const stamp=rowText.match(/\b(20\d{2})[.\-/]\s*(\d{1,2})[.\-/]\s*(\d{1,2})\b/);if(!stamp)continue;const postedYear=Number(stamp[1]),postedMonth=Number(stamp[2]);if(!((postedYear===year&&postedMonth===mon)||(mon===1?postedYear===year-1&&postedMonth===12:postedYear===year&&postedMonth===mon-1)))continue;for(const a of row.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)){const title=text(a[2]);if(!new RegExp('(?:^|[^0-9])'+mon+'\\s*월\\s*(?:급식\\s*)?식단표').test(title)||/영양|통신문|교육자료/.test(title))continue;const href=attr(a[1],'href'),onclick=attr(a[1],'onclick');let id=(href.match(/[?&]nttSn=(\d{5,12})(?:\D|$)/i)||[])[1];if(!id){const raw=attr(a[1],'data-ntt-sn')||attr(a[1],'data-nttsn')||attr(a[1],'data-id');if(/^\d{5,12}$/.test(raw))id=raw;}if(!id){const call=(onclick+' '+href).match(/(?:selectNttInfo|goView|nttView|fnView|fn_view|goDetail|fn_detail)\s*\(\s*['"]?(\d{5,12})['"]?\s*(?:,|\))/i);if(call)id=call[1];}candidates.push({title:title.slice(0,160),url:id?DETAIL+id:BOARD,direct:!!id,outsourced:/위탁|도시락/.test(title),stamp:postedYear*10000+postedMonth*100+Number(stamp[3])});}}
 candidates.sort((a,b)=>Number(b.outsourced)-Number(a.outsourced)||b.stamp-a.stamp);return candidates[0]||null;}
async function getNotice(month){try{const r=await fetch(BOARD,{signal:AbortSignal.timeout(5000),redirect:'error',cf:{cacheEverything:true,cacheTtl:900}});if(!r.ok)return null;const html=await r.text();if(html.length>1500000)return null;return findNotice(html,month);}catch{return null;}}
// Query individual dates: unauthenticated NEIS requests may be limited to five rows.
async function neis(date,school,env){
 const q=new URL('https://open.neis.go.kr/hub/mealServiceDietInfo');
 for(const [k,v] of Object.entries({Type:'json',ATPT_OFCDC_SC_CODE:'C10',SD_SCHUL_CODE:school,MLSV_YMD:date,MMEAL_SC_CODE:'2'}))q.searchParams.set(k,v);
 const key=String(env.NEIS_API_KEY||'').trim();if(key)q.searchParams.set('KEY',key);
 const signal=AbortSignal.timeout(10000);
 let r;
 try { r=await fetch(q.toString(),{signal,redirect:'manual',headers:{Accept:'application/json, */*', 'Cache-Control':'no-cache'},cache:'no-store'}); }
 catch { throw Error(signal.aborted?'timeout':'network_error'); }
 if(r.status>=300&&r.status<400)throw Error('http_redirect_'+r.status);
 if(!r.ok){let code='';try{if((r.headers.get('content-type')||'').includes('json')){const d=await r.json();const c=d.RESULT?.CODE;if(typeof c==='string'&&/^(?:INFO|ERROR)-[0-9]{3}$/.test(c))code='_'+c;}}catch{}throw Error('http_'+r.status+code);}
 let data;try{data=await r.json();}catch{throw Error(signal.aborted?'timeout':'invalid_json');}
 if(data.RESULT?.CODE==='INFO-200'||data.mealServiceDietInfo?.some(x=>x.head?.some(h=>h.RESULT?.CODE==='INFO-200')))return [];
 const rows=data.mealServiceDietInfo?.find(x=>Array.isArray(x.row))?.row;if(!Array.isArray(rows)){const code=data.RESULT?.CODE||data.mealServiceDietInfo?.find(x=>x.head)?.head?.find(h=>h.RESULT)?.RESULT?.CODE;throw Error(typeof code==='string'&&/^(?:INFO|ERROR)-[0-9]{3}$/.test(code)?code:'invalid_response');}
 return rows.filter(x=>String(x.MLSV_YMD)===date&&String(x.SD_SCHUL_CODE)===school&&String(x.MMEAL_SC_CODE)==='2').map(x=>({name:'중식',source:school===SCHOOL?'middle':'high',dishes:String(x.DDISH_NM||'').split(/<br\s*\/?\s*>/i).map(text).filter(Boolean)})).filter(x=>x.dishes.length);
}
const errorCode=e=>/^(?:timeout|network_error|invalid_json|invalid_response|http_(?:redirect_)?[0-9]{3}(?:_(?:INFO|ERROR)-[0-9]{3})?|(?:INFO|ERROR)-[0-9]{3})$/.test(e?.message||'')?e.message:'unexpected_error';
async function dayMeals(date,env){
 const diagnostics={middle:'not_checked',high:'not_checked'};
 for(const [label,school] of [['middle',SCHOOL],['high',HIGH_SCHOOL]]){
  try{const rows=await neis(date,school,env);diagnostics[label]=rows.length?'ok':'no_data';if(rows.length)return {rows,status:'neis',notice:null,diagnostics};}
  catch(e){diagnostics[label]=errorCode(e);}
 }
 return {rows:[],status:diagnostics.middle==='no_data'&&diagnostics.high==='no_data'?'not_listed':'unavailable',notice:null,diagnostics};
}
export async function onRequestGet({request,env={}}){
 const url=new URL(request.url),legacy=!url.searchParams.has('dates');const keys=[...new Set((url.searchParams.get('dates')||url.searchParams.get('date')||'').split(','))];const today=dateObj(schoolToday()),diagnostic=url.searchParams.get('diagnostic')==='1';
 if(keys.length<1||keys.length>(diagnostic?1:7)||keys.some(k=>!dateObj(k)||(+dateObj(k)-+today>7*86400000||+today-+dateObj(k)>(diagnostic?30:7)*86400000)))return json({error:'조회 날짜 오류'},400);
 const days=Object.fromEntries(await Promise.all(keys.map(async k=>[k,await dayMeals(k,env)])));
 if(diagnostic){const d=days[keys[0]];return new Response(JSON.stringify({...d,build:BUILD,keyConfigured:!!String(env.NEIS_API_KEY||'').trim(),board:BOARD,calendar:CALENDAR}),{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}
 for(const d of Object.values(days))delete d.diagnostics;
 const months=[...new Set(keys.filter(k=>!days[k].rows.length&&![0,6].includes(dateObj(k).getUTCDay())).map(k=>k.slice(0,6)))];
 const notices=Object.fromEntries(await Promise.all(months.map(async m=>[m,await getNotice(m)])));
 for(const k of keys)if(!days[k].rows.length)days[k].notice=notices[k.slice(0,6)]||null;
 return json(legacy?{...days[keys[0]],board:BOARD,calendar:CALENDAR}:{days,board:BOARD,calendar:CALENDAR},200,Object.values(days).some(d=>d.status==='unavailable')?60:300);
}
