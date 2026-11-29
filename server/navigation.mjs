// Deterministic short-range navigation. AI chooses the destination; the simulation performs routine steps.
export function findPath(start,destination,isWalkable,{maxRange=20,maxVisited=1200}={}){
 const x0=start.x,y0=start.y,tx=destination.x,ty=destination.y;
 if(![x0,y0,tx,ty].every(Number.isSafeInteger))return null;
 const h=Math.abs(x0-tx)+Math.abs(y0-ty);
 if(h>maxRange)return null;
 if(h===0)return [];
 if(!isWalkable(tx,ty))return null;
 const key=(x,y)=>x+','+y;
 const initial=key(x0,y0);
 const visited=new Map([[initial,null]]);
 const coords=new Map([[initial,{x:x0,y:y0}]]);
 const queue=[[x0,y0]];let head=0,end=null;
 while(head<queue.length&&head<maxVisited){
  const [x,y]=queue[head++];
  for(const [nx,ny] of [[x+1,y],[x,y+1],[x-1,y],[x,y-1]]){
   const k=key(nx,ny);
   if(visited.has(k)||Math.abs(nx-x0)+Math.abs(ny-y0)>maxRange+10||!isWalkable(nx,ny))continue;
   visited.set(k,key(x,y));coords.set(k,{x:nx,y:ny});
   if(nx===tx&&ny===ty){end=k;break}
   queue.push([nx,ny]);
  }
  if(end)break;
 }
 if(!end)return null;
 const route=[];for(let k=end;k!==initial;k=visited.get(k))route.push(coords.get(k));
 route.reverse();
 return route.length<=maxRange+10?route:null;
}
