if(/[?&]embed=1/.test(location.search))document.documentElement.classList.add("atp-embed");
(function(){
  var $=function(i){return document.getElementById(i)},root=$("trailer"),v=$("atpVid"),snd=$("atpSnd"),line=$("atpLine"),fr=$("atpFrame"),menu=$("atpMenu"),sh=$("atpShare");
  var URL_="https://threadiaaistudios.com/trailer/",TXT="Agent Threads. Who are you? Season One, coming 2027.";
  // always playing, always looping: if anything else pauses it, it goes back to silent and carries on
  v.muted=true; function go(){var p=v.play(); if(p&&p.catch)p.catch(function(){if(!v.muted){v.muted=true;paint();v.play().catch(function(){})}})}
  v.addEventListener("pause",function(){if(!document.hidden&&!v.ended){v.muted=true;paint();go()}});
  document.addEventListener("visibilitychange",function(){if(!document.hidden)go()});
  ["pointerdown","touchend","scroll"].forEach(function(e){addEventListener(e,function(){if(v.paused)go()},{passive:true})}); go();
  function paint(){var on=!v.muted;snd.setAttribute("aria-pressed",on);snd.querySelector("span").textContent=on?"Sound is on":"Turn on sound";snd.querySelector(".x").setAttribute("d",on?"M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12":"M17 9l5 6M22 9l-5 6")}
  // play() after unmuting is what tells the site's background music to step aside
  snd.onclick=function(){v.muted=!v.muted;v.volume=1;paint();if(!v.muted)go();else dispatchEvent(new CustomEvent("tas:media",{detail:"video-idle"}))};
  function pos(){if(v.duration){var p=v.currentTime/v.duration*100;line.querySelector("i").style.width=p+"%";line.querySelector("svg").style.left="calc("+p+"% - "+(p*.26)+"px)";line.setAttribute("aria-valuenow",Math.round(p))}requestAnimationFrame(pos)} pos();
  function seek(e){var r=line.getBoundingClientRect();if(v.duration)v.currentTime=Math.max(0,Math.min(.999,(e.clientX-r.left)/r.width))*v.duration}
  line.addEventListener("pointerdown",function(e){line.setPointerCapture(e.pointerId);seek(e)});line.addEventListener("pointermove",function(e){if(e.buttons)seek(e)});
  line.addEventListener("keydown",function(e){var d=e.key==="ArrowRight"?5:e.key==="ArrowLeft"?-5:0;if(d){e.preventDefault();v.currentTime=Math.max(0,Math.min(v.duration-.1,v.currentTime+d))}});
  $("atpFull").onclick=function(){if(document.fullscreenElement)document.exitFullscreen();else if(fr.requestFullscreen)fr.requestFullscreen();else if(v.webkitEnterFullscreen)v.webkitEnterFullscreen()};
  var u=encodeURIComponent(URL_),t=encodeURIComponent(TXT),q=function(s){return menu.querySelector('[data-s="'+s+'"]')};
  q("x").href="https://twitter.com/intent/tweet?text="+t+"&url="+u;q("fb").href="https://www.facebook.com/sharer/sharer.php?u="+u;q("wa").href="https://wa.me/?text="+t+"%20"+u;
  function open(o){menu.hidden=!o;sh.setAttribute("aria-expanded",o)}
  sh.onclick=function(e){e.stopPropagation();if(navigator.share&&matchMedia("(hover:none)").matches){navigator.share({title:"Agent Threads trailer",text:TXT,url:URL_}).catch(function(){});return}open(menu.hidden)};
  document.addEventListener("click",function(e){if(!menu.contains(e.target))open(false)});document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!menu.hidden){open(false);sh.focus()}});
  function copy(b,s){var o=b.textContent,done=function(m){b.textContent=m;setTimeout(function(){b.textContent=o},1800)};if(navigator.clipboard)navigator.clipboard.writeText(s).then(function(){done("Copied")},function(){done("Copy was blocked")});else done("Copy was blocked")}
  q("copy").onclick=function(){copy(this,URL_)};q("embed").onclick=function(){copy(this,'<iframe src="'+URL_+'?embed=1" width="960" height="600" style="border:0;max-width:100%" allow="autoplay; fullscreen; clipboard-write; web-share" allowfullscreen title="Agent Threads trailer"></iframe>')};
  function draw(){
    var w=fr.clientWidth,h=fr.clientHeight,c=innerWidth<=820?innerWidth*.045:innerWidth*.021,i=innerWidth*(innerWidth<=820?.011:.005);
    $("atpStitch").setAttribute("d","M"+(c+i*.4)+" "+i+"H"+(w-i)+"V"+(h-c-i*.4)+"L"+(w-c-i*.4)+" "+(h-i)+"H"+i+"V"+(c+i*.4)+"Z");
    var R=root.getBoundingClientRect(),f=fr.getBoundingClientRect(),a=root.querySelector(".atp-art").getBoundingClientRect(),X=function(x){return x-R.left},Y=function(y){return y-R.top};
    var B=[X(a.left+a.width*.745),Y(a.top+a.height*.17)],S=[X(a.left+a.width*.405),Y(a.top+a.height*.53)],r=X(f.right),l=X(f.left),T=Y(f.top),b=Y(f.bottom),k=innerWidth*.02;
    var P=innerWidth<=820?[[B,[r-4,b-c*2],k],[B,[r-c*2,b-3],k*2],[S,[l+4,b-6],k],[S,[l+w*.3,b-3],k]]:[[B,[r-3,T+4],-k],[B,[r-w*.12,T+2],-k*2],[B,[r-3,T+h*.24],k],[S,[r-3,T+h*.4],-k*.3],[S,[r-3,b-c-6],k*.6],[S,[r-c-4,b-3],k]];
    $("atpThreads").querySelectorAll("path").forEach(function(p){p.remove()});
    P.forEach(function(p,n){var d="M"+p[0]+"Q"+[(p[0][0]+p[1][0])/2,(p[0][1]+p[1][1])/2+p[2]]+" "+p[1];["","spark"].forEach(function(k){var e=document.createElementNS("http://www.w3.org/2000/svg","path");e.setAttribute("d",d);if(k){e.setAttribute("class",k);e.style.animationDelay=(-n*.7)+"s"}$("atpThreads").appendChild(e)})});
  }
  draw();addEventListener("resize",draw);addEventListener("load",draw);
})();
