(() => {
  const HOST = 'https://saturnita.goatcounter.com/counter/';
  const PATHS = ['/', '/portf/', '/ru/cv/', '/s/', '/s/cv/', '/s/portfolio/', '/s/github/', '/s/hydroiso/', '/s/home-manager/', '/s/tutu/', '/s/mts/', '/s/t1/', '/s/school21/', '/urlstat/dashboard/'];
  const DAY = 86400000;
  const $ = id => document.getElementById(id);
  const number = n => n == null ? '—' : new Intl.NumberFormat('ru-RU').format(n);
  const iso = n => new Date(n).toISOString().slice(0, 10);
  const short = s => new Intl.DateTimeFormat('ru-RU', {day:'numeric', month:'short', timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'));
  function range(days, now = Date.now()) {
    const end = Math.floor(now/DAY)*DAY, start = end - (days-1)*DAY;
    const step = days <= 7 ? 1 : days <= 30 ? 3 : days <= 90 ? 7 : 30;
    const bins = [];
    for (let d=start; d<=end; d+=step*DAY) bins.push({start:iso(d),end:iso(Math.min(end,d+(step-1)*DAY))});
    return {start:iso(start),end:iso(end),bins,step};
  }
  function parseCount(data) {
    if (!data || typeof data.count !== 'string' || !/^\d[\d,.\s]*$/.test(data.count)) return null;
    const n = Number(data.count.replace(/[, .\s]/g,''));
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  }
  const cache = new Map();
  async function rawCount(path,start,end) {
    const u = HOST+encodeURIComponent(path)+'.json?'+new URLSearchParams({start,end});
    if (cache.has(u)) return cache.get(u);
    try {
      const controller = new AbortController();
      const timer = setTimeout(()=>controller.abort(), 9000);
      let r; try { r=await fetch(u,{credentials:'omit',cache:'no-store',signal:controller.signal}); } finally { clearTimeout(timer); }
      if (!r.ok) return {count:null,status:r.status};
      const count = parseCount(await r.json());
      const result={count,status:200};
      if(count!==null) cache.set(u,result);
      return result;
    } catch { return {count:null,status:0}; }
  }
  // GoatCounter parses YYYY-MM-DD as UTC midnight and compares hour <= end.
  // A displayed inclusive day therefore needs the next midnight as the bound.
  // For historical bins subtract the single midnight hour to avoid double counting.
  function nextDay(date) { return iso(Date.parse(date+'T00:00:00Z')+DAY); }
  async function getCount(path,start,end,now=Date.now()) {
    const boundary=nextDay(end);
    const total=await rawCount(path,start,boundary);
    if(total.count===null || boundary>iso(now)) return total;
    const edge=await rawCount(path,boundary,boundary);
    if(edge.count===null || edge.count>total.count) return {count:null,status:edge.status};
    return {count:total.count-edge.count,status:200};
  }
  // Limit parallel requests to the public provider.
  async function mapPool(items, fn, size=3, shouldContinue=()=>true) {
    const output=new Array(items.length);
    let next=0;
    async function worker(){ while(next<items.length && shouldContinue()){const i=next++;output[i]=await fn(items[i]);} }
    await Promise.all(Array.from({length:Math.min(size,items.length)},worker));
    return output;
  }
  const el = (tag,text,cls) => {const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
  function renderChart(bins,step) {
    const node=$('stat-chart');node.replaceChildren();
    const available=bins.filter(b=>b.count!==null);
    if(!available.length){node.append(el('p','Нет доступных данных за выбранный период.'));return;}
    const W=1040,H=250,L=50,R=18,T=12,B=42, w=W-L-R,h=H-T-B;
    const peak=Math.max(1,...available.map(b=>b.count));
    const max=Math.max(1,Math.ceil(peak/4)*4);
    const x=i=>L+(bins.length===1?w/2:w*i/(bins.length-1));
    const y=n=>T+h-(n/max)*h;
    const ns='http://www.w3.org/2000/svg';
    const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox',`0 0 ${W} ${H}`);svg.setAttribute('role','img');svg.setAttribute('aria-label','Посещения по группам дат');
    const add=(tag,attrs,txt)=>{const a=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs)) a.setAttribute(k,String(v));if(txt!==undefined)a.textContent=txt;svg.append(a);return a;};
    for(let i=0;i<5;i++){const value=max*i/4,yy=y(value);add('line',{x1:L,x2:W-R,y1:yy,y2:yy,class:'grid'});add('text',{x:L-9,y:yy+4,'text-anchor':'end',class:'axis'},number(value));}
    const labelStep=Math.max(1,Math.ceil(bins.length/6));
    bins.forEach((b,i)=>{if(i%labelStep===0||i===bins.length-1)add('text',{x:x(i),y:H-15,'text-anchor':i===0?'start':i===bins.length-1?'end':'middle',class:'axis'},short(b.start));});
    let segment=[];
    function draw(){if(!segment.length)return;const d=segment.map((p,i)=>(i?'L':'M')+p[0]+' '+p[1]).join(' ');
      if(segment.length>1){add('path',{d:d+' L'+segment.at(-1)[0]+' '+(T+h)+' L'+segment[0][0]+' '+(T+h)+' Z',class:'area'});add('path',{d,class:'line'});}
      segment.forEach(([xx,yy,b])=>{const c=add('circle',{cx:xx,cy:yy,r:3,class:'point'});const title=document.createElementNS(ns,'title');title.textContent=b.start+(b.start===b.end?'':' — '+b.end)+': '+number(b.count);c.append(title);});
      segment=[];
    }
    bins.forEach((b,i)=>{if(b.count===null)draw();else segment.push([x(i),y(b.count),b]);});draw();
    node.append(svg);
    const table=$('stat-chart-table');table.replaceChildren();const t=el('table',undefined,'stat-table'), body=el('tbody');
    bins.forEach(b=>{const tr=el('tr');tr.append(el('td',b.start===b.end?b.start:b.start+' — '+b.end),el('td',number(b.count)));body.append(tr);});t.append(body);table.append(t);
  }
  let tableData=[];
  function renderPaths() {
    const q=$('stat-filter').value.toLowerCase(),body=$('stat-paths');body.replaceChildren();
    const visible=tableData.filter(p=>p.path.toLowerCase().includes(q)).sort((a,b)=>(b.count??-1)-(a.count??-1)||a.path.localeCompare(b.path));
    if(!visible.length){const tr=el('tr');const td=el('td','Нет совпадений');td.colSpan=3;tr.append(td);body.append(tr);return;}
    const max=Math.max(1,...visible.map(p=>p.count??0));
    for(const p of visible){
      const tr=el('tr'),a=el('a',p.path);a.href=p.path;const td=el('td');td.append(a);
      const bar=el('td',undefined,'stat-bar-col');
      if(p.count!==null&&p.count>0){const s=el('span',undefined,'stat-bar');s.style.width=(100*p.count/max)+'%';bar.append(s);}
      tr.append(td,bar,el('td',number(p.count)));body.append(tr);
    }
  }
  function sections(data){
    const groups=[['Главная',p=>p==='/'],['Портфолио',p=>p==='/portf/'],['Резюме',p=>p==='/ru/cv/'],['Короткие ссылки',p=>p.startsWith('/s/')&&p!=='/s/'],['Служебные',p=>p==='/s/'||p==='/urlstat/dashboard/']];
    const b=$('stat-sections');b.replaceChildren();let shortCount=null,shortPartial=false;
    for(const [name,match] of groups){const chosen=data.filter(p=>match(p.path)),
      counts=chosen.map(p=>p.count).filter(n=>n!==null);
      // A missing path is not a recorded zero. Section totals are labelled incomplete.
      const total=counts.length?counts.reduce((a,n)=>a+n,0):null;
      const tr=el('tr');tr.append(el('td',name),el('td',number(total)+(total!==null&&counts.length!==chosen.length?'*':'')));b.append(tr);
      if(name==='Короткие ссылки'){shortCount=total;shortPartial=counts.length!==chosen.length;}
    }
    $('stat-short').textContent=number(shortCount)+(shortCount!==null&&shortPartial?'*':'');
  }
  let generation=0;
  async function load(days){
    const g=++generation,r=range(days);
    $('stat-range').textContent=short(r.start)+' — '+short(r.end);
    for(const button of document.querySelectorAll('[data-days]')){const active=Number(button.dataset.days)===days;button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));}
    $('stat-notice').textContent='Загружаю статистику…';
    for(const id of ['stat-total','stat-avg','stat-short','stat-pages']) $(id).textContent='—';
    $('stat-chart').replaceChildren(el('p','Загрузка…'));$('stat-chart-table').replaceChildren();
    tableData=PATHS.map(path=>({path,count:null}));renderPaths();sections(tableData);
    const total=await getCount('TOTAL',r.start,r.end); if(g!==generation)return;
    if(total.count===null){
      $('stat-notice').textContent=total.status===403?'Публичный счётчик выключен в настройках GoatCounter.':'Статистика пока недоступна.';
      $('stat-chart').replaceChildren(el('p','График появится, когда станут доступны реальные данные.'));
      return;
    }
    $('stat-total').textContent=number(total.count);
    $('stat-avg').textContent=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(total.count/days);
    $('stat-notice').textContent='Данные GoatCounter · период '+days+' дн. · график по '+r.step+' дн.';
    const jobs=[...r.bins.map(b=>({kind:'bin',...b})),...PATHS.map(path=>({kind:'path',path,start:r.start,end:r.end}))];
    const results=await mapPool(jobs,async j=>({...j,count:(await getCount(j.path||'TOTAL',j.start,j.end)).count}),3,()=>g===generation);
    if(g!==generation)return;
    const bins=results.slice(0,r.bins.length);
    tableData=results.slice(r.bins.length).map(x=>({path:x.path,count:x.count}));
    renderChart(bins,r.step);renderPaths();sections(tableData);
    $('stat-pages').textContent=String(tableData.filter(p=>p.count>0).length)+' / '+PATHS.length+(tableData.some(p=>p.count===null)?'*':'');
    if(tableData.some(p=>p.count===null)||bins.some(b=>b.count===null))$('stat-notice').textContent+=' · * неполные данные; прочерк — нет данных.';
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={range,parseCount,nextDay,getCount};return;}
  document.querySelectorAll('[data-days]').forEach(b=>b.addEventListener('click',()=>load(Number(b.dataset.days))));
  $('stat-filter').addEventListener('input',renderPaths);
  $('stat-table-toggle').addEventListener('click',()=>{const t=$('stat-chart-table');t.hidden=!t.hidden;$('stat-table-toggle').setAttribute('aria-expanded',String(!t.hidden));$('stat-table-toggle').textContent=t.hidden?'Показать таблицу':'Скрыть таблицу';});
  load(30);
})();
