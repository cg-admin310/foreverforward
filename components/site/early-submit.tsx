/**
 * Looks after forms on a slow phone, before the page is ready.
 *
 * Until React wakes a page up, two things go wrong. Pressing the button makes
 * the browser send the form itself, which loses the answers (and a plain form
 * puts them in the web address). And anything typed early is wiped once React
 * takes over, because React never heard about it.
 *
 * So this runs before anything else. It remembers what's typed early and hands
 * it to React when the field wakes up, and it holds an early press, then sends
 * the form once. Forms with their own `action` are left alone, and a form that
 * is already awake is never touched.
 *
 * React marks an element it has taken over with a `__reactProps…` key. If that
 * name ever changes, early typing isn't handed over, and a held form is tried
 * every few seconds until the page takes it.
 *
 * Every form that isn't a search or a filter should still say method="post",
 * so its answers can't reach the address even if this never runs.
 */
const GUARD = `(function(){
var typed=new Map(),held=new Map(),timer,note,mine=false;
function props(el){for(var k in el)if(k.indexOf("__reactProps")===0)return el[k]}
function box(el){return el.type==="checkbox"||el.type==="radio"}
function keep(el){
  if(!el||!el.matches||!el.matches("input,textarea,select")||el.type==="file"||props(el))return;
  typed.set(el,{v:box(el)?el.checked:el.value,at:0,n:0,t0:Date.now()});run();
}
function hand(el,t,p){
  if(box(el)){
    if(!("checked" in p)||!!p.checked===t.v)return true;
    el.checked=!t.v;el.click();
  }else{
    if(!("value" in p))return true;
    var now=p.value==null?"":String(p.value);
    if(now===t.v||(t.n&&now!==t.was))return true;
    t.was=now;
    var proto=el.tagName==="SELECT"?HTMLSelectElement:el.tagName==="TEXTAREA"?HTMLTextAreaElement:HTMLInputElement;
    el.value="";
    Object.getOwnPropertyDescriptor(proto.prototype,"value").set.call(el,t.v);
    el.dispatchEvent(new Event(el.tagName==="SELECT"?"change":"input",{bubbles:true}));
  }
  return ++t.n>10;
}
function say(text){
  if(!text){if(note)note.remove();note=null;return}
  if(!note){
    note=document.createElement("p");note.setAttribute("role","status");
    note.style.cssText="position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;margin:0 auto;max-width:420px;padding:14px 18px;border-radius:14px;background:#0F1E45;color:#fff;font-weight:600;text-align:center";
    document.body.appendChild(note);
  }
  note.textContent=text;
}
function run(ms){if(!timer)timer=setTimeout(tick,ms||200)}
function tick(){
  timer=0;
  var now=Date.now(),busy=false;
  // One field at a time: forms that keep their answers in one object would
  // otherwise overwrite each one with the next.
  typed.forEach(function(t,el){
    if(busy)return;
    var p=props(el);
    if(!el.isConnected||now-t.t0>60000)typed.delete(el);
    else if(p){
      if(!t.at)t.at=now;
      else if(now-t.at>300){mine=true;if(hand(el,t,p))typed.delete(el);else busy=true;mine=false}
    }
  });
  held.forEach(function(h,f){
    if(!f.isConnected){held.delete(f);if(!held.size)say();return}
    if(now-h.t0>1000)say("Still loading. Your answers are safe on this page.");
    var waiting=false;
    typed.forEach(function(t,el){if(el.form===f)waiting=true});
    var up=!!props(f);
    if(up&&waiting)h.at=0;
    else if(!h.at||up!==h.up){h.at=now;h.up=up}
    else if(now-h.at>(up?300:5000)){
      h.at=now;
      f.requestSubmit(h.by&&h.by.isConnected&&!h.by.disabled?h.by:undefined);
    }
    if(held.has(f)&&now-h.t0>45000){held.delete(f);say("This page didn't finish loading. Check your connection and try again, or call (323) 970-7083.")}
  });
  if(typed.size||held.size)run(busy?20:200);
}
function onType(e){
  if(mine)return;
  // Changed again once awake: React heard that one, so the early answer is old.
  if(props(e.target))typed.delete(e.target);
  else keep(e.target);
}
addEventListener("input",onType,true);
addEventListener("change",onType,true);
addEventListener("submit",function(e){
  var f=e.target;
  if(!(f instanceof HTMLFormElement)||f.hasAttribute("action"))return;
  if(props(f)&&!held.has(f)){if(!held.size)say();return}
  var taken=false,stop=e.preventDefault.bind(e),by=e.submitter;
  stop();
  e.preventDefault=function(){taken=true;stop()};
  if(!held.has(f)){
    held.set(f,{t0:Date.now(),at:0,by:by});
    [].forEach.call(f.elements,function(el){if(box(el)?el.checked!==el.defaultChecked:el.value!==el.defaultValue)keep(el)});
  }
  setTimeout(function(){
    if(taken){held.delete(f);if(!held.size)say()}else run();
  },0);
},true);
})()`;

export function EarlySubmit() {
  return <script dangerouslySetInnerHTML={{ __html: GUARD }} />;
}
