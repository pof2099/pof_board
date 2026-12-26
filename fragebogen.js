/* pof Fragebogen – überall in der App gleich: eine Frage nach der anderen, Antwort antippen, fertig.
   pofFragebogen({titel, schritte:[…], start:{}, fertigText:'Fertig'}) → Promise mit den Antworten (oder null bei ×)
   Schritt: {k, t, hilfe, bild, o:[[wert,'Text','kleiner Text']], mehr:true (mehrere), inp:'Platzhalter', frei:true (eigene Antwort),
             links:[['Text','https://…']] (Knöpfe zum Öffnen), wenn:A=>bool} */
(function(){
  if(window.pofFragebogen)return;
  var css='.pfb{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:14px;font-family:inherit}'
   +'.pfb>div{background:var(--card,var(--bg,#141414));color:var(--ink,#eee);border-radius:var(--r-frame,3px);max-width:560px;width:100%;max-height:calc(88vh/var(--gz,1));overflow:auto;padding:18px 18px 16px;border:1px solid var(--line2,#333);box-shadow:0 20px 60px rgba(0,0,0,.35)}'
   +'.pfb .ph{display:flex;justify-content:space-between;align-items:center;gap:10px}.pfb .ph b{font-size:17px}.pfb .ph button{width:40px;height:40px;margin:-8px -8px -8px 0;border:0;background:none;color:var(--mute,#888);font-size:24px;cursor:pointer;line-height:1}'
   +'.pfb .pk{font-size:12.5px;color:var(--mute,#888);margin-top:2px}.pfb .pg{height:4px;border-radius:1px;background:var(--line,#2a2a2a);overflow:hidden;margin:10px 0 14px}.pfb .pg i{display:block;height:100%;background:var(--ink2,#ccc);transition:width .25s}'
   +'.pfb .pt{margin:0 0 6px;font-size:15.5px;font-weight:600;line-height:1.35}.pfb .phl{margin:0 0 12px;font-size:13.5px;color:var(--mute,#888);line-height:1.5;white-space:pre-line}.pfb .pb{display:block;max-width:100%;border-radius:var(--r-frame,3px);margin:0 0 12px;border:1px solid var(--line,#2a2a2a)}'
   +'.pfb .o{display:block;width:100%;text-align:left;border:1px solid var(--line2,#333);background:none;color:inherit;border-radius:var(--r-ctl,6px);padding:11px 13px;margin:0 0 7px;font:inherit;font-size:15px;cursor:pointer}@media(hover:hover) and (pointer:fine){.pfb .o:hover,.pfb .pl a:hover{border-color:var(--ink2,#ccc)}}'
   +'.pfb .o.on{border-color:var(--ink,#eee);background:var(--hover,rgba(255,255,255,.06))}.pfb .o small{display:block;color:var(--mute,#888);margin-top:2px;font-size:12.5px}'
   +'.pfb input,.pfb textarea{width:100%;box-sizing:border-box;border:1px solid var(--line2,#333);background:transparent;color:inherit;border-radius:var(--r-ctl,6px);padding:11px 13px;font:inherit;font-size:16px;margin:0 0 7px}'
   +'.pfb .pl{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.pfb .pl a{border:1px solid var(--line2,#333);border-radius:var(--r-pill,8px);padding:8px 14px;color:inherit;text-decoration:none;font-size:14px}'
   +'.pfb .pn{display:flex;gap:8px;margin-top:14px}.pfb .pn button{border:1px solid var(--line2,#333);background:none;color:inherit;border-radius:var(--r-pill,8px);padding:10px;font:inherit;cursor:pointer;flex:1}.pfb .pn .w{flex:2;border-color:var(--ink,#eee);background:var(--ink,#eee);color:var(--bg,#111);font-weight:600}'
   +'.pfb .pf{color:var(--red,#d2462f);font-size:13px;margin:4px 0 0;min-height:1em}';
  function addCss(){if(document.getElementById('pfbcss'))return;var s=document.createElement('style');s.id='pfbcss';s.textContent=css;document.head.appendChild(s)}
  var esc=function(t){return String(t==null?'':t).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  window.pofFragebogen=function(cfg){addCss();cfg=cfg||{};var A=Object.assign({},cfg.start||{}),i=0,el=document.createElement('div');el.className='pfb';el.id='pfb';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');
    el.innerHTML='<div><div class="ph"><b></b><button aria-label="Schließen">×</button></div><div class="pk"></div><div class="pg"><i></i></div><div class="pq"></div><div class="pf"></div><div class="pn"><button class="z">Zurück</button><button class="w">Weiter</button></div></div>';
    document.body.appendChild(el);var Q=el.querySelector('.pq'),W=el.querySelector('.w'),Z=el.querySelector('.z'),F=el.querySelector('.pf');el.querySelector('.ph b').textContent=cfg.titel||'Kurz durchklicken';
    function L(){return (cfg.schritte||[]).filter(function(s){return !s.wenn||s.wenn(A)})}
    return new Promise(function(fertig){
      function zu(r){el.remove();document.removeEventListener('keydown',tast);fertig(r)}
      function mal(){var S=L(),s=S[i];if(!s){zu(A);return}F.textContent='';
        el.querySelector('.pk').textContent='Schritt '+(i+1)+' von '+S.length+(s.gruppe?' · '+s.gruppe:'');el.querySelector('.pg i').style.width=Math.round(i/S.length*100)+'%';
        var v=A[s.k],h='<p class="pt">'+esc(s.t)+'</p>'+(s.hilfe?'<p class="phl">'+esc(s.hilfe)+'</p>':'')+(s.bild?'<img class="pb" src="'+esc(s.bild)+'" alt="">':'');
        if(s.links&&s.links.length)h+='<div class="pl">'+s.links.map(function(l){return '<a href="'+esc(l[1])+'" target="_blank" rel="noopener">'+esc(l[0])+' ↗</a>'}).join('')+'</div>';
        if(s.o)h+=s.o.map(function(o){var on=s.mehr?[].concat(v||[]).indexOf(o[0])>=0:v===o[0];return '<button class="o'+(on?' on':'')+'" data-o="'+esc(o[0])+'">'+esc(o[1])+(o[2]?'<small>'+esc(o[2])+'</small>':'')+'</button>'}).join('');
        var eigen=s.frei&&v&&s.o&&!s.o.some(function(o){return o[0]===v});
        if(s.frei&&s.o)h+='<button class="o'+(eigen?' on':'')+'" data-eigen="1">Eigene Antwort …</button>';
        if(s.inp||eigen)h+='<'+(s.lang?'textarea rows="3"':'input')+' class="pi" placeholder="'+esc(s.inp||'Deine Antwort')+'" value="'+esc(eigen||!s.o?(v||''):'')+'">'+(s.lang?esc(v||'')+'</textarea>':'');
        Q.innerHTML=h;Z.style.visibility=i?'visible':'hidden';W.textContent=i===S.length-1?(cfg.fertigText||'Fertig'):'Weiter';
        var pi=Q.querySelector('.pi');if(pi)setTimeout(function(){pi.focus()},30)}
      Q.onclick=function(e){var S=L(),s=S[i],b=e.target.closest('[data-o],[data-eigen]');if(!b)return;
        if(b.dataset.eigen){A[s.k]='';mal();var p=Q.querySelector('.pi');if(!p){Q.insertAdjacentHTML('beforeend','<input class="pi" placeholder="Deine Antwort">');p=Q.querySelector('.pi')}p.focus();return}
        if(s.mehr){var m=[].concat(A[s.k]||[]),x=m.indexOf(b.dataset.o);if(x>=0)m.splice(x,1);else m.push(b.dataset.o);A[s.k]=m;mal();return}
        A[s.k]=b.dataset.o;mal();setTimeout(weiter,170)};
      function weiter(){var S=L(),s=S[i],pi=Q.querySelector('.pi');if(pi&&pi.value.trim())A[s.k]=pi.value.trim();
        var v=A[s.k];if(!s.optional&&(s.o||s.inp)&&(v==null||v===''||(Array.isArray(v)&&!v.length))){F.textContent='Bitte eine Antwort wählen.';return}
        if(i<S.length-1){i++;mal()}else zu(A)}
      W.onclick=weiter;Z.onclick=function(){if(i>0){i--;mal()}};el.querySelector('.ph button').onclick=function(){zu(null)};
      function tast(e){if(e.key==='Escape')zu(null);else if(e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.tagName!=='BUTTON'){e.preventDefault();weiter()}}
      document.addEventListener('keydown',tast);mal()})};
})();
