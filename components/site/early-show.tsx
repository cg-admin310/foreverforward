/**
 * Shows the words on a page that's slow to wake up.
 *
 * Our fade-ins are sent hidden and wait for framer-motion to reveal them, so on
 * a slow phone the menu and most of the text used to be missing until every
 * script arrived. Anything still hidden and asleep after half a second is faded
 * in here instead. A page that wakes up in time keeps its own fade-ins.
 *
 * Decorations with nothing to read stay hidden, and so does LULA's scroll story
 * (.flight-beat), which shows one part at a time. Once framer-motion has done
 * its own reveal, the mark comes off and the element is all its own again.
 * The matching style is [data-early-show] in globals.css.
 */
const SHOW = `(function(){
var HIDDEN='[style*="opacity:0"],[style*="translateY(105%)"],[style*="translateY(-100px)"],[style*="transform:scale(0)"]',began=Date.now();
function awake(el){for(var k in el)if(k.indexOf("__reactProps")===0)return true}
function worth(el){
  if(el.closest(".flight-beat"))return false;
  var s=el.style;
  if(s.opacity!=="0"&&s.transform.indexOf("105%")<0&&s.transform!=="translateY(-100px)"&&s.transform!=="scale(0)")return false;
  return !!el.textContent.trim()||el.matches("img,svg,video,a,button")||!!el.querySelector("img,svg,video,input");
}
var watch=new MutationObserver(function(list){
  list.forEach(function(m){
    var el=m.target;
    clearTimeout(el._early);
    el._early=setTimeout(function(){if(el.style.opacity!=="0")el.removeAttribute("data-early-show")},1200);
  });
});
function look(){
  var asleep=document.readyState!=="complete"||!awake(document.body);
  document.querySelectorAll(HIDDEN).forEach(function(el){
    if(awake(el)||!worth(el))return;
    asleep=true;
    if(el.hasAttribute("data-early-show"))return;
    el.setAttribute("data-early-show","");
    watch.observe(el,{attributes:true,attributeFilter:["style"]});
  });
  if(asleep&&Date.now()-began<60000)setTimeout(look,250);
}
setTimeout(look,500);
})()`;

export function EarlyShow() {
  // React's development build warns about the mark, so it only runs on the real site.
  if (process.env.NODE_ENV !== "production") return null;
  return <script dangerouslySetInnerHTML={{ __html: SHOW }} />;
}
