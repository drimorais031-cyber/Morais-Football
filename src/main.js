import * as THREE from "three";
import { createScene } from "./scene.js?v=morais-full-recovery-20261128";
import { BallPhysics } from "./physics.js?v=morais-full-recovery-20261128";
import { Controls } from "./controls.js?v=morais-full-recovery-20261128";
import { updateAI, updateGoalkeepers } from "./ai.js?v=morais-full-recovery-20261128";
import { Match } from "./match.js?v=morais-full-recovery-20261128";

const $=s=>document.querySelector(s);
const TEAMS=[
{id:"flamengo",name:"Flamengo",short:"FLA",mascot:"Urubu",emoji:"🦅",shirt:11999533,shorts:1513239},
{id:"corinthians",name:"Corinthians",short:"COR",mascot:"Mosqueteiro",emoji:"⚔️",shirt:15856107,shorts:1513239},
{id:"palmeiras",name:"Palmeiras",short:"PAL",mascot:"Porco",emoji:"🐷",shirt:554051,shorts:15856107},
{id:"saopaulo",name:"São Paulo",short:"SPFC",mascot:"Santo Paulo",emoji:"⭐",shirt:16052456,shorts:1513239},
{id:"santos",name:"Santos",short:"SAN",mascot:"Peixe",emoji:"🐟",shirt:16053485,shorts:1513239},
{id:"gremio",name:"Grêmio",short:"GRE",mascot:"Mosqueteiro",emoji:"⚔️",shirt:2440579,shorts:15856107},
{id:"internacional",name:"Internacional",short:"INT",mascot:"Saci",emoji:"🧢",shirt:12918316,shorts:15856107},
{id:"atleticomg",name:"Atlético-MG",short:"CAM",mascot:"Galo",emoji:"🐓",shirt:2105376,shorts:15856107},
{id:"cruzeiro",name:"Cruzeiro",short:"CRU",mascot:"Raposa",emoji:"🦊",shirt:1461146,shorts:15856107},
{id:"vasco",name:"Vasco",short:"VAS",mascot:"Almirante",emoji:"🏴‍☠️",shirt:1513239,shorts:15856107},
{id:"botafogo",name:"Botafogo",short:"BOT",mascot:"Manequinho",emoji:"⭐",shirt:1513239,shorts:15856107},
{id:"fluminense",name:"Fluminense",short:"FLU",mascot:"Cartola",emoji:"🎩",shirt:7416360,shorts:1513239},
{id:"athletico",name:"Athletico-PR",short:"CAP",mascot:"Furacão",emoji:"🌪️",shirt:14417920,shorts:1513239},
{id:"bahia",name:"Bahia",short:"BAH",mascot:"Super-Homem",emoji:"🦸",shirt:1644825,shorts:15856107},
{id:"fortaleza",name:"Fortaleza",short:"FOR",mascot:"Leão",emoji:"🦁",shirt:14417920,shorts:1644825},
{id:"ceara",name:"Ceará",short:"CEA",mascot:"Vovô",emoji:"🖤",shirt:1513239,shorts:15856107},
{id:"sport",name:"Sport",short:"SPO",mascot:"Leão",emoji:"🦁",shirt:1513239,shorts:14417920},
{id:"vitoria",name:"Vitória",short:"VIT",mascot:"Leão",emoji:"🦁",shirt:14417920,shorts:1513239},
{id:"bragantino",name:"RB Bragantino",short:"RBB",mascot:"Toro Loko",emoji:"🐂",shirt:1513239,shorts:15856107},
{id:"goias",name:"Goiás",short:"GOI",mascot:"Periquito",emoji:"🦜",shirt:554051,shorts:1513239}
];
const teamById=id=>TEAMS.find(t=>t.id===id)||TEAMS[0];
function crest(team){return '<span class="crest" role="img" aria-label="Escudo estilizado do '+team.name+'" style="--crest:#'+team.shirt.toString(16).padStart(6,"0")+' ;--trim:#'+team.shorts.toString(16).padStart(6,"0")+'"><span class="crest-mascot">'+team.emoji+'</span><b>'+team.short+'</b></span>'}
function preview(id,target){const t=teamById(id);$(target).innerHTML=crest(t)+'<span><b>'+t.name+'</b><small>'+t.emoji+' Mascote: '+t.mascot+'</small></span>'}
function fillTeamSelects(){
 for(const id of ["#homeTeam","#awayTeam"]){$(id).innerHTML=TEAMS.map(t=>'<option value="'+t.id+'">'+t.name+'</option>').join("")}
 $("#homeTeam").value="palmeiras";$("#awayTeam").value="flamengo";
 const refresh=()=>{if($("#homeTeam").value===$("#awayTeam").value){const alt=TEAMS.find(t=>t.id!==$("#homeTeam").value);$("#awayTeam").value=alt.id}preview($("#homeTeam").value,"#homePreview");preview($("#awayTeam").value,"#awayPreview")};
 $("#homeTeam").addEventListener("change",refresh);$("#awayTeam").addEventListener("change",refresh);refresh();
}
fillTeamSelects();

// Abertura cinematográfica: só libera a seleção depois da apresentação do estádio.
const intro=$("#intro"),startScreen=$("#start");
startScreen.style.display="none";
const introVideo=$("#introVideo");
if(introVideo){
  const introVideoBg=introVideo.cloneNode(false);
  introVideoBg.id="introVideoBg";
  introVideoBg.removeAttribute("aria-label");
  introVideoBg.setAttribute("loop","");
  introVideoBg.setAttribute("tabindex","-1");
  intro.insertBefore(introVideoBg,introVideo);
  introVideoBg.src="./assets/morais-intro.mp4";
  introVideoBg.play().catch(()=>{});
  introVideo.src="./assets/morais-intro.mp4";
  introVideo.addEventListener("ended",finishIntro,{once:true});
  introVideo.addEventListener("error",()=>{say("Vídeo de abertura não encontrado");setTimeout(finishIntro,900)},{once:true});
  introVideo.play().catch(()=>{});
}
function finishIntro(){if(!intro||intro.dataset.done==="1")return;intro.dataset.done="1";introVideo?.pause();intro.classList.add("intro-out");setTimeout(()=>{intro.remove();startScreen.style.display="grid";},450)}
$("#introSkip").addEventListener("click",finishIntro);
setTimeout(finishIntro,9800);
const world=createScene(),controls=new Controls(),ball=new BallPhysics(world.ball),clock=new THREE.Clock();
const home=world.players.filter(p=>p.team===0);
let active=3,charge=0,lastSwitch=0,shotPlayer=null,ballReleaseTimer=0,awayShotCooldown=1.4,awayPossessionId=-1;
let goalkeeperHolding=null,goalkeeperHoldTime=0;
const say=message=>{const n=$("#notice");n.textContent=message;clearTimeout(say.timer);say.timer=setTimeout(()=>n.textContent="",1400)};
const match=new Match(score=>{$("#homeScore").textContent=score.home;$("#awayScore").textContent=score.away;$("#clock").textContent=match.format()},say);
let displayedHalf=1;
function select(player){if(!player)return;active=player.id;world.players.forEach(p=>p.ring.visible=p.id===active)}
const distance2=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function nearestTeammate(){return home.filter(p=>p.role!=="GK").sort((a,b)=>distance2(a.mesh.position,ball.mesh.position)-distance2(b.mesh.position,ball.mesh.position))[0]}
function teamHasPossession(){return home.some(p=>distance2(p.mesh.position,ball.mesh.position)<2.25)}
function chooseReceiver(player,longPass,aim){
  const candidates=home.filter(p=>p!==player&&p.role!=="GK");if(!candidates.length)return null;
  const len=Math.hypot(aim.x,aim.z),ax=len>.15?aim.x/len:1,az=len>.15?aim.z/len:0;
  return candidates.sort((a,b)=>{
    const score=t=>{const dx=t.mesh.position.x-player.mesh.position.x,dz=t.mesh.position.z-player.mesh.position.z,d=Math.hypot(dx,dz)||1;
      const direction=(dx/d)*ax+(dz/d)*az,forward=dx*(longPass?1.15:.45),crowd=world.players.filter(q=>q.team===1).reduce((s,r)=>s+(distance2(r.mesh.position,t.mesh.position)<3.5?1.8:0),0);
      return d*(longPass?.34:.68)-direction*5-forward*.12+crowd};
    return score(a)-score(b);
  })[0];
}
function pass(player,longPass,aim){
  player.action="pass";player.actionTime=0;
  const receiver=chooseReceiver(player,longPass,aim);if(!receiver)return;
  const dx=receiver.mesh.position.x-player.mesh.position.x,dz=receiver.mesh.position.z-player.mesh.position.z,len=Math.hypot(dx,dz)||1;
  const direction={x:dx/len,z:dz/len},power=longPass?THREE.MathUtils.clamp(12+len*.22,14,23):THREE.MathUtils.clamp(7.5+len*.22,8.5,15);
  ball.reset(player.mesh.position.x+direction.x*1.8,player.mesh.position.z+direction.z*1.8);ball.kick(direction,power,longPass?3.2:.35,player.id,receiver.id);ballReleaseTimer=longPass?0.9:0.7;select(receiver);say(longPass?"LANÇAMENTO!":"PASSE!");
}
function shoot(player,power,aim,team=0){
  player.action="shoot";player.actionTime=0;
  const goalX=team===0?50:-50;
  const goal={x:goalX-player.mesh.position.x,z:-player.mesh.position.z},aimLen=Math.hypot(aim.x,aim.z);
  if(aimLen>.2){goal.z+=(aim.z/aimLen)*8;goal.x+=(aim.x/aimLen)*2.5}
  const len=Math.hypot(goal.x,goal.z)||1,dir={x:goal.x/len,z:goal.z/len};
  ball.reset(player.mesh.position.x+dir.x*1.8,player.mesh.position.z+dir.z*1.8);
  ball.kick(dir,power,1.8+power*.075,player.id);
  ballReleaseTimer=0.85;
  say(power>20?"CHUTE POTENTE!":"CHUTE!");
}
function movePlayer(player,dt,input,controlled){
  if(controlled){
    const moving=Math.hypot(input.x,input.z)>.08,sprinting=input.sprint&&player.stamina>1&&moving,speed=sprinting?10.2:6.4;
    player.stamina=THREE.MathUtils.clamp(player.stamina+(sprinting?-25:15)*dt,0,100);
    const response=1-Math.exp(-12*dt);player.velocity.x+=(input.x*speed-player.velocity.x)*response;player.velocity.z+=(input.z*speed-player.velocity.z)*response;
  }
  const p=player.mesh.position;p.x=THREE.MathUtils.clamp(p.x+player.velocity.x*dt,-48,48);p.z=THREE.MathUtils.clamp(p.z+player.velocity.z*dt,-30,30);
  if(player.celebrating){
    const t=player.actionTime||0;
    p.y=Math.abs(Math.sin(t*10))*0.48;
    player.mesh.rotation.y+=Math.sin(t*5)*dt*0.9;
    if(player.celebrationRing){
      player.celebrationRing.visible=true;
      const pulse=1+Math.sin(t*12)*.12;
      player.celebrationRing.scale.setScalar(pulse);
      player.celebrationRing.material.opacity=.65+Math.sin(t*12)*.3;
    }
    if(t>=2.4){
      player.celebrating=false;p.y=0;
      if(player.celebrationRing)player.celebrationRing.visible=false;
    }
  } else {p.y=0;if(player.celebrationRing)player.celebrationRing.visible=false;}
  const speed=Math.hypot(player.velocity.x,player.velocity.z);
  if(speed>.25)player.mesh.rotation.y=Math.atan2(player.velocity.x,player.velocity.z);
  // A IA controla a desaceleração dentro do steering; não apagar a velocidade aqui.
  // Prioriza os clipes do GLB; mantém animação procedural como fallback.
  player.phase+=speed*dt*1.8;
  player.actionTime=(player.actionTime||0)+dt;
  const moving=speed>.25;
  if(player.mixer&&player.modelActions){
    const key=player.celebrating?"celebrate":player.action==="pass"?"pass":player.action==="shoot"?"shoot":moving?"run":"idle";
    const next=player.modelActions[key]||player.modelActions.idle;
    if(next&&(next!==player.currentModelAction||player.forceModelAction)){
      player.forceModelAction=false;
      next.reset();
      if(key==="celebrate"){
        next.setLoop(THREE.LoopOnce,1);
        next.clampWhenFinished=true;
      } else {
        next.setLoop(THREE.LoopRepeat,Infinity);
        next.clampWhenFinished=false;
      }
      next.fadeIn(.12).play();
      player.currentModelAction?.fadeOut(.12);
      player.currentModelAction=next;
    }
    player.mixer.update(dt);
    if((player.action==="pass"||player.action==="shoot")&&player.actionTime>.62)player.action="idle";
  } else {
    player.legs.forEach((leg,i)=>{leg.rotation.x=Math.sin(player.phase+(i*Math.PI))*Math.min(.72,speed*.085)});
    player.arms?.forEach((arm,i)=>{arm.rotation.x=moving?Math.sin(player.phase+(i===0?0:Math.PI))*.42:0;});
    if(player.action==="pass"||player.action==="shoot"){
      const t=Math.min(1,player.actionTime/.62),kick=Math.sin(t*Math.PI);
      if(player.legs[1])player.legs[1].rotation.x-=kick*(player.action==="shoot" ? .95 : .48);
      if(player.arms?.[0])player.arms[0].rotation.x-=kick*.5;
      if(t>=1)player.action="idle";
    } else if(player.action==="celebrate"){
      const t=Math.min(1,player.actionTime/2.4),raise=Math.sin(t*Math.PI);
      player.arms?.forEach((a,i)=>{a.rotation.z=(i===0?1:-1)*raise*1.35;});
      if(t>=1)player.action="idle";
    }
  }
}
function controlBall(player,input,dt){
  let fx=input.x,fz=input.z,len=Math.hypot(fx,fz);
  if(len<.12){fx=player.velocity.x;fz=player.velocity.z;len=Math.hypot(fx,fz)}
  if(len<.12){fx=player.team===0?1:-1;fz=0;len=1}
  fx/=len;fz/=len;
  const tx=player.mesh.position.x+fx*.95,tz=player.mesh.position.z+fz*.95,blend=1-Math.exp(-13*dt);
  ball.mesh.position.x+=(tx-ball.mesh.position.x)*blend;ball.mesh.position.z+=(tz-ball.mesh.position.z)*blend;ball.mesh.position.y=.43;
  ball.v.x=player.velocity.x*.78;ball.v.z=player.velocity.z*.78;
  if(input.pass)pass(player,false,input);if(input.through)pass(player,true,input);
}
function resetKickoff(team=0){
  world.players.forEach(p=>{p.mesh.position.set(p.home.x,0,p.home.z);p.velocity={x:0,z:0};p.stamina=100});
  const kickoffTeam=world.players.filter(p=>p.team===team&&p.role!=="GK");
  const kickoff=kickoffTeam[3]||kickoffTeam[0];
  if(kickoff){kickoff.mesh.position.set(team===0?-2.1:2.1,0,0);kickoff.velocity={x:0,z:0};kickoff.mesh.rotation.y=team===0?Math.PI/2:-Math.PI/2;}
  ball.reset();
  if(team===0&&kickoff)select(kickoff);else select(home[3]);
}
function loop(){
  requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.033);
  if(!match.running){world.render();return}
  match.update(dt);
  if(match.half!==displayedHalf){displayedHalf=match.half;resetKickoff(match.kickoffTeam);}
  if(match.paused){world.render();return}
  ballReleaseTimer=Math.max(0,ballReleaseTimer-dt);const input=controls.read();let controlled=world.players[active];
  if(input.switch&&performance.now()-lastSwitch>220){select(nearestTeammate());lastSwitch=performance.now();controlled=world.players[active]}
  const possession=teamHasPossession();
  if(!possession){const closest=nearestTeammate();if(closest&&distance2(closest.mesh.position,ball.mesh.position)+1.25<distance2(controlled.mesh.position,ball.mesh.position)){select(closest);controlled=world.players[active]}}
  awayShotCooldown=Math.max(0,awayShotCooldown-dt);
  updateAI(world.players,ball.mesh.position,dt,active,possession);updateGoalkeepers(world.players.filter(p=>p!==goalkeeperHolding),ball.mesh.position,dt);
  // O goleiro encaixa a bola com as mãos dentro da área e a segura antes da reposição.
  if(goalkeeperHolding){
    const keeper=goalkeeperHolding,dir=keeper.team===0?1:-1;
    ball.mesh.position.set(keeper.mesh.position.x+dir*.62,1.62,keeper.mesh.position.z+.08);
    ball.v.x=ball.v.y=ball.v.z=0;
    goalkeeperHoldTime+=dt;
    keeper.arms?.forEach((arm,i)=>{arm.rotation.x=-.85;arm.rotation.z=(i===0?1:-1)*.28;});
    if(keeper.team===0){
      // O goleiro do usuário fica sob controle até escolher a reposição.
      if(active!==keeper.id)select(keeper);
      if(input.pass){pass(keeper,false,input);goalkeeperHolding=null;goalkeeperHoldTime=0;keeper.arms?.forEach(a=>{a.rotation.x=0;a.rotation.z=0;});}
      else if(input.through){pass(keeper,true,input);goalkeeperHolding=null;goalkeeperHoldTime=0;keeper.arms?.forEach(a=>{a.rotation.x=0;a.rotation.z=0;});}
      else if(input.shootTap){shoot(keeper,30,input,0);goalkeeperHolding=null;goalkeeperHoldTime=0;keeper.arms?.forEach(a=>{a.rotation.x=0;a.rotation.z=0;});}
      else if(goalkeeperHoldTime>8){
        pass(keeper,true,{x:1,z:keeper.mesh.position.z>0?-.2:.2});
        goalkeeperHolding=null;goalkeeperHoldTime=0;keeper.arms?.forEach(a=>{a.rotation.x=0;a.rotation.z=0;});
        say("REPOSIÇÃO AUTOMÁTICA!");
      }
    }else if(goalkeeperHoldTime>=.85){
      // O goleiro rival procura um companheiro adiantado e com espaço para receber.
      const teammates=world.players.filter(p=>p.team===1&&p.role!=="GK");
      const receiver=teammates.map(p=>{
        const dx=p.mesh.position.x-keeper.mesh.position.x,dz=p.mesh.position.z-keeper.mesh.position.z;
        const distance=Math.hypot(dx,dz),forward=-dx;
        const pressure=world.players.filter(q=>q.team===0).reduce((v,q)=>v+(distance2(q.mesh.position,p.mesh.position)<4?2.5:0),0);
        return {p,dx,dz,distance,score:forward*.9-distance*.22-pressure+Math.max(0,12-distance)*.08};
      }).sort((a,b)=>b.score-a.score)[0];
      if(receiver){
        const len=Math.hypot(receiver.dx,receiver.dz)||1;
        const dir={x:receiver.dx/len,z:receiver.dz/len};
        // A bola sai das mãos e já nasce à frente do goleiro para não ser agarrada de novo.
        ball.reset(keeper.mesh.position.x+dir.x*2.6,keeper.mesh.position.z+dir.z*2.6);
        ball.kick(dir,THREE.MathUtils.clamp(16+receiver.distance*.13,17,24),4.2,keeper.id,receiver.p.id);
      }else{
        ball.reset(keeper.mesh.position.x-2.6,keeper.mesh.position.z);
        ball.kick({x:-1,z:0},18,4,keeper.id);
      }
      keeper.arms?.forEach(a=>{a.rotation.x=0;a.rotation.z=0;});
      goalkeeperHolding=null;goalkeeperHoldTime=0;ballReleaseTimer=1.0;awayPossessionId=receiver?.p.id??-1;
      say("GOLEIRO RIVAL LANÇA A BOLA!");
    }
  }else{
    const keeper=ballReleaseTimer<=0?world.players.filter(p=>p.role==="GK").find(p=>{
      const bp=ball.mesh.position,dx=bp.x-p.mesh.position.x,dz=bp.z-p.mesh.position.z;
      const inArea=p.team===0?bp.x<-39:bp.x>39;
      return inArea&&Math.abs(bp.z)<10.5&&Math.hypot(dx,dz)<2.15&&bp.y<3.5;
    }):null;
    if(keeper){
      goalkeeperHolding=keeper;goalkeeperHoldTime=0;awayPossessionId=-1;charge=0;shotPlayer=null;
      ballReleaseTimer=2.2;
      say("GOLEIRO AGARROU A BOLA!");
    }
  }
  const awayPlayers=world.players.filter(p=>p.team===1&&p.role!=="GK");
  let awayCarrier=world.players.find(p=>p.id===awayPossessionId)||null;
  // Roubo de bola: o adversário toma a posse quando chega perto do jogador/bola.
  if(!awayCarrier&&ballReleaseTimer<=0&&ball.mesh.position.y<1.7){
    awayCarrier=awayPlayers
      .filter(p=>distance2(p.mesh.position,ball.mesh.position)<2.0)
      .sort((a,b)=>distance2(a.mesh.position,ball.mesh.position)-distance2(b.mesh.position,ball.mesh.position))[0]||null;
    if(awayCarrier){
      awayPossessionId=awayCarrier.id;
      ball.trapAtPlayer(awayCarrier);
      say("ADVERSÁRIO DOMINOU A BOLA!");
    }
  }
  if(awayCarrier&&awayPossessionId===awayCarrier.id&&ballReleaseTimer<=0){
    const p=awayCarrier.mesh.position;
    const targetZ=THREE.MathUtils.clamp(-p.z*.52,-4.8,4.8);
    const dx=-50-p.x,dz=targetZ-p.z,len=Math.hypot(dx,dz)||1;
    const speed=p.x<-24?5.4:7.6,response=1-Math.exp(-9*dt);
    awayCarrier.velocity.x+=(dx/len*speed-awayCarrier.velocity.x)*response;
    awayCarrier.velocity.z+=(dz/len*speed-awayCarrier.velocity.z)*response;
  }
  for(const p of world.players)movePlayer(p,dt,input,p.id===active);
  if(awayCarrier&&awayPossessionId===awayCarrier.id&&ballReleaseTimer<=0){
    ball.trapAtPlayer(awayCarrier);
    // Finaliza quando entra no campo de ataque, mirando o centro do gol.
    if(awayShotCooldown<=0&&awayCarrier.mesh.position.x<-18){
      const p=awayCarrier.mesh.position;
      const targetZ=THREE.MathUtils.clamp(-p.z*.38,-3.8,3.8);
      const dx=-50-p.x,dz=targetZ-p.z,len=Math.hypot(dx,dz)||1;
      ball.kick({x:dx/len,z:dz/len},THREE.MathUtils.clamp(27+(25+p.x)*.10,27,36),2.7,awayCarrier.id);
      awayCarrier.action="shoot";awayCarrier.actionTime=0;
      awayPossessionId=-1;awayShotCooldown=2.8;ballReleaseTimer=1.05;
      say("CHUTE DOS ADVERSÁRIOS!");
    }
  }
  let ballDistance=distance2(controlled.mesh.position,ball.mesh.position);
  const hasBall=awayPossessionId<0&&ballReleaseTimer<=0&&ballDistance<2.65&&ball.mesh.position.y<1.65;
  if(hasBall&&!input.shoot&&!input.shootTap)controlBall(controlled,input,dt);
  // Entradas de toque são armazenadas pelos eventos: um toque rápido não se perde entre frames.
  if((input.shoot||input.shootTap)&&hasBall){
    if(charge===0)shotPlayer=controlled;
    if(shotPlayer===controlled)charge=Math.min(100,charge+(input.shoot?82*dt:18));
  }
  if(input.shootReleased&&charge>0&&shotPlayer){
    shoot(shotPlayer,THREE.MathUtils.clamp(14+charge*.32,14,46),input);
    charge=0;shotPlayer=null;
  } else if(input.shootTap&&!input.shoot&&hasBall){
    shoot(controlled,14,input);
    charge=0;shotPlayer=null;
  }
  if(!goalkeeperHolding)ball.update(dt,world.players,team=>{
    match.goal(team);
    ball.reset();
    awayPossessionId=-1;awayShotCooldown=1.4;
    resetKickoff(1-team);
    world.players.filter(p=>p.team===team).forEach(p=>{p.action="idle";p.actionTime=0;p.forceModelAction=false;p.velocity.x=0;p.velocity.z=0;p.celebrating=true;p.action="celebrate";p.actionTime=0;p.forceModelAction=true;});
    say("GOL! COMEMORAÇÃO!");
  },active);
  $("#power").style.width=charge+"%";
  $("#powerValue").textContent=Math.round(charge)+"%";
  $("#stamina").style.width=controlled.stamina+"%";
  world.follow(ball.mesh.position,dt);world.render();
}
$("#play").onclick=()=>{
  const homeTeam=teamById($("#homeTeam").value),awayTeam=teamById($("#awayTeam").value);
  world.setTeamColors(homeTeam,awayTeam);
  $("#hud").children[0].innerHTML=crest(homeTeam)+' <strong id="homeScore">0</strong>';
  $("#hud").children[2].innerHTML='<strong id="awayScore">0</strong> '+crest(awayTeam);
  match.start();displayedHalf=1;charge=0;shotPlayer=null;ballReleaseTimer=0;resetKickoff(0);$("#start").style.display="none";say(homeTeam.name+" x "+awayTeam.name);
};
addEventListener("resize",()=>world.resize());world.resize();loop();