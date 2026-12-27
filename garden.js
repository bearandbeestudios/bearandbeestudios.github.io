'use strict';
const puzzles = [{"zones": "1100111133323333", "pets": [2, 4, 11, 13]}, {"zones": "2001203123312233", "pets": [1, 7, 8, 14]}, {"zones": "1100011000310203222034440", "pets": [4, 6, 13, 15, 22]}, {"zones": "1000011000333203332433344", "pets": [2, 5, 13, 16, 24]}, {"zones": "0011111111331123334233344", "pets": [0, 7, 14, 16, 23]}, {"zones": "2001321113222132443324444", "pets": [1, 8, 10, 19, 22]}, {"zones": "001111001111201111223111553144555554", "pets": [1, 10, 12, 20, 29, 33]}, {"zones": "110000112000112000112003442253444255", "pets": [3, 6, 14, 23, 25, 34]}, {"zones": "211100211113213333533444544444555444", "pets": [5, 9, 12, 20, 28, 31]}, {"zones": "111003111223111233444233444333554433", "pets": [4, 7, 15, 23, 26, 30]}]
// Level 41 starts with the two cats visible in the studio reference.
puzzles.push({zones:'0000200'+'1300000'+'3333300'+'3333004'+'3355544'+'3665444'+'3665444', pets:[4,7,20,22,31,40,44],given:[20,22]});
const el = id => document.getElementById(id);
const board=el('board'), level=el('level'), popup=el('popup');
const sprites=[[105,604],[105,721],[568,604],[221,721],[798,952],[337,1067],[221,1183]];
const coinsPerWin=10, pawsPerToken=3;
const walletKey='petdoku.demo.wallet';
let wallet={coins:0,tokens:3};
try {
  const data=JSON.parse(sessionStorage.getItem(walletKey));
  if(data && [data.coins,data.tokens].every(v=>Number.isSafeInteger(v)&&v>=0))wallet=data;
} catch { /* Storage may be disabled. Keep the wallet in memory. */ }
function updateWallet(coins,tokens){
  wallet.coins+=coins;
  wallet.tokens+=tokens;
  try {sessionStorage.setItem(walletKey,JSON.stringify(wallet))} catch {}
}
let index, puzzle, state, lastTap;
puzzles.forEach((p,i)=>level.add(new Option(p.given?'Bonus · Level 41':'Level '+(i+1),i)));
function start(i){
  popup.close();
  index=i;
  puzzle=puzzles[i];
  level.value=i;
  el('number').textContent=puzzle.given?41:i+1;
  state={tiles:Array(puzzle.zones.length).fill('hidden'),fish:3,won:false};
  for(const j of puzzle.given||[]) state.tiles[j]='found';
  lastTap=null;
  board.replaceChildren();
  board.style.setProperty('--n',puzzle.pets.length);
  state.tiles.forEach((_,j)=>{
    const tile=document.createElement('button');
    const region=puzzle.zones[j];
    const [x,y]=sprites[region];
    tile.style.setProperty('--xy',x/912*100+'% '+y/1936*100+'%');
    tile.dataset.zone='ABCDEFG'[region];
    tile.onclick=event=>{
      const time=event.timeStamp;
      if(event.detail!==0 && lastTap?.cell===j && time-lastTap.time<360){
        reveal(j);
      }else{
        state.tiles[j]=state.tiles[j]==='marked'?'hidden':'marked';
        lastTap=event.detail===0?null:{cell:j,time};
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
    updateWallet(coinsPerWin,1);
  }
  el('coins').textContent=wallet.coins;
  el('tokens').textContent=wallet.tokens;
  el('pencil').disabled=!wallet.tokens || !safeTiles().length;
  el('hint').disabled=!state.fish || (state.fish===1 && n-found>1);
  el('fish').setAttribute('aria-label',state.fish+' lives left');
  [...el('fish').children].forEach((f,j)=>f.classList.toggle('lost',j>=state.fish));
  el('note').textContent=message||found+' / '+n+' cats found';
  if(state.won)show('won');
  else if(!state.fish)show('lost');
}
function safeTiles(){
  return state.tiles.map((_,i)=>i).filter(i=>state.tiles[i]==='hidden'&&!puzzle.pets.includes(i));
}
function pencil(){
  lastTap=null;
  const targets=safeTiles().slice(0,pawsPerToken);
  if(!targets.length||!wallet.tokens)return;
  for(const i of targets) state.tiles[i]='marked';
  updateWallet(0,-1);
  render(targets.length+' paw'+(targets.length===1?'':'s')+' placed · −1 token');
}
function reveal(i,magnifier=false){
  lastTap=null;
  if(state.won||!state.fish||i===undefined)return;
  const hit=puzzle.pets.includes(i);
  if(magnifier||!hit)state.fish--;
  state.tiles[i]=hit?'found':'empty';
  render(magnifier?'Cat found · −1 fish':hit?undefined:'No cat here · '+state.fish+' fish left');
}
function show(mode){
  lastTap=null;
  const win=mode==='won', lost=mode==='lost';
  el('result').textContent=win?'All cats found!':lost?'Out of fish':'Paused';
  el('detail').textContent=win?'+'+coinsPerWin+' coins and +1 token!':lost?'Try this garden again.':'One cat per row, column and color. Cats can’t touch, even diagonally. Pencil paws cost 1 token. Finding a cat with the magnifier costs 1 fish.';
  el('next').textContent=win?(index===10?'Play again':index===9?'Play bonus level':'Next level'):lost?'Try again':'Resume';
  el('retry').hidden=lost;
  el('next').onclick=()=>win?start((index+1)%puzzles.length):lost?start(index):popup.close();
  popup.oncancel=e=>{if(win||lost)e.preventDefault()};
  popup.showModal();
}
el('pause').onclick=()=>show('pause');
el('retry').onclick=()=>start(index);
el('pencil').onclick=pencil;
el('hint').onclick=()=>reveal(puzzle.pets.find(i=>state.tiles[i]!=='found'),true);
el('letters').onchange=e=>board.classList.toggle('letters',e.target.checked);
level.onchange=()=>start(Number(level.value));
start(location.hash === "#level-41" ? 10 : 0);
