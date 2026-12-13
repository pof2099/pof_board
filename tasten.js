/* v272: Tastenkürzel passend zum Gerät – unter Windows/Linux „Strg+“ statt „⌘“ */
(function(){try{if(/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent))return;var R=[[/⌘\s?/g,'Strg+'],[/⌥\s?/g,'Alt+'],[/⇧\s?/g,'Umschalt+']];
  function fix(root){var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),n;while((n=w.nextNode())){var v=n.nodeValue;if(v&&/[⌘⌥⇧]/.test(v)){R.forEach(function(r){v=v.replace(r[0],r[1])});n.nodeValue=v}}
    if(root.querySelectorAll)root.querySelectorAll('[title*="⌘"],[placeholder*="⌘"]').forEach(function(e){['title','placeholder'].forEach(function(a){var t=e.getAttribute(a);if(t&&/⌘/.test(t))e.setAttribute(a,t.replace(/⌘\s?/g,'Strg+'))})})}
  function los(){fix(document.body);new MutationObserver(function(m){m.forEach(function(x){x.addedNodes.forEach(function(a){if(a.nodeType===1)fix(a);else if(a.nodeType===3&&/[⌘⌥⇧]/.test(a.nodeValue))fix(a.parentNode||document.body)})})}).observe(document.body,{childList:true,subtree:true})}
  if(document.body)los();else document.addEventListener('DOMContentLoaded',los)}catch(e){}})();
