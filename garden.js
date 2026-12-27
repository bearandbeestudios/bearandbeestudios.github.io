'use strict';
const puzzles = [{"zones": "1100111133323333", "pets": [2, 4, 11, 13]}, {"zones": "2001203123312233", "pets": [1, 7, 8, 14]}, {"zones": "1100011000310203222034440", "pets": [4, 6, 13, 15, 22]}, {"zones": "1000011000333203332433344", "pets": [2, 5, 13, 16, 24]}, {"zones": "0011111111331123334233344", "pets": [0, 7, 14, 16, 23]}, {"zones": "2001321113222132443324444", "pets": [1, 8, 10, 19, 22]}, {"zones": "001111001111201111223111553144555554", "pets": [1, 10, 12, 20, 29, 33]}, {"zones": "110000112000112000112003442253444255", "pets": [3, 6, 14, 23, 25, 34]}, {"zones": "211100211113213333533444544444555444", "pets": [5, 9, 12, 20, 28, 31]}, {"zones": "111003111223111233444233444333554433", "pets": [4, 7, 15, 23, 26, 30]}]
const get = id => document.getElementById(id);
const colors = ['#ffacae','#badf87','#beadf4','#ffda77','#8adee6','#ffa4d7'];
const completed = new Set();
let current, puzzle, tiles, historyStack, marking;
const level = get('level');
const board = get('board');
const note = get('note');
puzzles.forEach((p,i) => level.add(new Option('Puzzle '+(i+1)+' / 10',i)));

function mode(mark) {
  marking = mark;
  get('find').setAttribute('aria-pressed',!mark);
  get('mark').setAttribute('aria-pressed',mark);
}
function start(index) {
  current = index;
  level.value = index;
  puzzle = puzzles[index];
  tiles = Array(puzzle.zones.length).fill('hidden');
  historyStack = [];
  mode(false);
  const n = puzzle.pets.length;
  board.style.setProperty('--n',n);
  board.replaceChildren();
  tiles.forEach((_,i) => {
    const tile = document.createElement('button');
    tile.dataset.zone = 'ABCDEF'[puzzle.zones[i]];
    tile.style.setProperty('--color', colors[puzzle.zones[i]]);
    tile.onclick = () => choose(i);
    board.append(tile);
  });
  render(index===0?'Start with C. It has just one tile!':'Find all '+n+' cats.');
}
function render(message) {
  const n = puzzle.pets.length;
  const found = tiles.filter(t=>t==='found').length;
  const won = found===n;
  tiles.forEach((state,i) => {
    const tile = board.children[i];
    tile.dataset.state = state;
    tile.textContent = {hidden:'',marked:'×',found:'😺',empty:'·'}[state];
    tile.disabled = won || state==='found' || state==='empty';
    tile.setAttribute('aria-label','Row '+(1+Math.floor(i/n))+', column '+(1+i%n)+', region '+tile.dataset.zone+', '+state);
  });
  get('count').textContent = found+' / '+n+' cats';
  get('undo').disabled = won || historyStack.length===0;
  for (const id of ['hint','find','mark']) get(id).disabled = won;
  get('next').hidden = !won;
  if (won) {
    completed.add(current);
    level.options[current].textContent = 'Puzzle '+(current+1)+' / 10 ✓';
    const done = completed.size===puzzles.length;
    message = done?'All ten gardens solved!':'All cats found!';
    get('next').textContent = done?'Play again':'Next puzzle →';
    get('next').focus({preventScroll:true});
  }
  note.textContent = message;
}
function choose(i,hint=false) {
  if (tiles[i]==='found' || tiles[i]==='empty') return;
  historyStack.push(tiles.slice());
  if (marking && !hint) {
    tiles[i] = tiles[i]==='marked'?'hidden':'marked';
    render(tiles[i]==='marked'?'Marked. Tap again to clear.':'Mark cleared.');
  } else {
    const hit = puzzle.pets.includes(i);
    tiles[i] = hit?'found':'empty';
    render(hint?'A cat was hiding in row '+(1+Math.floor(i/puzzle.pets.length))+', column '+(1+i%puzzle.pets.length)+'.':hit?'Found one! Check another region.':'No cat here. Try another tile.');
  }
}
level.onchange = () => start(Number(level.value));
get('find').onclick = () => {mode(false); note.textContent='Tap a tile to look for a cat.';};
get('mark').onclick = () => {mode(true); note.textContent='Tap to mark or clear a tile.';};
get('hint').onclick = () => choose(puzzle.pets.find(i=>tiles[i]!=='found'),true);
get('undo').onclick = () => {tiles=historyStack.pop();render('Last move undone.');};
get('next').onclick = () => {
  if (completed.size===puzzles.length) {
    completed.clear();
    for (const option of level.options) option.textContent=option.textContent.replace(' ✓','');
    start(0);
  } else {
    let i=current;
    do {i=(i+1)%puzzles.length;} while (completed.has(i));
    start(i);
  }
  board.firstChild.focus();
};
start(0);
