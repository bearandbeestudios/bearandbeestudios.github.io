'use strict';
const levels = [
  {"rows": ["BR", "RB", ""], "goal": 3},
  {"rows": ["BRRR", "YBBB", "GYYY", "RGGG", ""], "goal": 5},
  {"rows": ["RRRY", "BYYY", "GBBB", "RGGG", ""], "goal": 7},
  {"rows": ["YYYG", "GRRR", "RBBB", "YBGG", ""], "goal": 9},
  {"rows": ["GBYY", "GBGB", "GRRR", "RBYY", ""], "goal": 11},
  {"rows": ["RBBG", "GPPP", "BGYY", "RRRB", "PYGY", ""], "goal": 13},
  {"rows": ["RYGB", "PPRG", "RPRP", "GBBB", "GYYY", ""], "goal": 15},
  {"rows": ["RYPGG", "RRYPP", "RPGBG", "GBBBB", "RYPYY", ""], "goal": 17},
  {"rows": ["BBOBO", "OGYYY", "GRRRR", "BYPOG", "PGYGR", "BOPPP", ""], "goal": 20},
  {"rows": ["GPYYY", "PBBBB", "RYOGP", "OPYPO", "RGOBO", "RRGRG", ""], "goal": 24},
  {"rows": ["BYYYYY", "PPRGOB", "GBRRBG", "POGGYG", "PPOOPO", "OBBRRR", ""], "goal": 35}
];
const $=id=>document.getElementById(id);
const ctx=$('lot').getContext('2d'), art=$('art'), picker=$('level');
const colors={
 R:['Red',454,720,155,73,364],B:['Blue',453,870,156,74,513],
 Y:['Yellow',266,870,155,74,660],G:['Green',259,1026,161,76,808],
 P:['Purple',453,870,156,74,513,62],O:['Orange',266,870,155,74,660,-32]
};
const key='parktwist.web.best.v1';
let scores=[];
function readScores(){
  try{
    const stored=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(stored))for(let i=0;i<levels.length;i++){
      if(!Number.isSafeInteger(stored[i])||stored[i]<levels[i].goal)break;
      scores[i]=Math.min(scores[i]||Infinity,stored[i]);
    }
  }catch{}
}
readScores();
let level,rows,capacity,historyStack,chosen=-1,hint=null,busy=false,buttons=[],shaking=-1;
$('quick').checked=matchMedia('(prefers-reduced-motion: reduce)').matches;
const title=i=>i===levels.length-1?'Finale':'Level '+(i+1);
levels.forEach((_,i)=>picker.add(new Option(title(i),i)));
function refresh(){
  [...picker.options].forEach((o,i)=>{
    o.disabled=i>scores.length;
    o.textContent=title(i)+(o.disabled?' · Locked':scores[i]?' ✓':'');
  });
  $('progress').textContent=scores[level]?'Best · '+scores[level]+' moves':level===10?'Finish the finale to clear the lot.':'Clear this lot to unlock '+title(level+1)+'.';
}
window.addEventListener('storage',e=>{if(e.key===key){readScores();refresh()}});
const locked=s=>s.length===capacity && [...s].every(c=>c===s[0]);
const won=b=>b.every(s=>!s||locked(s));
function valid(b,i,j){
  const a=b[i],d=b[j];
  return i!==j&&a&&!locked(a)&&d.length<capacity&&(!d||a[0]===d[0]);
}
function moved(b,i,j){
  const copy=b.slice();copy[j]=b[i][0]+b[j];copy[i]=b[i].slice(1);return copy;
}
// Equivalent row permutations share one search state. Keep actual row indices for the hint.
function solve(b){
  const queue=[[b,null]],seen=new Set([b.slice().sort().join('|')]);
  for(let k=0;k<queue.length;k++){
    const [cur,first]=queue[k];
    if(won(cur))return first;
    for(let i=0;i<cur.length;i++)for(let j=0;j<cur.length;j++){
      if(!valid(cur,i,j))continue;
      const next=moved(cur,i,j),signature=next.slice().sort().join('|');
      if(!seen.has(signature)){
        seen.add(signature);queue.push([next,first||[i,j]]);
      }
    }
  }
  return null;
}
function message(s){$('status').textContent=s}
function promptMove(){
  if(!level&&historyStack.length===1)return "Match the front color to fill a row.";
  if(!level&&!historyStack.length)return 'Tap the first row, then the empty row.';
  return 'Tap a row to select its leftmost car.';
}
function layout(i){
  const t=i/(rows.length-1), y=rows.length===3?820+i*245:755+640*t;
  const x=252-22*t,end=991+39*t,w=(end-x)/capacity;
  const h=Math.min(155,112+16*t,640/(rows.length-1)*.81);
  return {x,y,w,h,end,aisle:160-20*t};
}
function car(c,x,y,w,angle=0,selected=false){
  const [,sx,sy,sw,sh,,hue]=colors[c],h=w*sh/sw;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  if(selected){
    ctx.beginPath();ctx.roundRect(-w/2-4,-h/2-5,w+8,h+10,17);
    ctx.strokeStyle='#ffb124';ctx.lineWidth=9;ctx.shadowColor='#ffcf4f';ctx.shadowBlur=12;ctx.stroke();ctx.shadowBlur=0;
  }
  ctx.save();
  ctx.beginPath();ctx.roundRect(-w/2,-h/2,w,h,w*.125);ctx.clip();
  if(hue)ctx.filter='hue-rotate('+hue+'deg)';
  ctx.drawImage(art,sx,sy,sw,sh,-w/2,-h/2,w,h);
  ctx.restore();
  if($('letters').checked){
    ctx.fillStyle='#2e2243';ctx.beginPath();ctx.arc(0,0,h*.36,0,7);ctx.fill();
    ctx.fillStyle='white';ctx.font='bold '+h*.52+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(c,0,0);
  }
  ctx.restore();
}
function draw(moving){
  if(!art.naturalWidth)return;
  ctx.clearRect(0,0,1080,1920);
  ctx.fillStyle='#898ba3';
  ctx.beginPath();ctx.moveTo(80,640);ctx.lineTo(1007,640);ctx.lineTo(1066,1555);ctx.lineTo(23,1555);ctx.fill();
  rows.forEach((s,i)=>{
    const {x,y,w,h,end}=layout(i),left=x-13,top=y-h/2;
    ctx.fillStyle='#3e3f4d';ctx.fillRect(left,top,end-left,h);
    ctx.fillStyle='#fffdee';
    for(let j=0;j<=capacity;j++)ctx.fillRect(x+j*w-3,top,6,h);
    for(let j=0;j<5;j++)ctx.fillRect(left,top+10+j*(h-20)/4,12,4);
    const mark=hint?.[0]===i||chosen===i?'#ffac12':hint?.[1]===i?'#c790ff':locked(s)?'#47e890':null;
    for(const yy of [top,y+h/2]){
      ctx.fillStyle=mark||'#ffd54f';ctx.fillRect(left-4,yy-7,end-left+15,14);
      ctx.fillStyle='#fffef2';ctx.fillRect(left-4,yy-3,end-left+15,6);
      ctx.fillStyle=mark||'#efbe2f';
      for(let j=0;j<=capacity;j++)ctx.fillRect(x+w*j-3,yy-10,7,19);
    }
    if(mark){
      ctx.strokeStyle=mark;ctx.lineWidth=8;ctx.strokeRect(left-3,top-6,end-left+9,h+12);
    }
    [...s].forEach((c,j)=>{
      if(moving?.source===i&&j===0)return;
      const shift=shaking===i&&!j?12*Math.sin(performance.now()/17):0;
      car(c,end-(s.length-j-.5)*w+shift,y-2,Math.min(w*.84,h*1.82),0,!j&&(chosen===i||hint?.[0]===i));
    });
    if(locked(s)){
      ctx.fillStyle='#166944';ctx.beginPath();ctx.arc(end-5,top+6,20,0,7);ctx.fill();
      ctx.strokeStyle='white';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(end-15,top+5);ctx.lineTo(end-8,top+12);ctx.lineTo(end+6,top-2);ctx.stroke();
    }
  });
  if(moving)car(moving.c,moving.x,moving.y,moving.w,moving.a);
}
function render(){
  $('title').textContent=title(level);
  $('goal').textContent='Goal: '+levels[level].goal+' moves';
  $('moves').textContent=historyStack.length;
  $('hud').classList.toggle('wide',rows.length>5);
  $('counts').replaceChildren();
  for(const c of Object.keys(colors).slice(0,rows.length-1)){
    const count=rows.includes(c.repeat(capacity))?capacity:0;
    const badge=document.createElement('span'),icon=document.createElement('i');
    badge.setAttribute('aria-label',colors[c][0]+' '+count+' of '+capacity);
    icon.style.setProperty('--x',colors[c][5]/1041.6*100+'%');
    if(colors[c][6])icon.style.filter='hue-rotate('+colors[c][6]+'deg)';
    badge.append(icon,count+'/'+capacity);$('counts').append(badge);
  }
  buttons.forEach((button,i)=>{
    const s=rows[i];
    button.setAttribute('aria-pressed',String(chosen===i));
    button.setAttribute('aria-label','Row '+(i+1)+', '+([...s].map(c=>colors[c][0]).join(', ')||'empty')+(locked(s)?', complete':''));
  });
  for(const id of ['undo','hint','restart','settings','level'])$(id).disabled=busy||(id==='undo'&&!historyStack.length);
  draw();
}
function start(i){
  if(busy||!Number.isInteger(i)||i<0||i>=levels.length||i>scores.length){picker.value=level;return}
  $('finish').close();level=i;picker.value=i;rows=levels[i].rows.slice();capacity=rows[0].length;
  historyStack=[];chosen=-1;hint=null;shaking=-1;
  $('roads').replaceChildren();
  buttons=rows.map((_,j)=>{
    const button=document.createElement('button'),{y}=layout(j);
    const height=Math.min(220,640/(rows.length-1));
    Object.assign(button.style,{left:'18%',width:'79%',top:(y-height/2)/19.2+'%',height:height/19.2+'%'});
    button.onclick=()=>tap(j);$('roads').append(button);return button;
  });
  refresh();render();message(promptMove());
}
function animate(i,j){
  const a=layout(i),b=layout(j),dir=Math.sign(b.y-a.y);
  const x0=a.end-(rows[i].length-.5)*a.w,x1=b.end-(rows[j].length+.5)*b.w;
  const r=Math.min(69,Math.abs(a.y-b.y)*.42);
  const d1=x0-a.aisle-r,turn=Math.PI*r/2,d2=Math.abs(a.y-b.y)-2*r,d3=x1-b.aisle-r;
  const total=d1+2*turn+d2+d3;
  return new Promise(resolve=>{
    const startTime=performance.now();
    function frame(now){
      const t=Math.min(1,(now-startTime)/(230+total*.57));
      let d=total*(t*t*(3-2*t)),x,y,angle=0;
      if(d<d1){x=x0-d;y=a.y}
      else if((d-=d1)<turn){
        const u=d/r;x=a.aisle+r-r*Math.sin(u);y=a.y+dir*r*(1-Math.cos(u));angle=-dir*u;
      }else if((d-=turn)<d2){
        x=a.aisle+(b.aisle-a.aisle)*d/d2;y=a.y+dir*(r+d);angle=-dir*Math.PI/2;
      }else if((d-=d2)<turn){
        const u=d/r;x=b.aisle+r*(1-Math.cos(u));y=b.y-dir*r*(1-Math.sin(u));angle=-dir*(Math.PI/2-u);
      }else{x=b.aisle+r+d-turn;y=b.y}
      draw({source:i,c:rows[i][0],x,y:y-2,w:Math.min((a.w+(b.w-a.w)*t)*.84,a.h*1.82),a:angle});
      if(t===1)resolve();else requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
}
async function drive(i,j,undo=false){
  busy=true;chosen=-1;hint=null;shaking=-1;render();
  message(undo?'Undoing the last move…':'Parking in row '+(j+1)+'…');
  if(!$('quick').checked)await animate(i,j);
  if(undo)historyStack.pop();else historyStack.push([i,j]);
  rows=moved(rows,i,j);busy=false;render();
  if(won(rows)){
    const moves=historyStack.length,goal=levels[level].goal;
    readScores();scores[level]=Math.min(scores[level]||Infinity,moves);
    try{localStorage.setItem(key,JSON.stringify(scores))}catch{}
    refresh();message('Every row is sorted!');
    $('result').textContent=level===10?'Finale cleared!':title(level)+' cleared!';
    const stars=moves<=goal?3:moves<=goal+Math.ceil(goal*.4)?2:1;
    $('stars').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);
    $('summary').textContent=moves+' moves · Goal '+goal+' · Best '+scores[level];
    $('next').textContent=level===10?'Back to Level 1':level===9?'Play finale':'Next level';
    $('finish').showModal();return;
  }
  const stuck=!rows.some((_,a)=>rows.some((_,b)=>valid(rows,a,b)));
  message(stuck?'No moves left. Undo or restart.':locked(rows[j])?'Row '+(j+1)+' complete!':promptMove());
}
function tap(j){
  if(busy||won(rows))return;
  if(chosen<0){
    if(!rows[j]||locked(rows[j])){message(rows[j]?'That row is complete.':'Select a car first.');return}
    chosen=j;
    if(hint&&hint[0]!==j)hint=null;
    message(hint?'Now tap row '+(hint[1]+1)+'.':'Choose an empty row or one starting with '+colors[rows[j][0]][0].toLowerCase()+'.');
  }else if(chosen===j){chosen=-1;hint=null;message(promptMove())}
  else if(valid(rows,chosen,j)){drive(chosen,j);return}
  else{
    shaking=chosen;chosen=-1;hint=null;
    message(rows[j].length===capacity?'That row is full. Try another move.':'The front colors must match.');
    if(!$('quick').checked){
      const end=performance.now()+225;
      requestAnimationFrame(function frame(now){
        if(busy||shaking<0)return;
        if(now>=end)shaking=-1;else requestAnimationFrame(frame);
        draw();
      });
    }else shaking=-1;
  }
  render();
}
$('undo').onclick=()=>{const [i,j]=historyStack.at(-1);drive(j,i,true)};
$('hint').onclick=()=>{
  chosen=-1;hint=solve(rows);
  message(hint?'Move row '+(hint[0]+1)+' → row '+(hint[1]+1)+'.':'No solution from here. Undo or restart.');
  render();
};
$('settings').onclick=()=>$('options').showModal();
$('letters').onchange=()=>draw();
$('restart').onclick=$('retry').onclick=()=>start(level);
$('next').onclick=()=>start((level+1)%levels.length);
$('finish').oncancel=e=>e.preventDefault();
picker.onchange=()=>start(Number(picker.value));
art.onload=()=>draw();
start(Math.min(scores.length,levels.length-1));
