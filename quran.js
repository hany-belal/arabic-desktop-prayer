const $=id=>document.getElementById(id);
const surahs=["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];
let current=1, ayahs=[], audioAyahs=[], playingIndex=-1, playingAll=false;
const audio=$("audio");
surahs.forEach((name,i)=>{const o=document.createElement("option");o.value=String(i+1);o.textContent=(i+1)+" — "+name;$("surah-select").appendChild(o)});
function status(t){$("status").textContent=t}
async function loadSurah(num){
 current=Math.min(114,Math.max(1,Number(num)||1));$("surah-select").value=String(current);$("ayahs").textContent="";$("basmala").textContent="";status("جارٍ تحميل سورة "+surahs[current-1]+"...");
 try{
  const [textRes,audioRes]=await Promise.all([
   fetch("https://api.alquran.cloud/v1/surah/"+current+"/quran-uthmani"),
   fetch("https://api.alquran.cloud/v1/surah/"+current+"/ar.alafasy")
  ]);
  if(!textRes.ok||!audioRes.ok)throw new Error("تعذر الاتصال بمصدر القرآن");
  const textJson=await textRes.json(),audioJson=await audioRes.json();
  if(textJson.code!==200||audioJson.code!==200)throw new Error("البيانات غير متاحة الآن");
  ayahs=textJson.data.ayahs;audioAyahs=audioJson.data.ayahs;playingIndex=-1;playingAll=false;
  $("surah-title").textContent="سورة "+surahs[current-1];
  if(current!==1&&current!==9)$("basmala").textContent="بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
  const frag=document.createDocumentFragment();
  ayahs.forEach((a,i)=>{const span=document.createElement("span");span.className="ayah";span.dataset.index=String(i);span.textContent=a.text+" ";const n=document.createElement("span");n.className="ayah-number";n.textContent=String(a.numberInSurah);span.appendChild(n);span.addEventListener("click",()=>playAyah(i,false));frag.appendChild(span)});
  $("ayahs").appendChild(frag);status="";$("playing").textContent="سورة "+surahs[current-1]+" — "+ayahs.length+" آية";
 }catch(e){status="تعذّر تحميل القرآن. تأكد من اتصال الإنترنت ثم اضغط إعادة تحميل."; $("ayahs").textContent="";}
}
function highlight(i){document.querySelectorAll(".ayah.active").forEach(el=>el.classList.remove("active"));const el=document.querySelector('.ayah[data-index="'+i+'"]');if(el){el.classList.add("active");el.scrollIntoView({block:"nearest",behavior:"smooth"})}}
function playAyah(i,wholeSurah){if(i<0||i>=audioAyahs.length)return;playingIndex=i;playingAll=wholeSurah;highlight(i);const a=audioAyahs[i];audio.src=a.audio;audio.play().then(()=>{$("playing").textContent="سورة "+surahs[current-1]+" — الآية "+(i+1)}).catch(()=>{$("playing").textContent="اضغط تشغيل من مشغل الصوت للسماح بالتلاوة."})}
audio.addEventListener("ended",()=>{if(playingAll&&playingIndex+1<audioAyahs.length)playAyah(playingIndex+1,true);else if(playingAll){playingAll=false;$("playing").textContent="انتهت سورة "+surahs[current-1]}});
$("surah-select").addEventListener("change",e=>loadSurah(e.target.value));
$("prev-surah").addEventListener("click",()=>loadSurah(current-1<1?114:current-1));
$("next-surah").addEventListener("click",()=>loadSurah(current+1>114?1:current+1));
$("reload").addEventListener("click",()=>loadSurah(current));
$("play-surah").addEventListener("click",()=>playAyah(0,true));
$("pause-audio").addEventListener("click",()=>audio.pause());
$("stop-audio").addEventListener("click",()=>{audio.pause();audio.currentTime=0;playingAll=false});
$("font-size").addEventListener("input",e=>$("ayahs").style.fontSize=e.target.value+"px");
loadSurah(1);
