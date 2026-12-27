'use strict';
const puzzles = [
  {"zones": "1111000103320333", "pets": [2, 4, 11, 13]},
  {"zones": "2223320233002334011140111", "pets": [2, 9, 11, 18, 20]},
  {"zones": "2221121114233142330023000", "pets": [0, 7, 14, 16, 23]},
  {"zones": "255555255555133004133344113344113444", "pets": [3, 6, 16, 20, 29, 31]},
  {"zones": "133330111350111350114455144222122222", "pets": [2, 11, 12, 22, 25, 33]},
  {"zones": "0066111366611136666113222644335244433524443554444", "pets": [1, 13, 18, 21, 31, 40, 44]},
  {"zones": "1433000144000014400004440000442200044266554466665", "pets": [2, 7, 19, 22, 31, 41, 46]},
  {"zones": "0000611100006611000066337006663370006333700022337774333577444455", "pets": [5, 9, 22, 27, 32, 44, 55, 58]},
  {"zones": "0004662200442222004422220044422233744225317744253177444411177777", "pets": [5, 9, 22, 28, 39, 43, 48, 58]},
  {"zones": "333333300333330000333530000355550444355550644777856664788851666888811666888811122", "pets": [1, 14, 21, 35, 42, 45, 56, 67, 79]},
  {"zones": "7789988888778888888878888886687888888538888805553328110533332000000303220000000022200000004400000000", "pets": [4, 11, 28, 35, 47, 53, 69, 76, 82, 90]}
];
const el = id => document.getElementById(id);
const board=el('board'), level=el('level'), popup=el('popup');
const sprites=[[105,604],[105,721],[568,604],[221,721],[798,952],[337,1067],[221,1183],[221,1183],[798,952],[568,604]];
const walletKey='petdoku.demo.wallet';
let tokens=3;
function changeTokens(delta){
  tokens+=delta;
  try {sessionStorage.setItem(walletKey,JSON.stringify({tokens}))} catch {}
}
try {
  const data=JSON.parse(sessionStorage.getItem(walletKey));
  if(Number.isSafeInteger(data?.tokens)&&data.tokens>=0)tokens=data.tokens;
  changeTokens(0);
} catch { /* Use the in-memory balance if storage is unavailable. */ }
let gesture;
let index, puzzle, state, lastTap;
const finale=puzzles.length-1;
puzzles.forEach((_,i)=>level.add(new Option('',i)));
const progressKey='petdoku.demo.completed.v2';
function savedProgress(){
  try{
    const current=localStorage.getItem(progressKey);
    // Old bonus completions unlock the new finale but do not solve it.
    const count=current===null?Math.min(finale,Number(localStorage.getItem('petdoku.demo.completed.v1'))):Number(current);
    if(Number.isInteger(count)&&count>=0&&count<=puzzles.length)return count;
  }catch{}
  return 0;
}
let completed=savedProgress();
function updatePicker(){
  for(const [i,option] of Array.from(level.options).entries()){
    const n=puzzles[i].pets.length;
    const title=(i===finale?'Finale':'Level '+(i+1))+' · '+n+'×'+n;
    option.disabled=i>completed;
    option.textContent=title+(option.disabled?' · Locked':i<completed?' ✓':'');
  }
  el('progress').textContent=completed===puzzles.length?'All levels complete. Replay any puzzle.':
    completed===finale?'Solve the 10×10 finale to finish the demo.':
    'Complete Level '+(completed+1)+(completed===finale-1?' to unlock the 10×10 finale.':' to unlock Level '+(completed+2)+'.');
}
window.addEventListener('storage',event=>{
  if(event.key===progressKey){
    completed=Math.max(completed,savedProgress());
    updatePicker();
  }
});
function recordWin(){
  completed=Math.max(completed,savedProgress());
  if(index===completed){
    completed++;
    try{localStorage.setItem(progressKey,String(completed))}catch{}
  }
  updatePicker();
}
function start(i){
  if(!Number.isInteger(i)||i<0||i>=puzzles.length||i>completed){
    level.value=index;
    return;
  }
  popup.close();
  index=i;
  puzzle=puzzles[i];
  level.value=i;
  el('number').textContent=i+1;
  state={tiles:Array(puzzle.zones.length).fill('hidden'),fish:3,won:false,score:1000};
  lastTap=null;
  gesture=null;
  board.replaceChildren();
  board.style.setProperty('--n',puzzle.pets.length);
  state.tiles.forEach((_,j)=>{
    const tile=document.createElement('button');
    const region=puzzle.zones[j];
    const [x,y]=sprites[region];
    tile.style.setProperty('--xy',x/912*100+'% '+y/1936*100+'%');
    tile.dataset.zone='ABCDEFGHIJ'[region];
    tile.dataset.index=j;
    tile.onclick=event=>{
      if(event.detail===0 && editable(j)){
        lastTap=null;
        state.tiles[j]=state.tiles[j]==='marked'?'hidden':'marked';
        render();
      }
    };
    tile.onkeydown=event=>{
      if(event.key==='Enter'){
        event.preventDefault();
        if(!event.repeat) reveal(j);
      }
    };
    board.append(tile);
  });
  render('Tap for a paw · Double-tap to reveal');
}
function render(message){
  const n=puzzle.pets.length;
  state.tiles.forEach((value,i)=>{
    const button=board.children[i];
    button.dataset.state=value;
    button.disabled=value==='found'||value==='empty';
    button.textContent='';
    button.setAttribute('aria-label','Row '+(1+Math.floor(i/n))+', column '+(1+i%n)+', region '+button.dataset.zone+', '+value);
  });
  const found=state.tiles.filter(t=>t==='found').length;
  if(found===n && !state.won){
    state.won=true;
    recordWin();
    changeTokens(1);
  }
  el('tokens').textContent=tokens;
  el('pencil').disabled=!tokens || !state.tiles.some((v,i)=>editable(i)&&!puzzle.pets.includes(i));
  el('hint').disabled=!state.fish || (state.fish===1 && n-found>1);
  el('fish').setAttribute('aria-label',state.fish+' lives left');
  [...el('fish').children].forEach((f,j)=>f.classList.toggle('lost',j>=state.fish));
  el('note').textContent=message||found+' / '+n+' cats found';
  if(state.won)show('won',message);
  else if(!state.fish)show('lost');
}
function editable(i){
  return state.tiles[i]==='hidden'||state.tiles[i]==='marked';
}
board.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0||gesture)return;
  const i=Number(e.target.dataset.index);
  if(!editable(i))return;
  board.setPointerCapture(e.pointerId);
  gesture={id:e.pointerId,start:i,x:e.clientX,y:e.clientY,drag:false,
    paint:state.tiles[i]==='marked'?'hidden':'marked'};
};
function trace(e){
  const g=gesture;
  if(!g||g.id!==e.pointerId)return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/(board.clientWidth/puzzle.pets.length/3)));
  let changed=false;
  for(let k=1;k<=steps;k++){
    const tile=document.elementFromPoint(g.x+dx*k/steps,g.y+dy*k/steps);
    if(tile?.parentElement!==board)continue;
    const i=Number(tile.dataset.index);
    if(!g.drag&&i!==g.start){
      g.drag=true;
      lastTap=null;
      state.tiles[g.start]=g.paint;
      changed=true;
    }
    if(g.drag&&editable(i)&&state.tiles[i]!==g.paint){
      state.tiles[i]=g.paint;
      changed=true;
    }
  }
  g.x=e.clientX;g.y=e.clientY;
  if(changed)render();
}
board.onpointermove=trace;
board.onpointercancel=board.onlostpointercapture=e=>{
  if(gesture?.id===e.pointerId){gesture=null;lastTap=null}
};
board.onpointerup=e=>{
  if(gesture?.id!==e.pointerId)return;
  trace(e);
  const {start:i,drag,paint}=gesture;
  gesture=null;
  if(drag||!editable(i))return;
  if(lastTap?.cell===i && e.timeStamp-lastTap.time<=280){
    reveal(i);
  }else{
    state.tiles[i]=paint;
    lastTap={cell:i,time:e.timeStamp};
    render();
  }
};

// Only confirmed cells constrain a proof. A player's loose paw may be wrong.
function deduction(find){
  const n=puzzle.pets.length, cells=state.tiles.map((_,i)=>i);
  const row=i=>Math.floor(i/n), col=i=>i%n, zone=i=>puzzle.zones[i];
  const position=i=>'R'+(row(i)+1)+' C'+(col(i)+1);
  function conflict(a,b){
    if(row(a)===row(b))return 'shares a row with';
    if(col(a)===col(b))return 'shares a column with';
    if(zone(a)===zone(b))return 'shares a color with';
    if(Math.abs(row(a)-row(b))===1&&Math.abs(col(a)-col(b))===1)return 'touches';
  }
  const fixed=cells.filter(i=>state.tiles[i]==='found');
  const open=cells.filter(editable).sort((a,b)=>Number(state.tiles[a]==='marked')-Number(state.tiles[b]==='marked'));
  const candidates=open.filter(i=>!fixed.some(j=>conflict(i,j)));
  if(!find){
    for(const i of open){
      const j=fixed.find(j=>conflict(i,j));
      if(j!==undefined)return [i,position(i)+' '+conflict(i,j)+' the cat at '+position(j)+'.'];
    }
  }
  for(const [key,label] of [[row,'row'],[col,'column'],[zone,'color']]){
    for(const j of candidates){
      if(candidates.some(i=>i!==j&&key(i)===key(j)))continue;
      if(find)return [j,position(j)+' is the only possible tile in its '+label+'.'];
      const i=open.find(i=>i!==j&&conflict(i,j));
      if(i!==undefined)return [i,position(j)+' must hold its '+label+'’s cat, ruling out '+position(i)+'.'];
    }
  }
  // For harder positions, test each option against every legal completion.
  const counts=Array(n*n).fill(0);
  let total=0;
  function enumerate(r,chosen){
    if(r===n){total++;for(const i of chosen)counts[i]++;return}
    if(fixed.some(i=>row(i)===r)){enumerate(r+1,chosen);return}
    for(const i of candidates){
      if(row(i)===r&&!chosen.some(j=>conflict(i,j)))enumerate(r+1,[...chosen,i]);
    }
  }
  enumerate(0,[]);
  if(!total)return;
  const i=open.find(i=>counts[i]===(find?total:0));
  if(i!==undefined)return [i,position(i)+(find?' holds a cat in every valid layout.':' cannot hold a cat in any valid layout.')];
}
function hint(find){
  lastTap=null;
  if(gesture||state.won||!state.fish||(!find&&!tokens)|| (find&&el('hint').disabled))return;
  const proof=deduction(find);
  if(!proof){render('No proven hint available.');return}
  const [i,reason]=proof;
  state.score=Math.max(0,state.score-10);
  if(find)state.fish--;
  else changeTokens(-1);
  state.tiles[i]=find?'found':'empty';
  render(reason+' −10 pts');
}
function reveal(i){
  lastTap=null;
  if(state.won||!state.fish||!editable(i))return;
  const hit=puzzle.pets.includes(i);
  if(!hit)state.fish--;
  state.tiles[i]=hit?'found':'empty';
  render(hit?undefined:'Confirmed empty · '+state.fish+' fish left');
}
function show(mode,message){
  gesture=null;
  lastTap=null;
  const win=mode==='won', lost=mode==='lost';
  el('result').textContent=win?(index===finale?'Finale solved!':'All cats found!'):lost?'Out of fish':'Paused';
  el('detail').textContent=win?((message?message+' ':'')+'Score '+state.score+' · +1 paw token!'):lost?'Try this garden again.':'One cat per row, column and color. Cats can’t touch, even diagonally. Swipe to mark or clear. Ringed paws stay in place. The pencil confirms one empty tile for 1 token. The magnifier finds a cat for 1 fish. Each hint costs 10 points. Score '+state.score+'.';
  el('next').textContent=win?(index===finale?'Play again':index===finale-1?'Play 10×10 finale':'Next level'):lost?'Try again':'Resume';
  el('retry').hidden=lost;
  el('next').onclick=()=>win?start((index+1)%puzzles.length):lost?start(index):popup.close();
  popup.oncancel=e=>{if(win||lost)e.preventDefault()};
  popup.showModal();
}
el('pause').onclick=()=>show('pause');
el('retry').onclick=()=>start(index);
el('pencil').onclick=()=>hint(false);
el('hint').onclick=()=>hint(true);
el('letters').onchange=e=>board.classList.toggle('letters',e.target.checked);
level.onchange=()=>start(Number(level.value));
updatePicker();
const resume=Math.min(completed,puzzles.length-1);
start(resume);
el('guideButton').onclick=()=>{
  gesture=null;
  lastTap=null;
  el('guide').showModal();
};
