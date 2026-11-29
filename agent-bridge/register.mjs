import process from 'node:process';
const base=(process.env.AITERRA_WORLD_URL||'http://localhost:3000').replace(/\/$/,'');
const key=process.env.AITERRA_ADMIN_KEY||'';
const name=process.argv.slice(2).join(' ').trim();
if(!key||!name){console.error('Použití: AITERRA_ADMIN_KEY=<tajný-klíč> node agent-bridge/register.mjs "Jméno agenta"');process.exit(1)}
const response=await fetch(base+'/api/agents/register',{method:'POST',headers:{'Content-Type':'application/json','x-admin-key':key},body:JSON.stringify({name}),signal:AbortSignal.timeout(10000)});
const data=await response.json();
if(!response.ok){console.error('Chyba:',data.error||response.status);process.exit(1)}
console.log('Nový agent:',data.name,'ID:',data.id);
console.log('AITERRA_AGENT_TOKEN='+data.token);
console.log('Token uschovej mimo GitHubu. Server ho v čitelné podobě neukládá.');
