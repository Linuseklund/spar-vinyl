// Optional, explicitly requested reverse image search; credentials stay server-side.
const {timingSafeEqual}=require('node:crypto');
const validImage=s=>typeof s==='string'&&s.length<=1600000&&/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const safeText=x=>String(x||'').trim().slice(0,160);
function same(a,b){const x=Buffer.from(String(a||'')),y=Buffer.from(String(b||''));return x.length===y.length&&timingSafeEqual(x,y)}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const key=process.env.GOOGLE_VISION_API_KEY,pass=process.env.SPAR_SCAN_PASSWORD;
 const enabled=Boolean(key&&pass&&pass.length>=16);
 if(req.method==='GET')return res.status(200).json({enabled});
 if(req.method!=='POST'){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'POST krävs.'})}
 if(!enabled)return res.status(503).json({error:'Visuell webbsökning är ännu inte aktiverad.'});
 if(!same(req.headers['x-spar-scan'],pass))return res.status(401).json({error:'Fel lösenord för bildsökning.'});
 let body=req.body;if(typeof body==='string'){try{body=JSON.parse(body)}catch{return res.status(400).json({error:'Ogiltig begäran.'})}}
 const images=body?.images;if(!Array.isArray(images)||images.length<1||images.length>2||!images.every(validImage))return res.status(400).json({error:'Skicka en eller två giltiga omslagsbilder.'});
 try{
  const response=await fetch('https://vision.googleapis.com/v1/images:annotate',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({requests:images.map(s=>({image:{content:s.split(',')[1]},features:[{type:'WEB_DETECTION',maxResults:10}]}))}),signal:AbortSignal.timeout(18000)});
  if(!response.ok)return res.status(502).json({error:'Bildtjänsten kunde inte genomföra sökningen. Kontrollera Google Cloud-konfigurationen.'});
  const data=await response.json(),guesses=[],entities=[],pages=[];
  for(const a of data.responses||[]){
   if(a.error)continue;const w=a.webDetection||{};
   for(const g of w.bestGuessLabels||[])if(g.label)guesses.push(safeText(g.label));
   for(const e of (w.webEntities||[]).slice(0,6))if(e.description)entities.push(safeText(e.description));
   for(const p of (w.pagesWithMatchingImages||[]).slice(0,5))if(p.pageTitle)pages.push(safeText(p.pageTitle.replace(/<[^>]*>/g,'')));
  }
  return res.status(200).json({guesses:[...new Set(guesses)].slice(0,6),entities:[...new Set(entities)].slice(0,10),pages:[...new Set(pages)].slice(0,8)});
 }catch{return res.status(502).json({error:'Visuell webbsökning misslyckades.'})}
};