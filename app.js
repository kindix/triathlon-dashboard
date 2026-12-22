(function(){
  var d = window.DASHBOARD;
  var A = window.ACTUAL || {generated:null,days:{},weeks:{}};
  A.days = A.days || {};
  ["races","goals","weeks","plan","rules","checkpoints"].forEach(function(k){ d[k] = d[k] || []; });
  var $ = function(id){return document.getElementById(id)};
  function hideIfEmpty(id, arr){
    if (!arr.length) { var s = $(id).closest("section, div.two-col > div"); if (s) s.style.display = "none"; }
  }
  $("eyebrow").textContent = d.athlete.sport + " · " + d.athlete.location + " · Басейн " + d.athlete.pool;
  $("title").textContent = "Дорога до повної дистанції з тріатлону";
  $("sub").textContent = d.athlete.name + ", 37 років";
  $("target").textContent = "Завдання: FTP 3,07 → 3,44";
  $("updated").textContent = "Оновлено: " + (A.generated || d.athlete.updated);

  function fmtDate(s){var p=s.split("-");return p[2]+"."+p[1]+"."+p[0]}
  function daysTo(s){
    var now=new Date(); now.setHours(0,0,0,0);
    var t=new Date(s+"T00:00:00");
    return Math.round((t-now)/86400000);
  }
  function fmtTime(m){return Math.floor(m/60)+" год "+("0"+(m%60)).slice(-2)+" хв"}

  $("races").innerHTML = d.races.map(function(r){
    var n=daysTo(r.date);
    var label = n>=0 ? n+" дн." : "позаду";
    return '<div class="card"><div class="date">'+fmtDate(r.date)+'</div><h3>'+r.title+'</h3><div class="days">'+label+'</div><div class="detail">'+r.detail+'</div><a class="btn" href="'+r.url+'" target="_blank" rel="noopener">Сайт</a></div>';
  }).join("");

  $("goals").innerHTML = d.goals.map(function(g){return "<li>"+g+"</li>"}).join("");
  $("rules").innerHTML = d.rules.map(function(g){return "<li>"+g+"</li>"}).join("");
  $("checkpoints").innerHTML = d.checkpoints.map(function(c){return "<li><b>"+fmtDate(c.date)+"</b> — "+c.text+"</li>"}).join("");
  hideIfEmpty("goals", d.goals);
  hideIfEmpty("rules", d.rules);
  hideIfEmpty("checkpoints", d.checkpoints);

  $("weeks").innerHTML = d.weeks.map(function(w){
    var total = w.swim+w.bike+w.run+w.strength;
    function seg(v,c){return '<span class="'+c+'" style="width:'+(v/total*100).toFixed(1)+'%"></span>'}
    var z=w.zones;
    return '<div class="card"><h3>'+w.label+'</h3>'+
      '<div class="total">'+fmtTime(total)+'</div><div class="muted">'+w.sessions+' сесій</div>'+
      '<div class="bar">'+seg(w.swim,"c-swim")+seg(w.bike,"c-bike")+seg(w.run,"c-run")+seg(w.strength,"c-str")+'</div>'+
      '<div class="legend"><span><i class="c-swim"></i>плавання '+w.swim+'</span><span><i class="c-bike"></i>вело '+w.bike+'</span><span><i class="c-run"></i>біг '+w.run+'</span><span><i class="c-str"></i>силове '+w.strength+'</span></div>'+
      '<div class="bar" style="margin-top:14px"><span class="z12" style="width:'+z.z12+'%"></span><span class="z3" style="width:'+z.z3+'%"></span><span class="z45" style="width:'+z.z45+'%"></span></div>'+
      '<div class="legend"><span><i class="z12"></i>Z1–Z2 ≈ '+z.z12+'%</span><span><i class="z3"></i>Z3 ≈ '+z.z3+'%</span><span><i class="z45"></i>Z4–Z5 ≈ '+z.z45+'%</span></div>'+
      '<p class="muted">'+w.note+' Зони приблизні.</p></div>';
  }).join("");
  hideIfEmpty("weeks", d.weeks);

  var names={done:"виконано",todo:"заплановано",rest:"відпочинок"};
  var kinds={swim:"Плавання",bike:"Вело",run:"Біг",strength:"Силове",other:"Інше"};
  var yr = d.athlete.updated.slice(0,4);
  var STORE = "tri-done";
  function loadManual(){ try { return JSON.parse(localStorage.getItem(STORE) || "{}"); } catch(e) { return {}; } }
  function saveManual(m){ try { localStorage.setItem(STORE, JSON.stringify(m)); } catch(e) {} }
  function dayKey(p){ var m = p.day.match(/(\d\d)\.(\d\d)/); return m ? m[1]+"."+m[2] : p.day; }
  function actualFor(p){
    var m = p.day.match(/(\d\d)\.(\d\d)/);
    return m ? (A.days[yr+"-"+m[2]+"-"+m[1]] || []) : [];
  }
  function renderPlan(){
    var now = new Date();
    var todayKey = ("0"+now.getDate()).slice(-2)+"."+("0"+(now.getMonth()+1)).slice(-2);
    var manual = loadManual();
    $("plan").innerHTML = d.plan.map(function(p){
      var key = dayKey(p);
      var acts = actualFor(p);
      var garmin = acts.length > 0;
      var isManual = !garmin && !!manual[key] && p.workouts.length > 0;
      var status = p.status, result = p.result;
      if (garmin) {
        status = "done";
        result = acts.map(function(a){
          return (kinds[a.type]||"Інше")+": "+a.minutes+" хв"+(a.km>0 ? ", "+String(a.km).replace(".",",")+" км" : "");
        }).join("; ");
      } else if (isManual) {
        status = "done";
        result = result || "Позначено вручну";
      } else if (status === "done" && !p.result) {
        status = "todo";
      }
      var wk = p.workouts.length ? p.workouts.map(function(w){
        var steps = w.steps.map(function(s){return "<li>"+s+"</li>"}).join("");
        return '<details class="wk wk-'+w.type+'"><summary><span>'+w.title+'</span><span class="min">'+w.minutes+' хв</span></summary><ol>'+steps+'</ol></details>';
      }).join("") : '<span class="muted">Повний відпочинок</span>';
      var multi = p.workouts.length>1 ? '<span class="badge two">2 тренування</span>' : "";
      var tag = key === todayKey ? '<span class="today-tag">СЬОГОДНІ</span>' : "";
      var res = result ? '<div class="muted res">'+result+'</div>' : "";
      var btn = "";
      if (p.workouts.length && !garmin) {
        btn = '<button class="mark'+(isManual ? ' on' : '')+'" data-day="'+key+'">'+(isManual ? 'Скасувати' : '✓ Виконано')+'</button>';
      }
      return '<div class="row'+(tag ? ' today' : '')+'"><div class="daycell"><b>'+p.day+'</b>'+tag+multi+'</div><div class="wks">'+wk+res+'</div><div class="stat"><span class="badge '+status+'">'+names[status]+'</span>'+btn+'</div></div>';
    }).join("");
  }
  $("plan").addEventListener("click", function(e){
    var b = e.target.closest("button.mark");
    if (!b) return;
    var m = loadManual(), k = b.getAttribute("data-day");
    if (m[k]) delete m[k]; else m[k] = true;
    saveManual(m);
    renderPlan();
  });
  renderPlan();
})();
