// Public metadata lookup; no photos, tokens, or arbitrary URLs are sent upstream.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const UA='SPAR-Vinyl/1.0 (https://spar-vinyl.vercel.app)';
const clean=(v,n=160)=>String(v||'').trim().slice(0,n);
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
  if(mode==='details'){
   const id=clean(req.query.id,40);if(!UUID.test(id))return res.status(400).json({error:'Ogiltig utgåva.'});
   const url=new URL('https://musicbrainz.org/ws/2/release/'+id);url.searchParams.set('fmt','json');url.searchParams.set('inc','artist-credits+labels+recordings+artist-rels+recording-level-rels+genres+release-groups');
   const r=await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'},signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error('Utgåvans information kunde inte hämtas.');
   const x=await r.json();const tracks=(x.media||[]).flatMap(m=>(m.tracks||[]).map(t=>({position:t.number||String(t.position||''),title:t.title||t.recording?.title||'',duration:t.length?Math.floor(t.length/60000)+':'+String(Math.floor(t.length/1000)%60).padStart(2,'0'):'',relations:t.recording?.relations||[]})));
   const producer=[...new Set([...(x.relations||[]),...tracks.flatMap(t=>t.relations)].filter(a=>/produc/i.test(a.type||'')).map(a=>a.artist?.name).filter(Boolean))].join(', ');
   const genre=[...new Set([...(x.genres||[]),...(x['release-group']?.genres||[])].map(g=>g.name).filter(Boolean))].join(', ');
   return res.status(200).json({producer,genre,tracks:tracks.map(({relations,...t})=>t),year:(x.date||'').slice(0,4),country:x.country||'',label:(x['label-info']||[]).map(a=>a.label?.name).filter(Boolean).join(', '),catno:(x['label-info']||[]).map(a=>a['catalog-number']).filter(Boolean).join(', '),format:(x.media||[]).map(m=>m.format).filter(Boolean).join(', ')});
  }
  if(mode==='albums'){
   const term=clean(req.query.q);if(!term)return res.status(400).json({error:'Ange artist och titel.'});
   const url=new URL('https://itunes.apple.com/search');url.searchParams.set('term',term);url.searchParams.set('entity','album');url.searchParams.set('media','music');url.searchParams.set('country','SE');url.searchParams.set('limit','12');
   const r=await fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('Albumkällan är tillfälligt otillgänglig.');
   const j=await r.json();const results=(j.results||[]).filter(x=>x.collectionId&&/^https:\/\/is\d+-ssl\.mzstatic\.com\//i.test(x.artworkUrl100||'')).map(x=>({id:String(x.collectionId),artist:x.artistName||'',title:x.collectionName||'',genre:x.primaryGenreName||'',year:(x.releaseDate||'').slice(0,4),front:x.artworkUrl100.replace(/100x100bb(?=\.)/,'600x600bb'),link:x.collectionViewUrl||''}));
   return res.status(200).json({results});
  }
  if(mode!=='search')return res.status(400).json({error:'Ogiltig sökning.'});
  const q=clean(req.query.q),artist=clean(req.query.artist,100),title=clean(req.query.title,100),cat=clean(req.query.catno,70);
  let query,exactPhotoQuery;
  if(/^\d{8,14}$/.test(q))query='barcode:'+q;
  else if(q)query=quote(q).replace(/[\r\n]/g,' ');
  else if(cat)query='catno:'+quote(cat)+(artist?' AND artist:'+quote(artist):'');
  else if(artist||title)query=[artist?'artist:'+quote(artist):'',title?'release:'+quote(title):''].filter(Boolean).join(' AND ');
  else return res.status(400).json({error:'Ange artist, titel, streckkod eller katalognummer.'});
  if(q&&!/^\d{8,14}$/.test(q)){const words=q.replace(/[^\p{L}\p{N}\s-]/gu,' ').trim().split(/\s+/).filter(Boolean).slice(0,8);if(words.length)query=words.map(w=>'(artist:'+quote(w)+' OR release:'+quote(w)+' OR catno:'+quote(w)+')').join(' AND ')}
  if(req.query.photo==='1'&&q&&!/^\d{8,14}$/.test(q)){
   const words=[...new Set(q.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[])]
    .filter(word=>word.length>1&&!/^(the|and|side|records|stereo|vinyl|rpm)$/.test(word)).slice(0,8);
   if(words.length){
    const terms=words.map(word=>{
     const token=word.length>=4&&/\p{L}/u.test(word)?word+'~1':quote(word);
     return '(artist:'+token+' OR release:'+token+')';
    });
    const exactPairs=words.slice(0,5).slice(1).map((_,index)=>{
     const left=quote(words.slice(0,index+1).join(' '));
     const right=quote(words.slice(index+1).join(' '));
     return '(artist:'+left+' AND release:'+right+') OR (artist:'+right+' AND release:'+left+')';
    });
    if(words.length===2)exactPhotoQuery=exactPairs.join(' OR ');
    const exactBoost=exactPairs.length?' ('+exactPairs.join(' OR ')+')^18':'';
    query='+('+terms.join(' OR ')+') +(format:vinyl OR format:shellac OR format:acetate)'+exactBoost+
     ' (tag:electronic OR tag:techno OR tag:house OR tag:ambient OR tag:trance)^2';
   }
  }
  const url=new URL('https://musicbrainz.org/ws/2/release/');url.searchParams.set('query',query);url.searchParams.set('fmt','json');url.searchParams.set('limit','50');
  let retryAvailable=true;
  const request=async query=>{
   url.searchParams.set('query',query);
   for(;;){
    let response;
    try{
     response=await fetch(url,{headers:{'User-Agent':UA,Accept:'application/json'},signal:AbortSignal.timeout(8000)});
     if(response.ok)return await response.json();
    }catch(error){
     console.warn('MusicBrainz lookup failed',error.cause?.code||error.name);
    }
    const status=response?.status;
    if(status)console.warn('MusicBrainz response',status);
    const retryAfter=response?.headers.get('retry-after');
    const delay=retryAfter===null||retryAfter===undefined?1200:Number(retryAfter)*1000;
    if(!retryAvailable||(status&&status<500&&status!==429)||!Number.isFinite(delay)||delay>3000)
     throw Error('Musikdatabasen svarade inte. Försök igen.');
    retryAvailable=false;
    await new Promise(resolve=>setTimeout(resolve,Math.max(1200,delay)));
   }
  };
  const isVinyl=x=>(x.media||[]).some(m=>/vinyl|shellac|acetate/i.test(m.format||''));
  let d;
  if(exactPhotoQuery){
   d=await request(exactPhotoQuery);
   if(!d.releases?.some(isVinyl)){
    await new Promise(resolve=>setTimeout(resolve,1100));
    d=null;
   }
  }
  if(!d)d=await request(query);
  const results=(d.releases||[]).filter(x=>UUID.test(x.id)).sort((a,b)=>Number(isVinyl(b))-Number(isVinyl(a))||Number(b.score||0)-Number(a.score||0)).slice(0,15).map(x=>({id:x.id,title:x.title||'',artist:(x['artist-credit']||[]).map(a=>(a.name||a.artist?.name||'')+(a.joinphrase||'')).join(''),year:(x.date||'').slice(0,4),country:x.country||'',barcode:x.barcode||'',label:(x['label-info']||[]).map(a=>a.label?.name).filter(Boolean).join(', '),catno:(x['label-info']||[]).map(a=>a['catalog-number']).filter(Boolean).join(', '),format:(x.media||[]).map(m=>m.format).filter(Boolean).join(', ')}));
  res.setHeader('Cache-Control','public, s-maxage=60, stale-while-revalidate=120');return res.status(200).json({results});
 }catch(e){return res.status(502).json({error:e.message==='Bildarkivet är tillfälligt otillgängligt.'?e.message:'Sökningen kunde inte slutföras just nu. Försök igen.'})}
};
