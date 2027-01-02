(function(){
  var d = window.DASHBOARD;
  var A = window.ACTUAL || {generated:null,days:{},weeks:{}};
  A.days = A.days || {};
  ["races","goals","weeks","plan","checkpoints"].forEach(function(k){ d[k] = d[k] || []; });
  var planDates = {"Пн 28.12":"2026-12-28","Вт 29.12":"2026-12-29","Ср 30.12":"2026-12-30","Чт 31.12":"2026-12-31","Пт 01.01":"2027-01-01","Сб 02.01":"2027-01-02","Нд 03.01":"2027-01-03"};
  d.plan.forEach(function(p){ if (!p.date) p.date = planDates[p.day] || null; });
  var $ = function(id){return document.getElementById(id)};
  function hideIfEmpty(id, arr){
    if (!arr.length) { var s = $(id).closest("section, div.two-col > div"); if (s) s.style.display = "none"; }
  }
  $("eyebrow").textContent = d.athlete.location;
  $("title").textContent = "Дорога до повної дистанції з тріатлону";
  $("target").textContent = "Завдання: FTP 3,07 → 3,44 · Пороговий біг 4:05 · Порогове плавання 1:36";
  $("updated").textContent = "Дані Garmin оновлено: " + (A.generated || "ще немає даних");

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
  $("checkpoints").innerHTML = d.checkpoints.map(function(c){return "<li><b>"+fmtDate(c.date)+"</b> — "+c.text+"</li>"}).join("");
  hideIfEmpty("goals", d.goals);
  hideIfEmpty("checkpoints", d.checkpoints);

  function isCurrentWeek(label){
    var m = label.match(/(\d\d)(?:\.(\d\d))?\s*[–-]\s*(\d\d)\.(\d\d)/);
    if (!m) return false;
    var y = +d.athlete.updated.slice(0,4), now = new Date();
    var d1 = +m[1], d2 = +m[3], m2 = +m[4], m1 = m[2] ? +m[2] : m2;
    for (var dy = -1; dy <= 1; dy++) {
      var s = new Date(y+dy, m1-1, d1);
      var e = new Date(y+dy+(m1>m2?1:0), m2-1, d2, 23, 59, 59);
      if (now >= s && now <= e) return true;
    }
    return false;
  }
  var curIdx = -1;
  d.weeks.forEach(function(w,i){ if (isCurrentWeek(w.label)) curIdx = i; });
  if (curIdx < 0) curIdx = d.weeks.length - 1;

  $("weeks").innerHTML = d.weeks.map(function(w,i){
    var endurance = w.swim+w.bike+w.run;
    var total = endurance+w.strength;
    function seg(v,c){return '<span class="'+c+'" style="width:'+(v/total*100).toFixed(1)+'%"></span>'}
    var z=w.zones;
    return '<details class="card wcard"'+(i===curIdx ? ' open' : '')+'><summary><span>'+w.label+'</span><span class="wsum">'+fmtTime(endurance)+'</span></summary><div class="wbody">'+
      '<div class="muted">без силових · '+(w.breakdown || (w.sessions+' сесій'))+'</div>'+
      '<div class="bar">'+seg(w.swim,"c-swim")+seg(w.bike,"c-bike")+seg(w.run,"c-run")+seg(w.strength,"c-str")+'</div>'+
      '<div class="legend"><span><i class="c-swim"></i>плавання '+w.swim+'</span><span><i class="c-bike"></i>вело '+w.bike+'</span><span><i class="c-run"></i>біг '+w.run+'</span><span><i class="c-str"></i>силове '+w.strength+' (окремо)</span></div>'+
      '<div class="bar" style="margin-top:14px"><span class="z12" style="width:'+z.z12+'%"></span><span class="z3" style="width:'+z.z3+'%"></span><span class="z45" style="width:'+z.z45+'%"></span></div>'+
      '<div class="legend"><span><i class="z12"></i>Z1–Z2 ≈ '+z.z12+'%</span><span><i class="z3"></i>Z3 ≈ '+z.z3+'%</span><span><i class="z45"></i>Z4–Z5 ≈ '+z.z45+'%</span></div></div></details>';
  }).join("");
  hideIfEmpty("weeks", d.weeks);

  var names={todo:"заплановано",rest:"відпочинок"};
  var kinds={swim:"Плавання",bike:"Вело",run:"Біг",strength:"Силове",other:"Інше"};
  function actualFor(p){
    return p.date ? (A.days[p.date] || []) : [];
  }
  function renderPlan(){
    var now = new Date();
    var todayKey = now.getFullYear()+"-"+("0"+(now.getMonth()+1)).slice(-2)+"-"+("0"+now.getDate()).slice(-2);
    $("plan").innerHTML = d.plan.map(function(p){
      var key = p.date;
      var acts = actualFor(p);
      var status = p.status, result = p.result;
      if (acts.length > 0) {
        status = "done";
        result = acts.map(function(a){
          return (kinds[a.type]||"Інше")+": "+a.minutes+" хв"+(a.km>0 ? ", "+String(a.km).replace(".",",")+" км" : "");
        }).join("; ");
      }
      var wk = p.workouts.length ? p.workouts.map(function(w){
        var steps = w.steps.map(function(s){return "<li>"+s+"</li>"}).join("");
        return '<details class="wk wk-'+w.type+'"><summary><span>'+w.title+'</span><span class="min">'+w.minutes+' хв</span></summary><ol>'+steps+'</ol></details>';
      }).join("") : '<span class="muted">Повний відпочинок</span>';
      var multi = p.workouts.length>1 ? '<span class="badge two">2 тренування</span>' : "";
      var tag = key === todayKey ? '<span class="today-tag">СЬОГОДНІ</span>' : "";
      var res = result ? '<div class="muted res">'+result+'</div>' : "";
      var badge = names[status] ? '<span class="badge '+status+'">'+names[status]+'</span>' : "";
      return '<div class="row'+(tag ? ' today' : '')+'"><div class="daycell"><b>'+p.day+'</b>'+tag+multi+'</div><div class="wks">'+wk+res+'</div><div class="stat">'+badge+'</div></div>';
    }).join("");
  }
  renderPlan();
})();
