// ===== DESCARGAR MI HORARIO COMO IMAGEN =====
// Pegar dentro del <script> de tu página (después de definir SCHEDULE, DAYS, mine, selected, over, hora y toast).
(function(){
var FN={"Lun":"LUNES","Mar":"MARTES","Mié":"MIÉRCOLES","Jue":"JUEVES","Vie":"VIERNES"};
async function build(){
  var sel=selected();
  try{await Promise.all([document.fonts.load('700 40px "Playfair Display"'),document.fonts.load('700 30px Inter'),document.fonts.load('500 26px Inter')])}catch(e){}
  var W=1080,H=1920,SY=1730,c=document.createElement("canvas");c.width=W;c.height=H;var x=c.getContext("2d");
  var N="#0B1F44",G="#C9A24B",T="#00B5B8",I="#F5F2E9",SERIF='"Playfair Display",Georgia,serif',SANS='Inter,system-ui,sans-serif';
  function rr(a,b,w,h,r){x.beginPath();if(x.roundRect)x.roundRect(a,b,w,h,r);else x.rect(a,b,w,h)}
  function ls(v){if("letterSpacing" in x)x.letterSpacing=v+"px"}
  function tx(t,a,b,f,col,al,sp){x.font=f;x.fillStyle=col;x.textAlign=al||"left";x.textBaseline="alphabetic";ls(sp||0);x.fillText(t,a,b);ls(0)}
  function fit(t,f,mw){x.font=f;if(x.measureText(t).width<=mw)return t;while(t.length>1&&x.measureText(t+"…").width>mw)t=t.slice(0,-1);return t+"…"}
  x.fillStyle=I;x.fillRect(0,0,W,H);
  var g0=x.createLinearGradient(0,0,0,420);g0.addColorStop(0,"#0E2650");g0.addColorStop(1,"#0A1C3D");x.fillStyle=g0;x.fillRect(0,0,W,420);
  x.save();x.beginPath();x.rect(0,0,W,420);x.clip();
  var rg=x.createRadialGradient(780,420,10,780,420,420);rg.addColorStop(0,"rgba(0,181,184,.30)");rg.addColorStop(1,"rgba(0,181,184,0)");x.fillStyle=rg;x.fillRect(0,0,W,420);
  x.fillStyle=G;x.globalAlpha=.25;[70,120,170,130,90,60].forEach(function(h,i){x.fillRect(600+i*70,420-h,50,h)});x.globalAlpha=1;
  x.strokeStyle=T;x.lineWidth=6;x.lineCap="round";x.shadowColor=T;x.shadowBlur=18;
  x.beginPath();x.moveTo(590,420);x.bezierCurveTo(660,414,690,230,780,230);x.bezierCurveTo(870,230,900,414,1030,420);x.stroke();x.shadowBlur=0;
  x.restore();
  x.fillStyle=G;x.fillRect(0,420,W,8);
  tx("CONGRESO DE ACTUARÍA",90,150,"700 30px "+SANS,"#fff","left",5);
  tx("Mi horario",90,290,"700 120px "+SERIF,"#fff");
  tx("80 AÑOS · 8–12 FEB 2027",90,350,"600 24px "+SANS,G,"left",4);
  var TC={"Conferencia":N,"Taller":T,"Feria":G,"Ceremonia":"#475569"};
  var groups=[],last=null;
  sel.forEach(function(s){if(!last||last.day!==s.day){last={day:s.day,items:[]};groups.push(last)}last.items.push(s)});
  var dayH=78,rowH=108,top=480,bot=1690,need=groups.length*dayH+sel.length*rowH;
  var k=Math.max(.6,Math.min(1,(bot-top)/need)),y=top,drawn=0,stop=false;
  groups.forEach(function(gr){
    if(stop)return;if(y+(dayH+rowH)*k>bot){stop=true;return}
    var d=DAYS.filter(function(e){return e[0]===gr.day})[0];
    tx(d?FN[d[1]]+" "+d[2]+" DE FEBRERO":"FECHA POR CONFIRMAR",90,y+40*k,"700 "+(28*k)+"px "+SANS,N,"left",5);
    x.fillStyle=G;x.fillRect(90,y+56*k,W-180,3);y+=dayH*k;
    gr.items.forEach(function(s){
      if(stop)return;if(y+rowH*k>bot){stop=true;return}
      tx(hora(s),90,y+34*k,"700 "+(27*k)+"px "+SANS,N);
      x.fillStyle=TC[s.type]||G;rr(318,y+6*k,8,(rowH-36)*k,4);x.fill();
      var tf="700 "+(36*k)+"px "+SERIF;tx(fit(s.title,tf,640),346,y+34*k,tf,N);
      var p=[s.type];if(s.speaker)p.push(s.speaker);if(s.place)p.push(s.place);
      var mf="500 "+(25*k)+"px "+SANS,meta=fit(p.join(" · "),mf,640);
      tx(meta,346,y+68*k,mf,"#475569");
      if(sel.some(function(o){return over(s,o)})){x.font=mf;tx(" · SE EMPALMA",346+x.measureText(meta).width,y+68*k,"700 "+(22*k)+"px "+SANS,"#C2410C")}
      y+=rowH*k;drawn++;
    });
  });
  if(drawn<sel.length)tx("+ "+(sel.length-drawn)+" sesiones más",90,y+30,"600 26px "+SANS,"#475569");
  var FT=1745;
  x.fillStyle=N;x.fillRect(0,FT,W,H-FT);x.fillStyle=G;x.fillRect(0,FT,W,5);
  tx(sel.length+(sel.length===1?" sesión":" sesiones")+" en mi horario",90,FT+80,"700 40px "+SANS,"#fff");
  tx("FACULTAD DE CIENCIAS · UNAM",90,FT+128,"600 24px "+SANS,G,"left",3);
  x.save();x.translate(930,FT+90);x.lineWidth=14;x.lineCap="butt";
  ["#8FA3C7",T,G,"#B8C2D3"].forEach(function(cl,i){x.strokeStyle=cl;x.beginPath();x.arc(0,0,48,i*Math.PI/2+.08,(i+1)*Math.PI/2-.08);x.stroke()});
  x.restore();tx("80",930,FT+104,"700 42px "+SERIF,G,"center");
  return c;
}
function show(c){
  var url=c.toDataURL("image/png"),o=document.createElement("div");
  o.style.cssText="position:fixed;inset:0;z-index:99;background:rgba(7,21,48,.95);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px";
  var bs="font:700 15px Inter,sans-serif;border:0;border-radius:999px;padding:12px 20px;cursor:pointer;text-decoration:none;";
  o.innerHTML='<img src="'+url+'" alt="Mi horario" style="max-width:100%;max-height:68vh;border-radius:12px"><p style="color:#cfd6e4;font:14px Inter,sans-serif;margin:0;text-align:center">Mantén presionada la imagen para guardarla.</p><div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button type="button" id="hz-s" style="'+bs+'background:#C9A24B;color:#0B1F44">Compartir</button><a id="hz-d" download="mi-horario-congreso-actuaria.png" href="'+url+'" style="'+bs+'background:#fff;color:#0B1F44">Descargar</a><button type="button" id="hz-x" style="'+bs+'background:transparent;color:#fff;border:1.5px solid #fff">Cerrar</button></div>';
  document.body.appendChild(o);
  o.querySelector("#hz-x").onclick=function(){o.remove()};
  o.querySelector("#hz-s").onclick=async function(){
    try{var b=await new Promise(function(r){c.toBlob(r,"image/png")}),f=new File([b],"mi-horario-congreso-actuaria.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],title:"Mi horario"});else o.querySelector("#hz-d").click()}catch(e){}
  };
}
async function go(){
  if(!selected().length){toast("Agrega al menos una sesión");return}
  show(await build());
}
var btn=document.getElementById("imgsch");if(btn)btn.addEventListener("click",go);
})();
