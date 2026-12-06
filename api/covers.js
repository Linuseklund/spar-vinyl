// Public metadata lookup; no photos, tokens, or arbitrary URLs are sent upstream.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UA='SPAR-Vinyl/1.0 (https://spar-vinyl.vercel.app)';
const clean=(v,n=160)=>String(v||'').trim().slice(0,n);
const vinyl='(format:Vinyl OR format:"12\\\" Vinyl" OR format:"7\\\" Vinyl" OR format:"10\\\" Vinyl")';
const quote=v=>'"'+v.replace(/([\\"])/g,'\\$1')+'"';
module.exports=async function(req,res){
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'GET krävs.'})}
 const mode=clean(req.query.mode,12);
 try{
  if(mode==='art'){
   const id=clean(req.query.id,40);if(!UUID.test(id))return res.status(400).json({error:'Ogiltig utgåva.'});
   const r=await fetch('https://coverartarchive.org/release/'+id+'/',{headers:{'User-Agent':UA,Accept:'application/json'},signal:AbortSignal.timeout(10000)});
   if(r.status===404)return res.status(200).json({front:[],back:[]});
   if(!r.ok)throw Error('Bildarkivet är tillfälligt otillgängligt.');
   const d=await r.json();const images=(d.images||[]).filter(i=>/^\d+$/.test(String(i.id))).sort((a,b)=>Number(!!b.approved)-Number(!!a.approved));
   const list=side=>images.filter(i=>i[side]===true||(i.types||[]).includes(side==='front'?'Front':'Back')).slice(0,8).map(i=>({url:'https://coverartarchive.org/release/'+id+'/'+i.id+'-500.jpg',comment:clean(i.comment,100)}));
   res.setHeader('Cache-Control','public, s-maxage=300, stale-while-revalidate=600');return res.status(200).json({front:list('front'),back:list('back')});
  }
  if(mode!=='search')return res.status(400).json({error:'Ogiltig sökning.'});
  const q=clean(req.query.q),artist=clean(req.query.artist,100),title=clean(req.query.title,100),cat=clean(req.query.catno,70);
  let query;
  if(/^\d{8,14}$/.test(q))query='barcode:'+q;
  else if(q)query=quote(q).replace(/[\r\n]/g,' ')+' AND '+vinyl;
  else if(cat)query='catno:'+quote(cat)+' AND '+vinyl+(artist?' AND artist:'+quote(artist):'');
  else if(artist||title)query=[artist?'artist:'+quote(artist):'',title?'release:'+quote(title):'',vinyl].filter(Boolean).join(' AND ');
  else return res.status(400).json({error:'Ange artist, titel, streckkod eller katalognummer.'});
  if(q&&!/^\d{8,14}$/.test(q)){const words=q.replace(/[^\p{L}\p{N}\s-]/gu,' ').trim().split(/\s+/).filter(Boolean).slice(0,8);if(words.length)query=words.map(w=>'(artist:'+quote(w)+' OR release:'+quote(w)+' OR catno:'+quote(w)+')').join(' AND ')+' AND '+vinyl}
  const url=new URL('https://musicbrainz.org/ws/2/release/');url.searchParams.set('query',query);url.searchParams.set('fmt','json');url.searchParams.set('limit','15');
  const request=async query=>{url.searchParams.set('query',query);const r=await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'},signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('Musikdatabasen svarade inte. Försök igen.');return r.json()};
  let d=await request(query);
  if(!(d.releases||[]).length&&query.includes(vinyl)){await new Promise(r=>setTimeout(r,1100));d=await request(query.replace(' AND '+vinyl,''))}
  const results=(d.releases||[]).filter(x=>UUID.test(x.id)).map(x=>({id:x.id,title:x.title||'',artist:(x['artist-credit']||[]).map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join(''),year:(x.date||'').slice(0,4),country:x.country||'',barcode:x.barcode||'',label:(x['label-info']||[]).map(a=>a.label?.name).filter(Boolean).join(', '),catno:(x['label-info']||[]).map(a=>a['catalog-number']).filter(Boolean).join(', '),format:(x.media||[]).map(m=>m.format).filter(Boolean).join(', ')}));
  res.setHeader('Cache-Control','public, s-maxage=60, stale-while-revalidate=120');return res.status(200).json({results});
 }catch(e){return res.status(502).json({error:e.message==='Bildarkivet är tillfälligt otillgängligt.'?e.message:'Sökningen kunde inte slutföras just nu. Försök igen.'})}
};
