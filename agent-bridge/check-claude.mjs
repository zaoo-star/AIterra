// Bezplatné ověření dostupnosti Claude API a API klíče, bez generování modelu.
import process from 'node:process';

const key=process.env.ANTHROPIC_API_KEY||'';
if(!key){console.error('Chybí ANTHROPIC_API_KEY. Nastav klíč v tomto PowerShellu, ale nikam ho neposílej.');process.exitCode=1}
else{
 const controller=new AbortController();
 const timer=setTimeout(()=>controller.abort(Error('Časový limit spojení (20 s)')),20000);
 try{
  console.log('Kontroluji spojení s api.anthropic.com a platnost API klíče (bez placeného generování)...');
  const response=await fetch('https://api.anthropic.com/v1/models?limit=1',{
   headers:{'x-api-key':key,'anthropic-version':'2023-06-01'},signal:controller.signal
  });
  const result=await response.json().catch(()=>({}));
  if(response.ok){
   console.log('Claude API je dostupné, klíč byl přijat (HTTP '+response.status+').');
   console.log('Ověření proběhlo bez generování odpovědi a bez zaslání klíče do výpisu.');
  }else{
   console.error('Claude API odpovědělo: HTTP '+response.status+' '+String(result.error?.type||''));
   console.error(String(result.error?.message||'Ověř přístup a stav účtu.').slice(0,200));
   process.exitCode=1;
  }
 }catch(error){
  console.error('Nepodařilo se spojit s Claude API:',String(error.message).slice(0,180));
  if(error.cause?.code)console.error('Síťový kód:',String(error.cause.code).slice(0,70));
  if(error.cause?.message)console.error('Detail:',String(error.cause.message).slice(0,170));
  console.error('Ve Windows můžeš zkontrolovat síť příkazem: Test-NetConnection api.anthropic.com -Port 443');
  console.error('Pokud používáš síťový proxy server, zkontroluj jeho nastavení v Node.js.');
  process.exitCode=1;
 }finally{clearTimeout(timer)}
}
