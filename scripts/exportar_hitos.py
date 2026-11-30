#!/usr/bin/env python3
"""Genera datos estáticos desde capturas verificadas: no consulta servidores."""
import argparse,datetime as dt,hashlib,json,shutil
from pathlib import Path
from zoneinfo import ZoneInfo
TARGETS=[50,60,70,80,90,95,100]
FAMILIES=[{'id':'PP','colour':'#1f6fd1'},{'id':'PSOE','colour':'#d12e2e'},{'id':'VOX','colour':'#2f9e44'},{'id':'FA','label':'Frente Amplio','colour':'#ef7d21'}]
def export(source,root):
 out=root/'data'/'actual';out.mkdir(parents=True,exist_ok=True)
 updates=[];mapping={}
 for chamber in ['congreso','senado']:
  for target in TARGETS:
   folder=source/chamber/str(target)
   if not (folder/'metadata.json').exists():continue
   m=json.loads((folder/'metadata.json').read_text());raw=(folder/'respuesta.json').read_bytes()
   assert hashlib.sha256(raw).hexdigest()==m['sha256']
   d=json.loads(raw);territories=d.get('provincias' if chamber=='congreso' else 'circunscripciones',[]);rows=[]
   for t in territories:
    territory=t.get('des_provincia',t.get('des_circunscripcion'))
    for p in t['resultados']:
     sig=p.get('siglas_tpa','');family={'PP':'PP','PSOE':'PSOE','Vox':'VOX','VOX':'VOX','FA':'FA'}.get(sig,'OTROS')
     mapping[(chamber,sig,p['des_partido'])]=family
     v=p['n_votos'];assert isinstance(v,int) and v>=0
     name=p['des_partido'] if chamber=='congreso' else p.get('des_candidato',p['des_partido'])+' · '+p['des_partido']
     rows.append([chamber,'ES',territory,name,family,v,sig])
   dest=out/chamber/str(target);dest.mkdir(parents=True,exist_ok=True)
   (dest/'original.json').write_bytes(raw);shutil.copyfile(folder/'metadata.json',dest/'metadata.json')
   stamp=m.get('source_timestamp');time=dt.datetime.fromisoformat(stamp.replace('Z','+00:00')).astimezone(ZoneInfo('Europe/Madrid')).strftime('%H:%M:%S') if stamp else '—'
   updates.append({'camara':chamber,'objetivo':target,'hora':time,'fecha_dato':stamp,'fecha_captura':m.get('completed_at_utc',m.get('recorded_at_utc')),'escrutado':m['observed_pct']/100,'territorios':len(territories),'rows':rows,'sha256':m['sha256'],'url':m['url'],'original':f'data/actual/{chamber}/{target}/original.json','metadata':f'data/actual/{chamber}/{target}/metadata.json'})
 data={'id':'2026-11-29','simulated':False,'source':'RTPA','targets':TARGETS,'families':FAMILIES,'updates':updates,'mapping':[{'camara':c,'siglas':s,'candidatura':n,'familia':f} for (c,s,n),f in sorted(mapping.items())]}
 content='window.CYP_LIVE='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'
 p=root/'data/elecciones/2026-11-29.js'
 changed=not p.exists() or p.read_text()!=content
 if changed:
  tmp=p.with_suffix('.tmp');tmp.write_text(content);tmp.replace(p)
  (out/'manifest.json').write_text(json.dumps({**data,'updates':[{k:v for k,v in u.items() if k!='rows'} for u in updates]},ensure_ascii=False,indent=2))
 return changed
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--capturas',required=True,type=Path);p.add_argument('--destino',type=Path,default=Path(__file__).resolve().parents[1]);a=p.parse_args();print('Actualizado' if export(a.capturas,a.destino) else 'Sin nuevos hitos')
