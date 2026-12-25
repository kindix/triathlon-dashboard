(function(){
  var A = window.ACTUAL || {};
  var D = A.daily || {};
  var DAYS = A.days || {};
  var sec = document.getElementById("analytics");
  if (!sec) return;
  var dkeys = Object.keys(D).sort();
  if (!dkeys.length) { sec.style.display = "none"; return; }

  var body = document.getElementById("an-body");
  var tabsEl = document.getElementById("an-tabs");
  var rangeEl = document.getElementById("an-range");
  var tip = document.getElementById("tip");

  var WD = ["нд","пн","вт","ср","чт","пт","сб"];
  var SPORT = {swim:"Плавання",bike:"Вело",run:"Біг",strength:"Силове",other:"Інше"};
  var SCOL = {swim:"#dc2626",bike:"#2563eb",run:"#111827",strength:"#16a34a",other:"#94a3b8"};
  var ZCOL = ["#bfdbfe","#60a5fa","#fbbf24","#f97316","#dc2626"];
  var STATUS = {
    PRODUCTIVE:"Продуктивний", MAINTAINING:"Підтримка", PEAKING:"Пік форми", RECOVERY:"Відновлення",
    UNPRODUCTIVE:"Непродуктивний", DETRAINING:"Детренінг", OVERREACHING:"Перевантаження", NO_STATUS:"Без статусу"
  };
  var HRVST = {BALANCED:"Збалансований", UNBALANCED:"Незбалансований", LOW:"Низький", POOR:"Поганий", NO_STATUS:"Без статусу"};

  var state = {tab:"overview", range:14, sport:"all"};

  function pd(s){ var p = s.split("-"); return new Date(+p[0], +p[1]-1, +p[2]); }
  function lbl(s){ var p = s.split("-"); return p[2]+"."+p[1]; }
  function lblWd(s){ return WD[pd(s).getDay()] + " " + lbl(s); }
  function isNum(v){ return typeof v === "number" && isFinite(v); }
  function f1(v, n){ return isNum(v) ? String(+v.toFixed(n === undefined ? 1 : n)).replace(".", ",") : "—"; }
  function hm(h){ if (!isNum(h)) return "—"; var m = Math.round(h*60); return Math.floor(m/60)+":"+("0"+(m%60)).slice(-2); }
  function mmss(s){ if (!isNum(s)) return "—"; return Math.floor(s/60)+":"+("0"+Math.round(s%60)).slice(-2); }
  function toMin(t){ if (!t) return null; var m = t.match(/(\d+):(\d+)/); if (!m) return null; var v = +m[1]*60 + +m[2]; return v < 12*60 ? v + 24*60 : v; }
  function fromMin(v){ v = Math.round(v) % (24*60); return ("0"+Math.floor(v/60)).slice(-2)+":"+("0"+(v%60)).slice(-2); }
  function avg(a){ var x = a.filter(isNum); return x.length ? x.reduce(function(p,c){return p+c;},0)/x.length : null; }
  function esc(s){ return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];}); }
  function attr(html){ return esc(html); }
  function statusName(s){ if (!s) return "—"; var k = String(s).replace(/_\d+$/, ""); return STATUS[k] || k; }

  function visibleDays(){
    var last = dkeys[dkeys.length-1];
    var end = pd(last), start = new Date(end.getTime() - (state.range-1)*86400000);
    var out = [], c = new Date(start);
    while (c <= end) {
      var k = c.getFullYear()+"-"+("0"+(c.getMonth()+1)).slice(-2)+"-"+("0"+c.getDate()).slice(-2);
      out.push(k); c.setDate(c.getDate()+1);
    }
    return out;
  }
  function actsIn(days){
    var out = [];
    days.forEach(function(k){ (DAYS[k] || []).forEach(function(a){ var x = Object.assign({date:k}, a); out.push(x); }); });
    return out;
  }

  var W = 640, H = 230, P = {l:42, r:14, t:16, b:30};
  function frame(n){
    var iw = W-P.l-P.r, ih = H-P.t-P.b, slot = iw/Math.max(n,1);
    return {iw:iw, ih:ih, slot:slot,
      x:function(i){ return P.l + slot*(i+.5); },
      y:function(v, a, b){ return P.t + ih - (v-a)/((b-a)||1)*ih; }};
  }
  function axisY(fr, a, b, ticks, fmt){
    var s = "";
    for (var i=0;i<=ticks;i++){
      var v = a + (b-a)*i/ticks, y = fr.y(v,a,b);
      s += '<line class="gl" x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+y+'" y2="'+y+'"/>';
      s += '<text class="ax" x="'+(P.l-6)+'" y="'+(y+4)+'" text-anchor="end">'+(fmt ? fmt(v) : Math.round(v))+'</text>';
    }
    return s;
  }
  function axisX(fr, days){
    var s = "", step = days.length > 16 ? Math.ceil(days.length/10) : 1;
    days.forEach(function(d,i){
      if (i % step) return;
      s += '<text class="ax" x="'+fr.x(i)+'" y="'+(H-9)+'" text-anchor="middle">'+lbl(d)+'</text>';
    });
    return s;
  }
  function hits(fr, days, tipFn){
    return days.map(function(d,i){
      var t = tipFn(d,i);
      if (!t) return "";
      return '<rect class="hit" x="'+(P.l+fr.slot*i)+'" y="'+P.t+'" width="'+fr.slot+'" height="'+fr.ih+'" data-tip="'+attr(t)+'"/>';
    }).join("");
  }
  function svg(inner, label){ return '<svg class="chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="'+esc(label)+'" preserveAspectRatio="xMidYMid meet">'+inner+'</svg>'; }
  function path(pts){ var d = "", pen = false; pts.forEach(function(p){ if (!p){ pen = false; return; } d += (pen ? "L" : "M")+p[0].toFixed(1)+" "+p[1].toFixed(1); pen = true; }); return d; }
  function card(title, sub, inner, legend){
    return '<div class="card an-card"><h3>'+title+'</h3>'+(sub ? '<div class="muted">'+sub+'</div>' : '')+inner+(legend ? '<div class="legend">'+legend+'</div>' : '')+'</div>';
  }
  function lg(color, text, line){ return '<span><i style="background:'+color+(line ? ';height:3px;margin-bottom:3px' : '')+'"></i>'+text+'</span>'; }
  function empty(msg){ return '<div class="empty">'+msg+'</div>'; }

  function kpi(label, value, sub, tipTxt){
    return '<div class="card kpi"'+(tipTxt ? ' data-tip="'+attr(tipTxt)+'"' : '')+'><div class="kl">'+label+'</div><div class="kv">'+value+'</div><div class="ks">'+(sub || "")+'</div></div>';
  }

  function viewOverview(days){
    var rows = days.map(function(d){ return D[d]; }).filter(Boolean);
    var last = null; for (var i=days.length-1;i>=0;i--){ if (D[days[i]]) { last = D[days[i]]; break; } }
    last = last || {};
    var lastWith = function(key){ for (var i=days.length-1;i>=0;i--){ var r = D[days[i]]; if (r && r[key] != null) return r; } return {}; };
    var acts = actsIn(days);
    var totalMin = acts.reduce(function(p,a){return p+(a.minutes||0);},0);
    var sleepAvg = avg(rows.map(function(r){return r.sleep_h;}));
    var bedAvg = avg(rows.map(function(r){return toMin(r.bed_time);}));
    var needAvg = avg(rows.map(function(r){return r.sleep_need_h;}));
    var hrvR = lastWith("hrv_avg"), ld = lastWith("acute_load"), ts = lastWith("training_status"), vo = lastWith("vo2max_run");
    var rhr = lastWith("resting_hr");
    var zsum = [0,0,0,0,0], zn = 0;
    acts.forEach(function(a){ if (a.zones){ zn++; a.zones.forEach(function(z,i){ zsum[i]+=z; }); } });
    var zt = zsum.reduce(function(p,c){return p+c;},0);
    var low = zt ? (zsum[0]+zsum[1])/zt*100 : null;
    var html = '<div class="kpis">'+
      kpi("Сон, середній", sleepAvg ? hm(sleepAvg) : "—", needAvg ? "потреба за Garmin "+hm(needAvg) : "", "Середня тривалість сну за обраний період")+
      kpi("Відбій, середній", bedAvg ? fromMin(bedAvg) : "—", "ціль 21:15–21:30", "Середній час засинання за період")+
      kpi("HRV за ніч", hrvR.hrv_avg != null ? f1(hrvR.hrv_avg,0)+" мс" : "—", hrvR.hrv_weekly_avg != null ? "тижневе середнє "+f1(hrvR.hrv_weekly_avg,0)+" · "+(HRVST[hrvR.hrv_status] || hrvR.hrv_status || "") : "", "Остання доступна ніч")+
      kpi("Пульс спокою", rhr.resting_hr != null ? f1(rhr.resting_hr,0)+" уд/хв" : "—", "", "Останнє значення")+
      kpi("Навантаження", ld.acute_load != null ? f1(ld.acute_load,0) : "—", ld.chronic_load != null ? "хронічне "+f1(ld.chronic_load,0)+" · співвідн. "+f1(ld.load_ratio) : "", "Acute Load (7 днів) і Chronic Load за Garmin")+
      kpi("Статус Garmin", statusName(ts.training_status), vo.vo2max_run != null ? "VO₂max біг "+f1(vo.vo2max_run)+(vo.vo2max_bike != null ? " · вело "+f1(vo.vo2max_bike) : "") : "", "Підсумковий ярлик Garmin, а не вимір")+
      kpi("Тренування", acts.length+" шт.", fmtTime(totalMin), "Кількість і сумарний час за період")+
      kpi("Зони Z1–Z2", low != null ? f1(low,0)+"%" : "—", zn ? "за "+zn+" трен. із даними зон" : "немає даних зон", "Частка часу в Z1–Z2 за реальними зонами Garmin")+
      '</div>';
    html += '<p class="note">Показники Garmin — контекст для рішення, а не жорсткі пороги. Орієнтуйся на самопочуття.</p>';
    return html;
  }
  function fmtTime(m){ return Math.floor(m/60)+" год "+("0"+(m%60)).slice(-2)+" хв"; }

  function viewSleep(days){
    var fr = frame(days.length);
    var need = avg(days.map(function(d){ return D[d] && D[d].sleep_need_h; })) || 7.87;
    var vals = days.map(function(d){ return D[d] ? D[d].sleep_h : null; });
    var max = Math.max(10, 2*Math.ceil((Math.max.apply(null, vals.filter(isNum).concat([0])) + .5)/2));
    var bw = Math.min(fr.slot*.62, 42), s = axisY(fr, 0, max, max/2, function(v){return Math.round(v)+" г";});
    days.forEach(function(d,i){
      var r = D[d]; if (!r || !isNum(r.sleep_h)) return;
      var y = fr.y(r.sleep_h,0,max), x = fr.x(i)-bw/2;
      s += '<rect class="bar-s" x="'+x+'" y="'+y+'" width="'+bw+'" height="'+(P.t+fr.ih-y)+'" rx="4"/>';
      if (fr.slot > 26) s += '<text class="val" x="'+fr.x(i)+'" y="'+(y-5)+'" text-anchor="middle">'+hm(r.sleep_h)+'</text>';
    });
    var yn = fr.y(need,0,max);
    s += '<line class="ref" x1="'+P.l+'" x2="'+(W-P.r)+'" y1="'+yn+'" y2="'+yn+'"/><text class="ref-t" x="'+(W-P.r)+'" y="'+(yn-4)+'" text-anchor="end">потреба '+hm(need)+'</text>';
    s += axisX(fr, days) + hits(fr, days, function(d){
      var r = D[d]; if (!r || !isNum(r.sleep_h)) return "";
      var st = (r.deep_min != null) ? "<br>Глибокий "+f1(r.deep_min,0)+" · Легкий "+f1(r.light_min,0)+" · REM "+f1(r.rem_min,0)+" · Неспокій "+f1(r.awake_min,0)+" хв" : "";
      return "<b>"+lblWd(d)+"</b><br>Сон "+hm(r.sleep_h)+(r.sleep_score != null ? " · оцінка "+f1(r.sleep_score,0) : "")+"<br>"+(r.bed_time || "—")+" → "+(r.wake_time || "—")+st;
    });
    var out = card("Тривалість сну", "Дата — ранок пробудження", svg(s, "Графік тривалості сну"), lg("#3b82f6","сон")+lg("#f59e0b","потреба за Garmin",true));

    var bm = days.map(function(d){ return D[d] ? toMin(D[d].bed_time) : null; });
    var okb = bm.filter(isNum);
    if (okb.length){
      var a = Math.min(20*60+30, Math.min.apply(null, okb)-15), b = Math.max(23*60+30, Math.max.apply(null, okb)+15);
      a = Math.floor(a/30)*30; b = Math.ceil(b/30)*30;
      var s2 = axisY(fr, a, b, (b-a)/30, fromMin);
      var y1 = fr.y(21*60+30,a,b), y2 = fr.y(21*60+15,a,b);
      s2 += '<rect class="tgt" x="'+P.l+'" y="'+y1+'" width="'+fr.iw+'" height="'+(y2-y1)+'"/><text class="ref-t" x="'+(W-P.r)+'" y="'+(y1-4)+'" text-anchor="end">ціль 21:15–21:30</text>';
      var pts = bm.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a,b)] : null; });
      s2 += '<path class="ln" d="'+path(pts)+'"/>';
      pts.forEach(function(p){ if (p) s2 += '<circle class="dot" cx="'+p[0]+'" cy="'+p[1]+'" r="4.5"/>'; });
      s2 += axisX(fr, days) + hits(fr, days, function(d,i){ return isNum(bm[i]) ? "<b>"+lblWd(d)+"</b><br>Відбій "+D[d].bed_time+(D[d].wake_time ? "<br>Підйом "+D[d].wake_time : "") : ""; });
      out += card("Час відбою", "Вікно цілі виділено", svg(s2, "Графік часу відбою"), lg("#2563eb","відбій")+lg("#bbf7d0","ціль"));
    }
    return '<div class="grid two">'+out+'</div>';
  }

  function viewRecovery(days){
    var fr = frame(days.length);
    var hv = days.map(function(d){ return D[d] ? D[d].hrv_avg : null; });
    var wk = days.map(function(d){ return D[d] ? D[d].hrv_weekly_avg : null; });
    var lo = avg(days.map(function(d){ return D[d] && D[d].hrv_base_low; })), hi = avg(days.map(function(d){ return D[d] && D[d].hrv_base_high; }));
    var all = hv.concat(wk).filter(isNum);
    var out = "";
    if (all.length){
      var a = Math.floor((Math.min.apply(null, all.concat([lo || 999])) - 5)/10)*10, b = Math.ceil((Math.max.apply(null, all.concat([hi || 0])) + 5)/10)*10;
      var s = axisY(fr, a, b, (b-a)/10, function(v){return Math.round(v);});
      if (lo != null && hi != null){ var yh = fr.y(hi,a,b), yl = fr.y(lo,a,b); s += '<rect class="band" x="'+P.l+'" y="'+yh+'" width="'+fr.iw+'" height="'+(yl-yh)+'"/><text class="ref-t" x="'+(W-P.r)+'" y="'+(yh+13)+'" text-anchor="end">норма '+f1(lo,0)+'–'+f1(hi,0)+'</text>'; }
      var wp = wk.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a,b)] : null; });
      s += '<path class="ln2" d="'+path(wp)+'"/>';
      var hp = hv.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a,b)] : null; });
      s += '<path class="ln" d="'+path(hp)+'"/>';
      hp.forEach(function(p){ if (p) s += '<circle class="dot" cx="'+p[0]+'" cy="'+p[1]+'" r="4.5"/>'; });
      s += axisX(fr, days) + hits(fr, days, function(d,i){
        var r = D[d]; if (!r || (!isNum(r.hrv_avg) && !isNum(r.hrv_weekly_avg))) return "";
        return "<b>"+lblWd(d)+"</b><br>HRV за ніч "+(isNum(r.hrv_avg) ? f1(r.hrv_avg,0)+" мс" : "—")+"<br>Тижневе середнє "+(isNum(r.hrv_weekly_avg) ? f1(r.hrv_weekly_avg,0) : "—")+"<br>Статус: "+(HRVST[r.hrv_status] || r.hrv_status || "—");
      });
      out += card("HRV (мс)", "Нічне значення проти тижневого середнього та особистої норми", svg(s, "Графік HRV"), lg("#2563eb","за ніч")+lg("#64748b","тижневе середнє",true)+lg("#dbeafe","норма"));
    } else out += card("HRV (мс)", "", empty("Даних HRV ще немає"));

    var rh = days.map(function(d){ return D[d] ? D[d].resting_hr : null; }), rv = rh.filter(isNum);
    if (rv.length){
      var a2 = Math.floor(Math.min.apply(null, rv)/5)*5 - 5, b2 = Math.ceil(Math.max.apply(null, rv)/5)*5 + 5;
      var s2 = axisY(fr, a2, b2, (b2-a2)/5, function(v){return Math.round(v);});
      var rp = rh.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a2,b2)] : null; });
      s2 += '<path class="ln red" d="'+path(rp)+'"/>';
      rp.forEach(function(p){ if (p) s2 += '<circle class="dot red" cx="'+p[0]+'" cy="'+p[1]+'" r="4.5"/>'; });
      s2 += axisX(fr, days) + hits(fr, days, function(d,i){ return isNum(rh[i]) ? "<b>"+lblWd(d)+"</b><br>Пульс спокою "+f1(rh[i],0)+" уд/хв" : ""; });
      out += card("Пульс спокою", "", svg(s2, "Графік пульсу спокою"), lg("#dc2626","уд/хв"));
    }

    var bb = days.map(function(d){ return D[d]; });
    if (bb.some(function(r){ return r && isNum(r.bb_high); })){
      var s3 = axisY(fr, 0, 100, 4), bw = Math.min(fr.slot*.5, 30);
      bb.forEach(function(r,i){
        if (!r || !isNum(r.bb_high) || !isNum(r.bb_low)) return;
        var y1 = fr.y(r.bb_high,0,100), y2 = fr.y(r.bb_low,0,100);
        s3 += '<rect class="bar-bb" x="'+(fr.x(i)-bw/2)+'" y="'+y1+'" width="'+bw+'" height="'+(y2-y1)+'" rx="4"/>';
        if (isNum(r.bb_wake)) s3 += '<circle class="dot amber" cx="'+fr.x(i)+'" cy="'+fr.y(r.bb_wake,0,100)+'" r="4.5"/>';
      });
      s3 += axisX(fr, days) + hits(fr, days, function(d){ var r = D[d]; return r && isNum(r.bb_high) ? "<b>"+lblWd(d)+"</b><br>Body Battery "+f1(r.bb_low,0)+"–"+f1(r.bb_high,0)+(isNum(r.bb_wake) ? "<br>Після пробудження "+f1(r.bb_wake,0) : "")+(isNum(r.stress_avg) ? "<br>Стрес, середній "+f1(r.stress_avg,0) : "") : ""; });
      out += card("Body Battery", "Діапазон за день; крапка — значення після пробудження", svg(s3, "Графік Body Battery"), lg("#86efac","мін–макс")+lg("#f59e0b","після пробудження"));
    }
    return '<div class="grid two">'+out+'</div>';
  }

  function viewLoad(days){
    var fr = frame(days.length), out = "";
    var ac = days.map(function(d){ return D[d] ? D[d].acute_load : null; });
    var ch = days.map(function(d){ return D[d] ? D[d].chronic_load : null; });
    var all = ac.concat(ch).filter(isNum);
    if (all.length){
      var a = Math.floor(Math.min.apply(null, all)*.9/50)*50, b = Math.ceil(Math.max.apply(null, all)*1.05/50)*50;
      var s = axisY(fr, a, b, 4);
      var cp = ch.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a,b)] : null; });
      var ap = ac.map(function(v,i){ return isNum(v) ? [fr.x(i), fr.y(v,a,b)] : null; });
      s += '<path class="ln2" d="'+path(cp)+'"/><path class="ln" d="'+path(ap)+'"/>';
      ap.forEach(function(p){ if (p) s += '<circle class="dot" cx="'+p[0]+'" cy="'+p[1]+'" r="4.5"/>'; });
      s += axisX(fr, days) + hits(fr, days, function(d){
        var r = D[d]; if (!r || !isNum(r.acute_load)) return "";
        return "<b>"+lblWd(d)+"</b><br>Acute "+f1(r.acute_load,0)+" · Chronic "+f1(r.chronic_load,0)+"<br>Співвідношення "+f1(r.load_ratio)+"<br>Статус: "+statusName(r.training_status)+(r.vo2max_run != null ? "<br>VO₂max біг "+f1(r.vo2max_run) : "");
      });
      out += card("Acute і Chronic Load", "Навантаження за 7 днів проти довшої бази", svg(s, "Графік навантаження"), lg("#2563eb","Acute (7 днів)")+lg("#64748b","Chronic",true));
    } else out += card("Acute і Chronic Load", "", empty("Даних про навантаження ще немає"));

    var chips = days.filter(function(d){ return D[d] && D[d].training_status; }).map(function(d){
      var r = D[d];
      return '<div class="chip-st" data-tip="'+attr("<b>"+lblWd(d)+"</b><br>Співвідношення "+f1(r.load_ratio)+"<br>Acute "+f1(r.acute_load,0)+" / Chronic "+f1(r.chronic_load,0))+'"><span>'+lbl(d)+'</span><b>'+statusName(r.training_status)+'</b></div>';
    }).join("");
    out += card("Статус тренувань Garmin", "Ярлик, який Garmin виводить із навантаження, HRV і VO₂max", chips ? '<div class="chips">'+chips+'</div>' : empty("Немає даних"));

    var wk = {};
    actsIn(days).forEach(function(a){
      var dt = pd(a.date), m = new Date(dt.getTime() - ((dt.getDay()+6)%7)*86400000);
      var k = m.getFullYear()+"-"+("0"+(m.getMonth()+1)).slice(-2)+"-"+("0"+m.getDate()).slice(-2);
      wk[k] = wk[k] || {swim:0,bike:0,run:0,strength:0,other:0};
      wk[k][a.type] += a.load || 0;
    });
    var wks = Object.keys(wk).sort();
    if (wks.length){
      var fw = frame(wks.length), mx = 0;
      wks.forEach(function(k){ var t = 0; for (var s in wk[k]) t += wk[k][s]; mx = Math.max(mx, t); });
      mx = Math.ceil(mx*1.1/50)*50 || 50;
      var s4 = axisY(fw, 0, mx, 4), bw = Math.min(fw.slot*.5, 70);
      wks.forEach(function(k,i){
        var base = 0, tip = "<b>Тиждень з "+lbl(k)+"</b>";
        ["swim","bike","run","strength","other"].forEach(function(t){
          var v = wk[k][t]; if (!v) return;
          var y1 = fw.y(base+v,0,mx), y2 = fw.y(base,0,mx);
          s4 += '<rect x="'+(fw.x(i)-bw/2)+'" y="'+y1+'" width="'+bw+'" height="'+(y2-y1)+'" fill="'+SCOL[t]+'"/>';
          base += v; tip += "<br>"+SPORT[t]+": "+f1(v,0);
        });
        s4 += '<rect class="hit" x="'+(P.l+fw.slot*i)+'" y="'+P.t+'" width="'+fw.slot+'" height="'+fw.ih+'" data-tip="'+attr(tip+"<br>Разом: "+f1(base,0))+'"/>';
        s4 += '<text class="ax" x="'+fw.x(i)+'" y="'+(H-9)+'" text-anchor="middle">'+lbl(k)+'</text>';
      });
      out += card("Тренувальне навантаження за тиждень", "Сума Garmin load по видах спорту (поточний тиждень неповний)", svg(s4, "Навантаження по тижнях"), Object.keys(SPORT).slice(0,4).map(function(t){ return lg(SCOL[t], SPORT[t]); }).join(""));
    }
    return '<div class="grid two">'+out+'</div>';
  }

  function paceTxt(a){
    if (a.type === "run" && isNum(a.pace_s)) return mmss(a.pace_s)+" /км";
    if (a.type === "swim" && isNum(a.pace_s)) return mmss(a.pace_s)+" /100 м";
    if (a.type === "bike" && a.km > 0 && a.minutes > 0) return f1(a.km/(a.minutes/60))+" км/год";
    return "";
  }
  function zoneBar(z, total){
    if (!z) return '<div class="zbar none">немає даних зон</div>';
    var t = z.reduce(function(p,c){return p+c;},0) || 1;
    return '<div class="zbar">'+z.map(function(v,i){
      return v > 0 ? '<span style="width:'+(v/t*100).toFixed(1)+'%;background:'+ZCOL[i]+'" data-tip="'+attr("Z"+(i+1)+": "+f1(v)+" хв ("+f1(v/t*100,0)+"%)")+'"></span>' : "";
    }).join("")+'</div>';
  }
  function viewTrain(days){
    var acts = actsIn(days).sort(function(a,b){ return (b.date+b.time).localeCompare(a.date+a.time); });
    var sports = ["all"].concat(Object.keys(SPORT).filter(function(t){ return acts.some(function(a){ return a.type === t; }); }));
    var flt = '<div class="seg">'+sports.map(function(t){ return '<button data-sport="'+t+'" class="'+(state.sport === t ? "on" : "")+'">'+(t === "all" ? "Усі" : SPORT[t])+'</button>'; }).join("")+'</div>';
    var list = acts.filter(function(a){ return state.sport === "all" || a.type === state.sport; });
    var zs = [0,0,0,0,0], zn = 0;
    list.forEach(function(a){ if (a.zones){ zn++; a.zones.forEach(function(v,i){ zs[i] += v; }); } });
    var zt = zs.reduce(function(p,c){return p+c;},0);
    var agg = zt ? zoneBar(zs) + '<div class="legend">'+zs.map(function(v,i){ return lg(ZCOL[i], "Z"+(i+1)+" "+f1(v,0)+" хв · "+f1(v/zt*100,0)+"%"); }).join("")+'</div><div class="muted">Враховано '+zn+' з '+list.length+' тренувань: лише ті, де Garmin віддав зони.</div>' : empty("Для цього вибору немає даних зон");
    var html = flt + '<div class="card an-card"><h3>Час у зонах пульсу</h3>'+agg+'</div>';
    html += '<div class="acts">'+(list.length ? list.map(function(a){
      var det = [];
      if (a.avg_hr) det.push("Пульс "+a.avg_hr+(a.max_hr ? " / "+a.max_hr : ""));
      if (a.avg_power) det.push("Потужність "+a.avg_power+(a.norm_power ? " (NP "+a.norm_power+")" : "")+" Вт");
      if (a.cadence) det.push("Каденс "+a.cadence);
      if (a.swolf) det.push("SWOLF "+a.swolf);
      if (a.elev) det.push("Набір "+a.elev+" м");
      if (a.aerobic_te != null) det.push("Ефект аеробний "+f1(a.aerobic_te)+(a.anaerobic_te != null ? " / анаеробний "+f1(a.anaerobic_te) : ""));
      if (a.load) det.push("Load "+f1(a.load,0));
      if (a.calories) det.push(a.calories+" ккал");
      var sum = a.minutes+" хв"+(a.km > 0 ? " · "+f1(a.km,2)+" км" : "")+(paceTxt(a) ? " · "+paceTxt(a) : "");
      return '<details class="act" style="border-left-color:'+SCOL[a.type]+'"><summary><span class="ad">'+lblWd(a.date)+(a.time ? " "+a.time : "")+'</span><span class="at"><b>'+esc(a.title || SPORT[a.type])+'</b><small>'+SPORT[a.type]+' · '+sum+'</small></span></summary>'+zoneBar(a.zones)+'<div class="det">'+det.map(function(x){ return '<span>'+x+'</span>'; }).join("")+'</div></details>';
    }).join("") : empty("Тренувань за обраний період немає"))+'</div>';
    return html;
  }

  var TABS = [["overview","Огляд"],["sleep","Сон"],["recovery","Відновлення"],["load","Навантаження"],["train","Тренування і зони"]];
  function render(){
    tabsEl.innerHTML = TABS.map(function(t){ return '<button data-tab="'+t[0]+'" class="'+(state.tab === t[0] ? "on" : "")+'">'+t[1]+'</button>'; }).join("");
    rangeEl.innerHTML = [7,14,30].map(function(r){ return '<button data-range="'+r+'" class="'+(state.range === r ? "on" : "")+'">'+r+' дн.</button>'; }).join("");
    var days = visibleDays();
    var v = {overview:viewOverview, sleep:viewSleep, recovery:viewRecovery, load:viewLoad, train:viewTrain}[state.tab];
    body.innerHTML = v(days);
  }

  sec.addEventListener("click", function(e){
    var t = e.target.closest("button");
    if (t){
      if (t.dataset.tab){ state.tab = t.dataset.tab; render(); }
      else if (t.dataset.range){ state.range = +t.dataset.range; render(); }
      else if (t.dataset.sport){ state.sport = t.dataset.sport; render(); }
      return;
    }
    var h = e.target.closest("[data-tip]");
    if (h) showTip(h, e); else tip.style.display = "none";
  });
  function showTip(el, e){
    tip.innerHTML = el.getAttribute("data-tip");
    tip.style.display = "block";
    var w = tip.offsetWidth, hgt = tip.offsetHeight;
    var x = e.clientX + 14, y = e.clientY + 14;
    if (x + w > window.innerWidth - 8) x = Math.max(8, e.clientX - w - 14);
    if (y + hgt > window.innerHeight - 8) y = Math.max(8, e.clientY - hgt - 14);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  sec.addEventListener("mousemove", function(e){
    var h = e.target.closest("[data-tip]");
    if (h) showTip(h, e); else tip.style.display = "none";
  });
  sec.addEventListener("mouseleave", function(){ tip.style.display = "none"; });
  document.addEventListener("scroll", function(){ tip.style.display = "none"; }, {passive:true});

  render();
})();
