"use strict";
(() => {
const M = window.NIGHT_SHIFT;
const KEY = "fgsm2-night-shift-v1";
const TASKS = 3, TOTAL = M.length * TASKS;
const app = document.getElementById("app");
const blank = () => ({v:1, started:false, stage:0, step:0, answers:[], revealed:false});
const eq = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const esc = s => String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let saveOK=true, state=blank(), draft=null;
function validValue(t,v){
 if(t.type==="single")return Number.isInteger(v)&&v>=0&&v<t.options.length;
 if(!Array.isArray(v)||v.length!==t.answer.length)return false;
 return v.every((x,i)=>Number.isInteger(x)&&x>=0&&x<(t.type==="match"?t.options[i].length:t.options.length))
  &&(t.type==="match"||new Set(v).size===v.length);
}
function getTask(i){return M[Math.floor(i/TASKS)].tasks[i%TASKS]}
function valid(s){
 if(!s||s.v!==1||typeof s.started!=="boolean"||!Number.isInteger(s.stage)||s.stage<0||s.stage>M.length||!Number.isInteger(s.step)||s.step<0||s.step>TASKS||!Array.isArray(s.answers)||typeof s.revealed!=="boolean")return false;
 if(!s.started)return s.stage===0&&s.step===0&&s.answers.length===0;
 if(s.stage===M.length)return s.step===0&&s.answers.length===TOTAL;
 const min=s.stage*TASKS+s.step, max=min+(s.step<TASKS?1:0);
 if(s.answers.length<min||s.answers.length>max)return false;
 return s.answers.every((v,i)=>validValue(getTask(i),v))&&(!s.revealed||s.step===TASKS);
}
try{const old=JSON.parse(localStorage.getItem(KEY)||"null");if(valid(old))state=old;else if(old)localStorage.removeItem(KEY)}catch{saveOK=false}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));saveOK=true}catch{saveOK=false} const n=document.querySelector(".storage-note");if(n)n.hidden=saveOK}
function score(){return state.answers.reduce((n,v,i)=>n+(eq(v,getTask(i).answer)?1:0),0)}
function current(){return state.stage*TASKS+state.step}
function done(){return state.stage===M.length}
function storageNote(){return '<p class="storage-note" '+(saveOK?'hidden':'')+'>This browser cannot save your progress. Keep the activity open until you finish.</p>'}
function dashboard(){return '<div class="dashboard panel"><div class="progress-wrap"><div class="progress-label"><span>Shift progress</span><span id="progress-text">'+state.answers.length+' / '+TOTAL+' tasks completed</span></div><progress id="progress" max="'+TOTAL+'" value="'+state.answers.length+'">'+state.answers.length+'/'+TOTAL+'</progress></div><div class="stats"><div class="stat">First-attempt score<b id="score">'+score()+' / '+state.answers.length+'</b></div><div class="stat">Missions completed<b id="completed">'+Math.min(state.stage,M.length)+' / '+M.length+'</b></div></div></div>'}
function timeline(){return '<ol class="timeline" aria-label="Shift missions">'+M.map((m,i)=>'<li class="'+(i<state.stage?'done':i===state.stage?'active':'')+'" '+(i===state.stage?'aria-current="step"':'')+'><b>'+(i<state.stage?'✓ ':String(i+1)+'. ')+esc(m.time)+'</b>'+esc(m.title)+'</li>').join("")+'</ol>'}
function updateDashboard(){document.getElementById('progress-text').textContent=state.answers.length+' / '+TOTAL+' tasks completed';document.getElementById('progress').value=state.answers.length;document.getElementById('score').textContent=score()+' / '+state.answers.length}
function start(){state.started=true;save();render(true)}
function reset(){if(!window.confirm("Start a new shift? Your saved progress on this device will be cleared."))return;state=blank();draft=null;save();render(true)}
function intro(){app.innerHTML='<section class="panel"><div class="scene-head"><div><p class="location">Your assignment · Emergency Department</p><h2 tabindex="-1" id="screen-heading">Ready for your night shift?</h2></div></div><p>You will meet five people, complete six connected missions and practise speaking to patients, relatives and colleagues.</p><div class="intro-grid"><div><strong>6 video encounters</strong>Listen, replay and respond aloud.</div><div><strong>18 interactive tasks</strong>Complete records, build sentences and choose professional responses.</div><div><strong>Personal feedback</strong>Review your first-attempt score and model responses.</div></div><button class="primary" id="start">Begin your shift →</button>'+storageNote()+'</section>';document.getElementById("start").onclick=start}
function shiftRecord(){
 const m=M[state.stage],n=state.answers.length-state.stage*TASKS;
 const initial=[
  [["Assigned patient","Awaiting your handover notes"],["Status","Not yet recorded"]],
  [["Patient","Nadia Ahmed, 55"],["Presenting concern","Complete the patient record"]],
  [["Patient","David Collins, 68"],["Regular medication","Awaiting your notes"]],
  [["Relative","Adam Ahmed"],["Concern","Awaiting your notes"]],
  [["Team concern","Awaiting your notes"],["Communication goal","Not yet recorded"]]
 ];
 let rows=state.stage===M.length-1||n>=1?m.record:initial[state.stage];
 if(state.stage===1&&n>=1)rows=[["Patient","Nadia Ahmed, 55"],["Presenting concern","Fall this afternoon; wrist pain getting worse"],["Patient worry",n>=3?"Worried something might be broken":"To be clarified"]];
 return '<h3>Shift record</h3><dl>'+rows.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join("")+'</dl>'+(state.stage<M.length-1&&n>=1?'<p class="muted" style="margin:9px 0 0">Record updated from the corrected response.</p>':'');
}
function renderScene(){
 const m=M[state.stage];app.innerHTML=dashboard()+timeline()+'<section class="panel"><div class="scene-head"><div><span class="location">'+esc(m.location)+'</span><h2 id="screen-heading" tabindex="-1">'+(state.stage+1)+'. '+esc(m.title)+'</h2></div><span class="clock" aria-label="Fictional shift time">'+esc(m.time)+'</span></div><div class="scene-grid"><div><div class="media"><video id="clip" src="videos/'+esc(m.video)+'.mp4" controls playsinline preload="metadata" aria-label="'+esc(m.name)+' video"></video><p class="video-error" id="video-error" hidden>Video unavailable. Use the script below and continue.</p><div class="media-meta"><strong>'+esc(m.name)+'</strong><span>'+esc(m.role)+'</span></div><details class="transcript" id="script"><summary>Show dialogue script</summary><p>'+esc(m.script)+'</p><p class="muted">Script used for the video; use as a listening aid.</p></details></div><section class="record" id="shift-record" aria-live="polite">'+shiftRecord()+'</section></div><div><p class="brief">'+esc(m.brief)+'</p><section class="challenge" id="challenge" aria-labelledby="task-heading"></section></div></div><div class="actions"><button id="restart" class="secondary">Restart shift</button></div>'+storageNote()+'</section>';
 const clip=document.getElementById("clip");const error=()=>{document.getElementById("video-error").hidden=false;document.getElementById("script").open=true};clip.addEventListener("error",error);if(clip.error)error();
 document.getElementById("restart").onclick=reset;
 newDraft();renderChallenge();
}
function newDraft(){if(state.step>=TASKS){draft=null;return}const t=getTask(current());draft=t.type==="single"?null:t.type==="match"?t.fields.map(()=>null):[]}
function formatAnswer(t,v){
 if(t.type==="single")return t.options[v];
 if(t.type==="multi")return v.map(i=>t.options[i]).join(" • ");
 if(t.type==="order")return v.map(i=>t.options[i]).join(" ");
 return v.map((x,i)=>t.fields[i]+": "+t.options[i][x]).join(" | ");
}
function choiceInputs(t,submitted){
 const value=submitted?state.answers[current()]:draft;
 if(t.type==="single"||t.type==="multi"){
  const multi=t.type==="multi";
  return '<div class="answer-list" role="group" aria-labelledby="task-heading">'+t.options.map((o,i)=>'<label class="choice"><input type="'+(multi?'checkbox':'radio')+'" name="answer" value="'+i+'" '+((multi?value.includes(i):value===i)?'checked':'')+' '+(submitted?'disabled':'')+'><span>'+esc(o)+'</span></label>').join("")+'</div>';
 }
 if(t.type==="match")return '<div class="match">'+t.fields.map((f,i)=>'<div><label for="field-'+i+'">'+esc(f)+'</label><select id="field-'+i+'" data-field="'+i+'" '+(submitted?'disabled':'')+'><option value="" '+(value[i]===null?'selected':'')+'>Choose an answer</option>'+t.options[i].map((o,j)=>'<option value="'+j+'" '+(value[i]===j?'selected':'')+'>'+esc(o)+'</option>').join("")+'</select></div>').join("")+'</div>';
 if(submitted)return '<div class="order-zone">'+value.map(i=>'<span class="token">'+esc(t.options[i])+'</span>').join("")+'</div>';
 return '<p class="prompt-note">Tap each fragment in order. Tap a selected fragment to remove it.</p><div class="order-zone" id="order-zone" aria-label="Your sentence">'+(value.length?value.map(i=>'<button class="token" type="button" data-remove="'+i+'">'+esc(t.options[i])+'</button>').join(""):'<span class="muted">Your sentence will appear here.</span>')+'</div><div class="order-bank" aria-label="Available sentence fragments">'+t.options.map((o,i)=>'<button class="token" type="button" data-add="'+i+'" '+(value.includes(i)?'disabled':'')+'>'+esc(o)+'</button>').join("")+'</div><button class="secondary" id="clear-order" type="button">Clear sentence</button>';
}
function canSubmit(t){if(!validValue(t,draft))return false;return true}
function feedback(t,v){
 const good=eq(v,t.answer);
 return '<div class="feedback '+(good?'good':'retry')+'" role="status"><h4>'+(good?'✓ Correct':'Review your answer')+'</h4><p class="correct-answer">'+esc(formatAnswer(t,t.answer))+'</p><p>'+esc(t.feedback)+'</p></div>'
}
function renderChallenge(focus=false){
 const el=document.getElementById("challenge");
 if(state.step===TASKS){
  const m=M[state.stage];
  el.innerHTML='<span class="kicker">Speaking practice · Not scored automatically</span><h3 id="task-heading" tabindex="-1">Your turn to speak</h3><div class="oral-box"><p>'+esc(m.oral)+'</p><p class="muted">Say your response aloud before checking the example. There is no recording or time limit.</p></div>'+(state.revealed?'<div class="model"><strong>Suggested response</strong><p>'+esc(m.model)+'</p><p><strong>Mission outcome:</strong> '+esc(m.learned)+'</p></div><div class="actions"><button class="primary" id="next-mission">'+(state.stage===M.length-1?'View your shift report':'Continue to next mission')+' →</button></div>':'<div class="actions"><button class="primary" id="reveal">I have spoken — show model response</button></div>');
  if(state.revealed)document.getElementById("next-mission").onclick=()=>{state.stage++;state.step=0;state.revealed=false;save();render(true)};
  else document.getElementById("reveal").onclick=()=>{state.revealed=true;save();renderChallenge(true)};
 }else{
  const t=getTask(current()),submitted=state.answers.length>current();
  el.innerHTML='<span class="kicker">Task '+(state.step+1)+' of '+TASKS+' · '+esc(t.skill)+'</span><h3 id="task-heading" tabindex="-1">'+esc(t.question)+'</h3>'+choiceInputs(t,submitted)+(submitted?feedback(t,state.answers[current()])+'<div class="actions"><button class="primary" id="next-task">'+(state.step===TASKS-1?'Practise speaking':'Next task')+' →</button></div>':'<div class="actions"><button class="primary" id="check" '+(canSubmit(t)?'':'disabled')+'>Check answer</button></div>');
  if(submitted){document.getElementById("next-task").onclick=()=>{state.step++;save();newDraft();renderChallenge(true)}}
  else{
   const check=document.getElementById("check");const update=()=>{check.disabled=!canSubmit(t)};
   el.querySelectorAll("input[name=answer]").forEach(input=>input.onchange=()=>{const v=Number(input.value);if(t.type==="single")draft=v;else{draft=[...el.querySelectorAll("input[name=answer]:checked")].map(x=>Number(x.value)).sort((a,b)=>a-b)}update()});
   el.querySelectorAll("select[data-field]").forEach(sel=>sel.onchange=()=>{draft[Number(sel.dataset.field)]=sel.value===""?null:Number(sel.value);update()});
   el.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>{draft.push(Number(b.dataset.add));renderChallenge()});
   el.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{draft=draft.filter(x=>x!==Number(b.dataset.remove));renderChallenge()});
   const clear=document.getElementById("clear-order");if(clear)clear.onclick=()=>{draft=[];renderChallenge()};
   check.onclick=()=>{if(!canSubmit(t)||state.answers.length!==current())return;state.answers.push(Array.isArray(draft)?draft.slice():draft);save();updateDashboard();document.getElementById("shift-record").innerHTML=shiftRecord();renderChallenge(true)};
  }
 }
 if(focus)document.getElementById("task-heading").focus({preventScroll:true});
}
function report(){
 const skills=["Listening","Documentation","Language","Communication"];
 const totals=skills.map(skill=>{let n=0,c=0;state.answers.forEach((v,i)=>{const t=getTask(i);if(t.skill===skill){n++;if(eq(v,t.answer))c++}});return [skill,c,n]});
 app.innerHTML=dashboard()+timeline()+'<section class="panel"><div class="report-head"><p class="location">07:00 · Handover complete</p><h2 tabindex="-1" id="screen-heading">Your shift report</h2><p class="big-score">'+score()+' / '+TOTAL+'</p><p>First-attempt score · Six missions completed</p><p class="muted">Your score reflects the interactive language tasks only. Oral practice is self-assessed using the model responses.</p></div><div class="report-grid">'+totals.map(([skill,c,n])=>'<div class="result-card"><h3>'+skill+'</h3><strong>'+c+' / '+n+'</strong><progress max="'+n+'" value="'+c+'"></progress></div>').join("")+'</div><h3>Review your missions</h3><div class="review">'+M.map((m,i)=>'<details><summary>'+esc(m.title)+' — '+m.tasks.reduce((n,t,j)=>n+(eq(state.answers[i*TASKS+j],t.answer)?1:0),0)+' / '+TASKS+'</summary>'+m.tasks.map((t,j)=>'<p><strong>'+esc(t.question)+'</strong><br>Your answer: '+esc(formatAnswer(t,state.answers[i*TASKS+j]))+'<br>Suggested answer: '+esc(formatAnswer(t,t.answer))+'<br>'+esc(t.feedback)+'</p>').join("")+'<p><strong>Speaking model:</strong> '+esc(m.model)+'</p></details>').join("")+'</div><div class="actions"><a href="../../fgsm2-day5.html" class="primary">Back to Day 5</a><button class="secondary" id="restart">Start a new shift</button></div>'+storageNote()+'</section>';
 document.getElementById("restart").onclick=reset;
}
function render(focus=false){if(!state.started)intro();else if(done())report();else renderScene();if(focus){document.getElementById("screen-heading").focus({preventScroll:true});document.getElementById("app").scrollIntoView({block:"start",behavior:"auto"})}}
render();
})();
