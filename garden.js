'use strict';
const puzzles = [{"zones": "1100111133323333", "pets": [2, 4, 11, 13]}, {"zones": "2001203123312233", "pets": [1, 7, 8, 14]}, {"zones": "1100011000310203222034440", "pets": [4, 6, 13, 15, 22]}, {"zones": "1000011000333203332433344", "pets": [2, 5, 13, 16, 24]}, {"zones": "0011111111331123334233344", "pets": [0, 7, 14, 16, 23]}, {"zones": "2001321113222132443324444", "pets": [1, 8, 10, 19, 22]}, {"zones": "001111001111201111223111553144555554", "pets": [1, 10, 12, 20, 29, 33]}, {"zones": "110000112000112000112003442253444255", "pets": [3, 6, 14, 23, 25, 34]}, {"zones": "211100211113213333533444544444555444", "pets": [5, 9, 12, 20, 28, 31]}, {"zones": "111003111223111233444233444333554433", "pets": [4, 7, 15, 23, 26, 30]}]
// Level 41 starts with the two cats visible in the studio reference.
puzzles.push({zones:'0000200'+'1300000'+'3333300'+'3333004'+'3355544'+'3665444'+'3665444', pets:[4,7,20,22,31,40,44],given:[20,22]});
const el = id => document.getElementById(id);
const board=el('board'), level=el('level'), popup=el('popup');
const sprites=[[105,604],[105,721],[568,604],[221,721],[798,952],[337,1067],[221,1183]];
let index, puzzle, state, moves, lastTap;
puzzles.forEach((p,i)=>level.add(new Option(p.given?'Bonus · Level 41':'Level '+(i+1),i)));
function start(i){
  popup.close();
  index=i;
  puzzle=puzzles[i];
  level.value=i;
  el('number').textContent=puzzle.given?41:i+1;
  state={tiles:Array(puzzle.zones.length).fill('hidden'),fish:3,hints:3};
  for(const j of puzzle.given||[]) state.tiles[j]='found';
  moves=[];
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
        state=moves.pop(); // A double tap is one undoable reveal.
        reveal(j);
      }else{
        save();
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
  render('Tap to mark · Double-tap to reveal');
}
function save(){
  lastTap=null;
  moves.push({...state,tiles:state.tiles.slice()});
  if(moves.length>100)moves.shift();
}
function render(message){
  const n=puzzle.pets.length;
  state.tiles.forEach((value,i)=>{
    const button=board.children[i];
    button.dataset.state=value;
    button.disabled=value==='found'||value==='empty';
    button.textContent=value==='marked'?'×':value==='empty'?'·':'';
    button.setAttribute('aria-label','Row '+(1+Math.floor(i/n))+', column '+(1+i%n)+', region '+button.dataset.zone+', '+value);
  });
  el('tokens').textContent=state.hints;
  el('hint').disabled=!state.hints;
  el('undo').disabled=!moves.length;
  el('fish').setAttribute('aria-label',state.fish+' lives left');
  [...el('fish').children].forEach((f,j)=>f.classList.toggle('lost',j>=state.fish));
  const found=state.tiles.filter(t=>t==='found').length;
  el('note').textContent=message||found+' / '+n+' cats found';
  if(!state.fish) show('lost');
  else if(found===n) show('won');
}
function reveal(i,hint=false){
  save();
  if(hint)state.hints--;
  const hit=puzzle.pets.includes(i);
  if(!hit)state.fish--;
  state.tiles[i]=hit?'found':'empty';
  render(hit?undefined:'No cat here · '+state.fish+' fish left');
}
function show(mode){
  lastTap=null;
  const win=mode==='won', lost=mode==='lost';
  el('result').textContent=win?'All cats found!':lost?'Out of fish':'Paused';
  el('detail').textContent=win?'Garden complete.':lost?'Try this garden again.':'One cat per row, column and color. Cats can’t touch, even diagonally. The pencil undoes a move. The magnifier uses a hint.';
  el('next').textContent=win?(index===10?'Play again':index===9?'Play bonus level':'Next level'):lost?'Try again':'Resume';
  el('retry').hidden=lost;
  el('next').onclick=()=>win?start((index+1)%puzzles.length):lost?start(index):popup.close();
  popup.oncancel=e=>{if(win||lost)e.preventDefault()};
  popup.showModal();
}
el('pause').onclick=()=>show('pause');
el('retry').onclick=()=>start(index);
el('undo').onclick=()=>{lastTap=null;state=moves.pop();render()};
el('hint').onclick=()=>reveal(puzzle.pets.find(i=>state.tiles[i]!=='found'),true);
el('letters').onchange=e=>board.classList.toggle('letters',e.target.checked);
level.onchange=()=>start(Number(level.value));
start(location.hash === "#level-41" ? 10 : 0);
