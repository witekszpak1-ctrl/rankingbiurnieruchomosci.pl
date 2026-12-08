(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const hdr=$("#hdr"),mbar=$("#mbar");
const onScroll=()=>{hdr.classList.toggle("scrolled",scrollY>8);if(mbar)mbar.classList.toggle("show",scrollY>Math.max(320,innerHeight*.8))};
addEventListener("scroll",onScroll,{passive:true});onScroll();
/* menu na telefonie */
const dr=$("#drawer"),bg=$(".burger");
const setDr=o=>{dr.classList.toggle("open",o);bg.setAttribute("aria-expanded",String(o));document.body.style.overflow=o?"hidden":"";if(o)$(".x",dr).focus()};
bg.addEventListener("click",()=>setDr(true));
$$("[data-dclose]",dr).forEach(x=>x.addEventListener("click",()=>setDr(false)));
addEventListener("keydown",ev=>{if(ev.key==="Escape"&&dr.classList.contains("open")){setDr(false);bg.focus()}});
/* filtr ofert */
const cat=$("#cat"),chips=$$(".chip");
const apply=(f,dz)=>{if(!cat)return;let n=0;
 $$("li",cat).forEach(li=>{const t=li.dataset.tryb,k=li.dataset.k;
  const ok=(f==="all"||(f==="wynajem"?t==="wynajem":k===f&&t!=="wynajem"))&&(!dz||li.dataset.dz===dz);
  li.hidden=!ok;if(ok)n++});
 chips.forEach(c=>c.setAttribute("aria-pressed",String(c.dataset.f===f)));
 const em=$("#empty");if(em)em.style.display=n?"none":"block"};
chips.forEach(c=>c.addEventListener("click",()=>apply(c.dataset.f)));
const q=new URLSearchParams(location.search);if(q.get("typ")||q.get("dz"))apply(q.get("typ")||"all",q.get("dz"));
/* formularze: walidacja i potwierdzenie (makieta niczego nie wysyła) */
$$("form[id]").forEach(f=>f.addEventListener("submit",ev=>{ev.preventDefault();const p=$(".pane.on",f);if(!p)return;let first=null;
 $$("input[required]",p).forEach(i=>{const v=i.value.trim(),bad=!v||(i.type==="tel"&&v.replace(/\D/g,"").length<9);
  const fl=i.closest(".fld");fl.classList.toggle("err",bad);const m=$(".msg",fl);if(m)m.textContent=!v?"Uzupełnij to pole":"Podaj pełny numer telefonu";if(bad&&!first)first=i});
 if(first){first.focus();return}
 const b=$("button[type=submit]",p);b.disabled=true;b.textContent="Wysyłanie...";
 setTimeout(()=>{p.classList.remove("on");const d=p.nextElementSibling;d.classList.add("on");d.querySelector("[role=status]").focus?.()},450)}));
$$(".fld input").forEach(i=>i.addEventListener("input",()=>i.closest(".fld").classList.remove("err")));
})();
