(function(){
  var d = window.DASHBOARD;
  var $ = function(id){return document.getElementById(id)};
  $("eyebrow").textContent = d.athlete.sport + " · " + d.athlete.location;
  $("title").textContent = d.athlete.name + ": підготовка до сезону 2027";
  $("sub").textContent = "Басейн " + d.athlete.pool + " · FTP " + d.athlete.ftp + " Вт · дашборд підготовки до чотирьох стартів";
  $("updated").textContent = "Оновлено: " + d.athlete.updated;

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
    return '<div class="card"><div class="date">'+fmtDate(r.date)+'</div><h3>'+r.title+'</h3><div class="days">'+label+'</div><div class="detail">'+r.detail+'</div></div>';
  }).join("");

  $("goals").innerHTML = d.goals.map(function(g){return "<li>"+g+"</li>"}).join("");
  $("rules").innerHTML = d.rules.map(function(g){return "<li>"+g+"</li>"}).join("");
  $("checkpoints").innerHTML = d.checkpoints.map(function(c){return "<li><b>"+fmtDate(c.date)+"</b> — "+c.text+"</li>"}).join("");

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

  var names={done:"виконано",todo:"заплановано",rest:"відпочинок"};
  $("plan").innerHTML = d.plan.map(function(p){
    var res = p.result ? ' <span class="muted">· '+p.result+'</span>' : "";
    return '<div class="row"><b>'+p.day+'</b><span>'+p.session+res+'</span><span class="badge '+p.status+'">'+names[p.status]+'</span></div>';
  }).join("");
})();
