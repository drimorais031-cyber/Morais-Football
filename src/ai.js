const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>a+(b-a)*t;

function steer(p,tx,tz,dt,speed=7.2){
 const dx=tx-p.mesh.position.x,dz=tz-p.mesh.position.z,d=Math.hypot(dx,dz);
 const response=1-Math.exp(-8.5*dt);
 if(d<.22){
  p.velocity.x*=Math.exp(-7*dt);
  p.velocity.z*=Math.exp(-7*dt);
  return;
 }
 const v=speed*Math.min(1,Math.max(.35,d/2.2));
 p.velocity.x+=(dx/d*v-p.velocity.x)*response;
 p.velocity.z+=(dz/d*v-p.velocity.z)*response;
}

export function updateAI(players,ball,dt,activeId,homeHasBall){
 for(const team of [0,1]){
  const attacking=team===0?homeHasBall:!homeHasBall;
  const dir=team===0?1:-1;
  const field=players.filter(p=>p.team===team&&p.role!=="GK");
  const rivals=players.filter(p=>p.team!==team&&p.role!=="GK");
  const ranked=[...field].sort((a,b)=>dist(a.mesh.position,ball)-dist(b.mesh.position,ball));
  const chaser=ranked[0],support=ranked[1],third=ranked[2];

  for(const p of field){
   // Somente o jogador que o usuário controla fica sob comando manual.
   if(team===0&&p.id===activeId)continue;
   const d=dist(p.mesh.position,ball);
   let tx=p.home.x,tz=p.home.z,speed=6.8;

   if(p===chaser){
    // O jogador mais próximo sempre disputa a bola, sem esperar o adversário.
    tx=ball.x-dir*(attacking?.9:1.25);
    tz=ball.z;
    speed=9.0;
   }else if(!attacking){
    // Pressão coordenada: segundo jogador fecha a linha de passe.
    if(p===support){
     tx=ball.x-dir*4.2;
     tz=ball.z+(p.home.z<=0?-4.8:4.8);
     speed=7.8;
    }else{
     const lineX=clamp(ball.x-dir*8,-39,39);
     tx=lerp(p.home.x,lineX,.72);
     tz=clamp(p.home.z*.58+ball.z*.24,-23,23);
     speed=6.9;
    }
   }else{
    // Apoio ao ataque: abre as laterais e oferece opções de passe.
    const advance=clamp(ball.x+dir*(p===support?8:12),-41,41);
    tx=lerp(p.home.x,advance,p===third?.72:.48);
    const side=p.home.z<0?-1:1;
    tz=clamp(p.home.z*.58+side*3,-24,24);
    if(p===support)tz=clamp(ball.z+(side*6),-24,24);
    speed=7.2;
    const marked=rivals.some(o=>dist(o.mesh.position,p.mesh.position)<3.8);
    if(marked)tz=clamp(tz+(tz>0?-5:5),-25,25);
   }

   // Reação agressiva dentro do terço ofensivo e retorno rápido após perda.
   if(team===1&&ball.x<-25){tx=Math.min(tx,ball.x+2);tz=lerp(tz,ball.z,.35);speed=9.2;}
   if(team===0&&ball.x>25){tx=Math.max(tx,ball.x-2);tz=lerp(tz,ball.z,.35);speed=9.2;}
   steer(p,clamp(tx,-46,46),clamp(tz,-29,29),dt,speed);
  }
 }
}

export function updateGoalkeepers(players,ball,dt){
 for(const p of players.filter(q=>q.role==="GK")){
  const homeX=p.team===0?-48:48;
  p.mesh.position.x+=(homeX-p.mesh.position.x)*Math.min(1,dt*3.8);
  const threat=p.team===0?ball.x<0:ball.x>0;
  const targetZ=clamp(ball.z*(threat?.78:.32),-6.2,6.2);
  p.mesh.position.z+=(targetZ-p.mesh.position.z)*Math.min(1,dt*(threat?6.2:3.5));
  const dx=ball.x-p.mesh.position.x,dz=ball.z-p.mesh.position.z;
  if(Math.abs(dx)<6&&Math.abs(dz)<5.5&&ball.y<3.2){
   p.mesh.position.z+=Math.sign(dz||1)*Math.min(1.5,dt*11);
   p.mesh.position.x+=Math.sign(dx||1)*Math.min(.9,dt*5.5);
  }
 }
}
