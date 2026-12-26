const { PrayerTimes, Coordinates, CalculationMethod } = require("adhan");
const $ = id => document.getElementById(id);
const prayerNames = [["Fajr","الفجر","☾"],["Sunrise","الشروق","☼"],["Dhuhr","الظهر","☀"],["Asr","العصر","◷"],["Maghrib","المغرب","◒"],["Isha","العشاء","✦"]];
const defaults = {city:"الإسماعيلية",latitude:30.5965,longitude:32.2715,method:"Egyptian",arabicDigits:true,theme:"aurora",clockFormat:"12"};
let settings={...defaults}, times=null;
function loadSettings(){try{settings={...defaults,...JSON.parse(localStorage.getItem("settings")||"{}")}}catch{} $("city").value=settings.city;$("latitude").value=settings.latitude;$("longitude").value=settings.longitude;$("method").value=settings.method;$("use-arabic-digits").checked=settings.arabicDigits;$("theme-choice").value=settings.theme||"aurora";$("clock-format").value=settings.clockFormat||"12";document.body.dataset.theme=settings.theme||"aurora";$("location-label").textContent=settings.city+" — مواقيت محلية";}
function formatTime(date){return new Intl.DateTimeFormat("ar-EG",{hour:"2-digit",minute:"2-digit",hour12:(settings.clockFormat||"12")==="12"}).format(date)}
function tickClock(){const now=new Date();let t=new Intl.DateTimeFormat("ar-EG",{hour:"2-digit",minute:"2-digit",hour12:(settings.clockFormat||"12")==="12"}).format(now);if(!settings.arabicDigits)t=t.replace(/[٠-٩]/g,d=>"٠١٢٣٤٥٦٧٨٩".indexOf(d));else t=t.replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[+d]);$("clock").textContent=t;$("ampm").textContent=(settings.clockFormat||"12")==="12"?(new Intl.DateTimeFormat("ar-EG",{hour:"numeric",hour12:true}).formatToParts(now).find(p=>p.type==="dayPeriod")?.value||""):"";$("gregorian-date").textContent=new Intl.DateTimeFormat("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"}).format(now);try{$("hijri-date").textContent=new Intl.DateTimeFormat("ar-SA-u-ca-islamic-umalqura",{year:"numeric",month:"long",day:"numeric"}).format(now)+" هـ"}catch{$("hijri-date").textContent="التاريخ الهجري غير متاح"} updateCountdown(now)}
function params(){const methods={Egyptian:CalculationMethod.Egyptian,MuslimWorldLeague:CalculationMethod.MuslimWorldLeague,UmmAlQura:CalculationMethod.UmmAlQura,Karachi:CalculationMethod.Karachi,NorthAmerica:CalculationMethod.NorthAmerica};return(methods[settings.method]||CalculationMethod.Egyptian)()}
function calculatePrayers(){try{times=new PrayerTimes(new Coordinates(Number(settings.latitude),Number(settings.longitude)),new Date(),params());renderPrayers();updateCountdown(new Date())}catch(e){$("prayer-list").textContent="تعذّر حساب المواقيت. راجع الإحداثيات في الإعدادات."}}
function renderPrayers(){const now=new Date();const upcoming=prayerNames.filter(([k])=>k!=="Sunrise"&&times[k.toLowerCase()]>now);const next=upcoming.length?upcoming[0][0]:"Fajr";$("prayer-list").innerHTML=prayerNames.map(([key,name,symbol])=>'<div class="prayer-item '+(key===next?"active":"")+'"><div class="prayer-symbol">'+symbol+'</div><div class="prayer-name">'+name+'</div><div class="prayer-time">'+formatTime(times[key.toLowerCase()])+'</div></div>').join("")}
function updateCountdown(now){if(!times)return;let key=prayerNames.filter(([k])=>k!=="Sunrise").find(([k])=>times[k.toLowerCase()]>now)?.[0];let target=key?times[key.toLowerCase()]:null;if(!target){const tomorrow=new Date(now);tomorrow.setDate(tomorrow.getDate()+1);target=new PrayerTimes(new Coordinates(+settings.latitude,+settings.longitude),tomorrow,params()).fajr;key="Fajr"}const sec=Math.max(0,Math.floor((target-now)/1000));let raw=[Math.floor(sec/3600),Math.floor(sec%3600/60),sec%60].map(v=>String(v).padStart(2,"0")).join(":");if(settings.arabicDigits)raw=raw.replace(/\d/g,d=>"٠١٢٣٤٥٦٧٨٩"[+d]);$("countdown").textContent=raw;$("next-prayer-name").textContent=prayerNames.find(p=>p[0]===key)?.[1]||"الفجر";$("next-prayer-time").textContent="موعدها "+formatTime(target)}
$("settings-button").addEventListener("click",()=>$("settings-modal").classList.remove("hidden"));$("close-settings").addEventListener("click",()=>$("settings-modal").classList.add("hidden"));
$("save-settings").addEventListener("click",()=>{const lat=+$("latitude").value,lon=+$("longitude").value;if(!Number.isFinite(lat)||lat< -90||lat>90||!Number.isFinite(lon)||lon< -180||lon>180){alert("راجع خط العرض والطول.");return}settings={city:$("city").value.trim()||"مدينتي",latitude:lat,longitude:lon,method:$("method").value,arabicDigits:$("use-arabic-digits").checked,theme:$("theme-choice").value,clockFormat:$("clock-format").value};document.body.dataset.theme=settings.theme;localStorage.setItem("settings",JSON.stringify(settings));$("location-label").textContent=settings.city+" — مواقيت محلية";$("settings-modal").classList.add("hidden");calculatePrayers();tickClock()});
$("save-note").addEventListener("click",()=>{localStorage.setItem("daily-note",$("note").value);$("note-feedback").textContent="اتحفظت الملاحظة على الجهاز ✓"});$("note").value=localStorage.getItem("daily-note")||"";loadSettings();calculatePrayers();tickClock();setInterval(tickClock,1000);setInterval(calculatePrayers,60000);
const startupToggle=$("launch-at-login");
const startupFeedback=$("startup-feedback");
if(startupToggle&&window.desktopApp){
  window.desktopApp.getStartupSetting().then(enabled=>{startupToggle.checked=Boolean(enabled)}).catch(()=>{});
  startupToggle.addEventListener("change",async()=>{
    startupToggle.disabled=true;
    try{
      const result=await window.desktopApp.setStartupSetting(startupToggle.checked);
      if(result&&result.ok){startupFeedback.textContent=startupToggle.checked?"هيفتح تلقائيًا مع دخول ويندوز ✓":"تم إيقاف التشغيل التلقائي ✓"}
      else{startupToggle.checked=false;startupFeedback.textContent=result?.message||"تعذّر تغيير إعداد التشغيل التلقائي."}
    }catch{startupFeedback.textContent="تعذّر تغيير إعداد التشغيل التلقائي."}
    finally{startupToggle.disabled=false}
  });
}

function updateTaskbarClock(){
  const now=new Date();
  const time=$("taskbar-time"),date=$("taskbar-date");
  if(time)time.textContent=new Intl.DateTimeFormat("ar-EG",{hour:"2-digit",minute:"2-digit",hour12:true}).format(now);
  if(date)date.textContent=new Intl.DateTimeFormat("ar-EG",{weekday:"short",day:"numeric",month:"short"}).format(now);
}
$("shortcut-prayers")?.addEventListener("click",()=> $("prayer-list")?.closest(".prayer-panel")?.scrollIntoView({behavior:"smooth",block:"center"}));
$("shortcut-notes")?.addEventListener("click",()=>{ $("note")?.focus(); $("note")?.scrollIntoView({behavior:"smooth",block:"center"}); });
$("shortcut-settings")?.addEventListener("click",()=> $("settings-modal")?.classList.remove("hidden"));
$("start-button")?.addEventListener("click",()=> $("settings-modal")?.classList.toggle("hidden"));
updateTaskbarClock();
setInterval(updateTaskbarClock,1000);

$("shortcut-quran")?.addEventListener("click",()=>{ if(window.desktopApp?.openQuran) window.desktopApp.openQuran(); else window.open("quran.html","_blank"); });
