// Public meal data only. No user session or student information is needed.
export async function onRequestGet({request,env}) {
  const url=new URL(request.url), date=url.searchParams.get('date')||'';
  const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':status===200?'public, max-age=300':'no-store','X-Content-Type-Options':'nosniff'}});
  if(!/^\d{8}$/.test(date))return json({error:'날짜 형식 오류'},400);
  const iso=date.slice(0,4)+'-'+date.slice(4,6)+'-'+date.slice(6,8),d=new Date(iso+'T00:00:00Z');
  if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==iso)return json({error:'날짜 오류'},400);
  const today=new Date(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())+'T00:00:00Z');
  if(Math.abs(+d-+today)>7*86400000)return json({error:'조회 기간 오류'},400);
  const q=new URL('https://open.neis.go.kr/hub/mealServiceDietInfo');
  for(const [k,v] of Object.entries({Type:'json',pIndex:'1',pSize:'5',ATPT_OFCDC_SC_CODE:'C10',SD_SCHUL_CODE:'7191040',MLSV_YMD:date}))q.searchParams.set(k,v);
  if(env.NEIS_API_KEY)q.searchParams.set('KEY',env.NEIS_API_KEY);
  try{
    const response=await fetch(q.toString(),{signal:AbortSignal.timeout(8000),cf:{cacheEverything:true,cacheTtl:300}});
    if(!response.ok)return json({error:'급식 원본 서버 오류'},502);
    const data=await response.json();
    if(data.RESULT?.CODE==='INFO-200')return json({rows:[]});
    const rows=data.mealServiceDietInfo?.find(x=>Array.isArray(x.row))?.row;
    if(!Array.isArray(rows))return json({error:'급식 조회 실패'},502);
    return json({rows:rows.filter(x=>String(x.MLSV_YMD)===date&&String(x.SD_SCHUL_CODE)==='7191040').map(x=>({name:String(x.MMEAL_SC_NM||'급식'),dishes:String(x.DDISH_NM||'').split(/<br\s*\/?\s*>/i).map(v=>v.replace(/<[^>]*>/g,'').trim()).filter(Boolean)}))});
  }catch{return json({error:'급식 서버 연결 실패'},502);}
}
