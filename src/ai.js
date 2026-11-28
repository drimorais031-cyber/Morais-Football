const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>a+(b-a)*t;

function moveTo(p,tx,tz,dt,speed){
 const dx=tx-p.mesh.position.x,dz=tz-p.mesh.position.z,d=Math.hypot(dx,dz);
 if(d<.18){p.velocity.x*=Math.exp(-10*dt);p.velocity.z*=Math.exp(-10*dt);return;}
 const wanted=Math.min(speed,Math.max(2.8,d*2.2));
 const k=1-Math.exp(-10*dt);
 p.velocity.x+=(dx/d*wanted-p.velocity.x)*k;
 p.velocity.z+=(dz/d*wanted-p.velocity.z)*k;
}

export function updateAI(players,ball,dt,activeId,homeHasBall){
 const home=players.filter(p=>p.team===0&&p.role!=="GK");
 const away=players.filter(p=>p.team===1&&p.role!=="GK");
 const homeRank=[...home].sort((a,b)=>dist(a.mesh.position,ball)-dist(b.mesh.position,ball));
 const awayRank=[...away].sort((a,b)=>dist(a.mesh.position,ball)-dist(b.mesh.position,ball));
 const homeCarrier=homeRank[0],awayCarrier=awayRank[0];

 // Companheiros do usuário: apoio real, aproximação para passe e recomposição.
 for(const p of home){
  if(p.id===activeId)continue;
  const rank=homeRank.indexOf(p);
  let tx=p.home.x,tz=p.home.z,speed=6.2;
  if(homeHasBall){
   if(rank===0){tx=ball.x+1.0;tz=ball.z; speed=7.2;}
   else {tx=clamp(ball.x+8+(rank*2),-42,42);tz=clamp(p.home.z*.55+ball.z*.35,-25,25);speed=6.5;}
  }else{
   if(rank===0){tx=ball.x+1.0;tz=ball.z;speed=7.8;}
   else {tx=lerp(p.home.x,ball.x-5,.58);tz=lerp(p.home.z,ball.z+(p.home.z<0?-5:5),.42);speed=6.8;}
  }
  moveTo(p,clamp(tx,-47,47),clamp(tz,-29,29),dt,speed);
 }

 // Adversários: um caça a bola, outro fecha o portador e os demais marcam.
 for(const p of away){
  const rank=awayRank.indexOf(p);
  let tx=p.home.x,tz=p.home.z,speed=6.8;
  if(rank===0){
   tx=ball.x-1.05;tz=ball.z;speed=9.8;
  }else if(rank===1){
   const carrier=homeCarrier||{mesh:{position:ball}};
   tx=lerp(ball.x,carrier.mesh.position.x,.35)-2.2;
   tz=lerp(ball.z,carrier.mesh.position.z,.35)+(p.home.z<0?-2.5:2.5);
   speed=8.3;
  }else{
   const mark=home.filter(h=>h.id!==activeId).sort((a,b)=>dist(a.mesh.position,p.mesh.position)-dist(b.mesh.position,p.mesh.position))[0]||homeCarrier;
   if(homeHasBall&&mark){
    tx=mark.mesh.position.x-2.0;tz=mark.mesh.position.z;
   }else{
    tx=lerp(p.home.x,ball.x-5,.5);
    tz=lerp(p.home.z,ball.z+(p.home.z<0?-4:4),.35);
   }
   speed=7.1;
  }
  moveTo(p,clamp(tx,-47,47),clamp(tz,-29,29),dt,speed);
 }
}

export function updateGoalkeepers(players,ball,dt){
 for(const p of players.filter(q=>q.role==="GK")){
  const homeX=p.team===0?-48:48;
  p.mesh.position.x+=(homeX-p.mesh.position.x)*Math.min(1,dt*4.5);
  const threat=p.team===0?ball.x<0:ball.x>0;
  const targetZ=clamp(ball.z*(threat?.82:.3),-6.5,6.5);
  p.mesh.position.z+=(targetZ-p.mesh.position.z)*Math.min(1,dt*(threat?7:3.5));
  const dx=ball.x-p.mesh.position.x,dz=ball.z-p.mesh.position.z;
  if(Math.abs(dx)<7&&Math.abs(dz)<6&&ball.y<3.5){
   p.mesh.position.z+=Math.sign(dz||1)*Math.min(1.8,dt*12);
   p.mesh.position.x+=Math.sign(dx||1)*Math.min(1.1,dt*6);
  }
 }
}
