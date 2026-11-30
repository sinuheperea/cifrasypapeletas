(() => {
  'use strict';
  const $=id=>document.getElementById(id), L=window.CYP_LIVE, T=CYP.t;
  const en=()=>CYP.lang==='en';
  const text=(es,eng)=>en()?eng:es;
  const families=[...L.families,{id:'OTROS',label:'Otros',colour:'#728098'}];
  const st={camara:'congreso',target:Math.max(50,...L.updates.filter(u=>u.camara==='congreso').map(u=>u.objetivo)),prov:'',fam:Object.fromEntries(families.map(f=>[f.id,true]))};
  const panel=new CYP.Panel($('live-panel'));
  const updates=()=>L.updates.filter(u=>u.camara===st.camara);
  const current=()=>updates().find(u=>u.objetivo===st.target);
  const pct=n=>CYP.fmt(n*100,2)+' %';
  const name=f=>f.id==='FA'?'Frente':f.id==='OTROS'?T('OTROS'):f.id;
  const select=(rows,fam)=>rows.filter(r=>(!st.prov||r[2]===st.prov)&&(fam?r[4]===fam:st.fam[r[4]]));
  const records=rows=>rows.map((r,i)=>({v:r[5],row:i+1,ctx:r[2]+' · '+r[3]}));
  const analyse=rows=>CYP.analyse(records(rows),{});
  CYP.route='live';
  Object.assign(CYP.I18N.es,{'live.h1':'Benford durante la noche electoral','live.lead':'Datos provisionales reales del Congreso y del Senado. Compara las primeras cifras de los votos en cada provincia o circunscripción a medida que avanza el recuento.','live.hour':'Escrutinio','live.evo':'Evolución del escrutinio'});
  Object.assign(CYP.I18N.en,{'live.h1':'Benford on election night','live.lead':'Real provisional Congress and Senate data. Compare the leading digits of vote counts across provinces or constituencies as counting progresses.','live.hour':'Counted','live.evo':'Evolution across milestones'});
  function render(keepSlider=false){
    CYP.applyI18n();CYP.renderBar();
    const us=updates(),u=current();
    $('live-card').innerHTML=CYP.electionCard({id:L.id,date:L.id,name:{es:'Elecciones generales',en:'General election'}}, {sources:[{label:'RTPA',url:u?.url||'https://www.rtpa.es/elecciones-generales-2026',es:'',en:''},...(u?[{label:text('Datos originales','Original data'),url:'../'+u.original,es:'',en:''}]:[])]});
    $('provisional-alert').textContent=text('⚠ Resultados NO oficiales, a la espera del BOE. El modelo de Benford es exploratorio y no constituye, per se, una prueba de irregularidades.','⚠ Unofficial results; awaiting publication in the BOE. The Benford model is exploratory and does not, per se, constitute evidence of irregularities.');
    if(!keepSlider) $('live-hours').innerHTML=`<input id="scrutiny-range" type="range" min="50" max="100" step="0.01" value="${u?u.escrutado*100:50}" aria-label="${text('Escrutinio','Counted')}" aria-valuetext="${u?pct(u.escrutado)+' · '+u.hora:text('Sin datos disponibles','No data available')}" ${us.length?'':'disabled'}>`;
    $('scrutiny-range').oninput=e=>{if(!us.length)return;const value=+e.target.value;st.target=us.reduce((a,b)=>Math.abs(b.escrutado*100-value)<Math.abs(a.escrutado*100-value)?b:a).objetivo;render(true);};
    $('scrutiny-range').setAttribute('aria-valuetext',u?pct(u.escrutado):text('Sin datos','No data'));
    $('scrutiny-range').onchange=()=>render();
    const provs=[...new Set((u?.rows||[]).map(r=>r[2]))].sort((a,b)=>a.localeCompare(b,'es'));
    $('live-filters').innerHTML=`<div class="fg"><div class="radioseg">${['congreso','senado'].map(c=>`<label><input type="radio" name="live-cam" value="${c}" ${st.camara===c?'checked':''}><span>${T(c)}</span></label>`).join('')}</div></div><div class="fg">${families.map(f=>`<label class="chip"><input type="checkbox" data-fam="${f.id}" ${st.fam[f.id]?'checked':''}><span class="sw" style="background:${f.colour}"></span>${name(f)}</label>`).join('')}</div><div class="fg"><select id="territory" aria-label="${T('hem.prov')}"><option value="">${text('Todos los territorios','All territories')}</option>${provs.map(p=>`<option ${p===st.prov?'selected':''} value="${CYP.esc(p)}">${CYP.esc(p)}</option>`).join('')}</select></div>`;
    $('live-filters').querySelectorAll('[name=live-cam]').forEach(el=>el.onchange=()=>{st.camara=el.value;st.prov='';st.target=Math.max(50,...updates().map(x=>x.objetivo));render();});
    $('live-filters').querySelectorAll('[data-fam]').forEach(el=>el.onchange=()=>{st.fam[el.dataset.fam]=el.checked;render();});
    $('territory').onchange=e=>{st.prov=e.target.value;render();};
    if(!u){
      $('live-provenance').textContent=text('Esta cámara todavía no tiene un corte disponible.','No update is available for this chamber yet.');
      $('live-panel').hidden=true;$('live-parties').innerHTML='';return;
    }
    $('live-panel').hidden=false;
    $('live-provenance').textContent='';
    panel.set({kind:'numbers',records:records(select(u.rows)),name:[T(st.camara),st.prov||text('Todos los territorios','All territories')].join(' · '),kicker:`${pct(u.escrutado)} ${text('escrutado','counted')}`});
    $('live-parties').innerHTML=families.filter(f=>st.fam[f.id]).map(f=>{const res=analyse(select(u.rows,f.id)),t=res.tests.d1;return `<div class="pcard"><div class="ph"><b><span class="sw" style="background:${f.colour}"></span>${name(f)}</b><small>n ${CYP.count(res.n)}</small></div>${t?CYP.sparkline(t,f.colour)+`<div class="pf">${CYP.sema(t)}<span class="sv">${CYP.sigValue(t)}</span>${CYP.sigQ(t)}</div>`:text('Sin observaciones válidas','No valid observations')}</div>`;}).join('');
  }
  $('authors').innerHTML=[['Sinuhé Perea-Puente','0000-0002-5869-5701'],['Yanxue Wang','0009-0006-5523-5351'],['David Martínez-Rubio','0000-0002-4345-5422']].map(([n,o])=>`<a href="https://orcid.org/${o}" target="_blank" rel="noopener">${n}</a>`).join(' · ');
  document.addEventListener('cyp:change',render);
  document.addEventListener('cyp:redraw',render);
  render();
})();
