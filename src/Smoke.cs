using System;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

internal sealed partial class Studio
{
    private async Task SmokeTest(CoreWebView2 web)
    {
        async Task Check(string expr)
        {
            for(int i=0;i<120;i++)
            {
                if(await web.ExecuteScriptAsync(expr)=="true") return;
                await Task.Delay(50);
            }
            var state=await web.ExecuteScriptAsync("JSON.stringify([document.querySelector('#title').textContent,document.querySelector('#dialog').open,document.querySelector('#content').innerText,document.querySelector('#feedback').textContent])");
            throw new Exception("Check failed: "+expr+" "+state);
        }
        async Task Run(string script)
        {
            string result=await web.ExecuteScriptAsync("(()=>{try{"+script+";return true}catch(e){return String(e)}})()");
            if(result!="true") throw new Exception(script+" => "+result);
        }
        await Check("document.title==='Keylith' && document.getElementById('title').textContent.length>0");
        await Check("document.documentElement.lang==='en' && document.getElementById('openLabel').textContent==='Open MIDI' && document.getElementById('trainer').innerText.trim()==='Rhythm'");
        using(var englishPicker=CreatePicker())
            if(englishPicker.Title!="Open MIDI")throw new Exception("Default language");
        await Task.Delay(300);
        async Task Preview(string file, int delay=350)
        {
            if(Environment.GetEnvironmentVariable("KEYLITH_PREVIEW")!="1")return;
            await Task.Delay(delay);
            var folder=Directory.CreateDirectory(Path.Combine("docs","screenshots"));
            using var png=File.Create(Path.Combine(folder.FullName,file));
            await web.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,png);
        }
        await Preview("preview.png",0);
        await Run("window.el=id=>document.getElementById(id);el('learn').click(); el('lesson3').click()");
        await Check("document.querySelectorAll('.sigCard svg').length===30 && document.fonts.check('40px Bravura')");
        await Preview("signatures.png");
        await Run("document.querySelector('[data-sign=\"-1\"][data-minor=\"0\"]').click()");
        await Check("el('lessonKey').value==='-1' && document.querySelectorAll('.marked').length===8");
        await Preview("scale.png");
        await Run("el('volume').value=0;el('volume').oninput();el('listen').click();el('lesson1').click();el('chordSize').value='4';el('chordSize').dispatchEvent(new Event('change'));el('voicing').value='1';el('voicing').dispatchEvent(new Event('change'));document.querySelectorAll('[data-degree]')[4].click()");
        await Check("document.querySelector('.lessonInfo').textContent.includes('C7/E') && document.querySelectorAll('.marked').length===4");
        await Run("el('lessonClef').value='1';el('lessonClef').dispatchEvent(new Event('change'));el('naming').value='pl';el('naming').dispatchEvent(new Event('change'))");
        await Preview("chord.png");
        await Run("el('lesson2').click();document.querySelector('[data-key=\"'+document.querySelector('[data-sound]').dataset.sound+'\"]').click()");
        await Check("!el('advance').disabled && el('quizResult').textContent.includes('1/1')");
        await Run("el('advance').click();el('reveal').click();el('close').click()");
        await Run(@"window.el=id=>document.getElementById(id);
          window.sizes=()=>['screen','full','play','left','right','trainer','practice','metro','loop','settings','learn','import','export','home','end','back','forward','speaker','speed'].map(id=>{
            const r=el(id).getBoundingClientRect();
            return [id,r.width,r.height,r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight]
          });
          window.initial=JSON.stringify(sizes()); el('screen').click()");
        await Check("el('screen').getAttribute('aria-pressed')==='true'");
        await Check("el('scene').getContext('2d').getImageData(5,el('scene').height-12,1,1).data[3]>0 && el('scene').getContext('2d').getImageData(el('scene').width-5,el('scene').height-12,1,1).data[3]>0");
        await Check("Math.abs(document.body.clientWidth-document.body.clientHeight*16/9)<1.5 && Math.abs(document.body.clientWidth-Math.min(innerWidth,innerHeight*16/9))<1.5 && Math.abs(document.body.getBoundingClientRect().left*2+document.body.clientWidth-innerWidth)<2");
        await Preview("fullscreen.png");
        await Run("el('settings').click(); el('fit169').checked=false; el('apply').click()");
        await Check("document.body.clientWidth===innerWidth && document.body.clientHeight===innerHeight");
        await Run("el('settings').click(); el('fit169').checked=true; el('apply').click()");
        await Check("Math.abs(document.body.clientWidth-document.body.clientHeight*16/9)<1.5");
        if(Bounds!=Screen.FromControl(this).Bounds) throw new Exception("Fullscreen bounds");
        await Check("JSON.stringify(sizes())===initial && sizes().every(r=>r[3]&&r[1]>0)");
        await Run("document.dispatchEvent(new KeyboardEvent('keydown',{key:'F11'}))");
        await Check("el('screen').getAttribute('aria-pressed')==='false'");
        WindowState=FormWindowState.Normal;
        Size=new System.Drawing.Size(850,610);
        await Task.Delay(300);
        await Check("sizes().every(r=>r[3]&&r[1]>0)");
        await Run("window.initial=JSON.stringify(sizes()); el('screen').click()");
        await Check("el('screen').getAttribute('aria-pressed')==='true' && JSON.stringify(sizes())===initial");
        await Run("el('screen').click()");
        await Check("el('screen').getAttribute('aria-pressed')==='false'");
        await Run("el('midi').click()");
        await Check("!!el('disconnect')");
        await Run("el('disconnect').click()");
        await Run("el('settings').click(); el('language').value='pl'; el('dark').checked=true; el('apply').click();el('score').click();");
        await Check("el('stats').textContent.trim()==='Postępy' && el('score').classList.contains('active')");
        using var picker=CreatePicker();
        if(picker.Filter!="MIDI (*.mid, *.midi)|*.mid;*.midi")throw new Exception("MIDI filter");
        byte[] midi={77,84,104,100,0,0,0,6,0,0,0,1,0,96,77,84,114,107,0,0,0,12,0,144,60,90,96,128,60,0,0,255,47,0};
        SendSelection(new[]{SelectedFile("Test.midi",()=>new MemoryStream(midi))});
        await Check("!!el('midiConvert') && !el('midiConvert').disabled");
        await Run("document.querySelector('.midiRow select').value='0';document.querySelector('.midiRow select').onchange();el('midiConvert').click()");
        await Check("el('title').textContent==='Test' && el('right').disabled");
        await Run(@"el('volume').value=0;el('volume').oninput();el('practice').click();
          for(const key of ['s','a'])for(const event of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(event,{key,bubbles:true}));
          el('stats').click()");
        await Check("el('content').textContent.includes('50%')");
        await Run("el('close').click();el('roll').click();el('speed').click();document.querySelector('[data-rate=\"75\"]').click();el('loop').click();el('increment').value='5';el('setLoop').click(); el('play').click()");
        await Check("el('speedVal').textContent==='80%'");
        await Run("el('play').click();el('settings').click();el('countIn').checked=true;el('apply').click();el('play').click()");
        await Check("!el('waitMsg').hidden");
        await Run(@"el('play').click();el('practice').click()");
        web.PostWebMessageAsJson("{\"midiPorts\":[\"Test keyboard\"]}");
        await Check("!!el('dev0')");
        await Run("el('dev0').click()");
        web.PostWebMessageAsJson("{\"midi\":6569104}");
        web.PostWebMessageAsJson("{\"midi\":15488}");
        await Check("el('waitMsg').hidden && JSON.parse(localStorage['keylith.progress'])[JSON.parse(localStorage['keylith.songs'])[0].id][0].correct===1");
        await Run("el('stats').click(); document.querySelector('[data-bar]').click()");
        await Check("el('practice').getAttribute('aria-pressed')==='true' && !el('waitMsg').hidden");
        await Run("el('practice').click();el('trainer').click();el('tolerance').value='160';el('beginTraining').click()");
        await Check("!el('feedback').hidden && el('trainer').classList.contains('active')");
        await Check("!!el('retry') && !!document.querySelector('[data-bar]') && el('content').innerText.includes('Pominięte')");
        await Run("document.querySelector('[data-bar]').click()");
        await Check("!el('feedback').hidden && el('waitMsg').hidden");
        await Run("document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'a',bubbles:true}))");
        await Check("!!el('retry') && el('content').querySelector('.summary b').textContent==='100%'");
        await Run("el('close').click(); el('stats').click()");
        await Check("document.querySelectorAll('.summary').length===2");
        await Run("el('close').click();el('settings').click();el('language').value='en';el('apply').click();document.querySelector('#list button').click();el('trainer').click();el('student').value='right';el('student').onchange()");
        await Check("!el('accompany').closest('.row').hidden");
        await Preview("trainer.png",250);
        await Run("el('beginTraining').click()");
        await Check("el('left').getAttribute('aria-pressed')==='false' && el('trainer').classList.contains('active')");
        await Run("el('trainer').click()");
        await Check("el('left').getAttribute('aria-pressed')==='true' && el('feedback').hidden");
        await Run("el('learn').click(); el('saveLesson').click(); el('score').click()");
        await Check("el('title').textContent.includes('F major') && JSON.parse(localStorage['keylith.songs']).some(s=>s.keySignature?.fifths===-1 && s.notes.length===15)");
        Size=new System.Drawing.Size(1366,850);
        await Run(@"window.pick=(id,val)=>{const s=el(id);s.value=val;s.dispatchEvent(new Event('change'))};
          el('learn').click();pick('lessonMode',2);pick('lessonKey',0);pick('lessonClef',0);pick('naming','en')");
        await Check("document.querySelectorAll('.alteration').length===1 && document.querySelectorAll('.pitchLabel')[6].textContent==='G♯5'");
        await Run("el('lesson1').click(); pick('chordSize',4);document.querySelectorAll('[data-degree]')[6].click()");
        await Check("document.querySelector('.lessonInfo').textContent.includes('G♯°7')");
        await Run("pick('lessonMode',3);document.querySelectorAll('[data-degree]')[6].click()");
        await Check("document.querySelector('.lessonInfo').textContent.includes('G♯ø7')");
        await Run("el('goingDown').click()");
        await Check("document.querySelector('.lessonInfo').textContent.includes('G7')");
        await Run("el('lesson0').click();el('goingUp').click();pick('lessonKey',7)");
        await Check("document.querySelectorAll('.alteration').length===2 && document.querySelectorAll('.pitchLabel')[6].textContent==='G♯♯5'");
        await Preview("melodic.png");
        await Run("pick('lessonKey',0);el('lesson4').click();document.querySelectorAll('[data-cadence]')[1].click()");
        await Check("document.querySelectorAll('.minorCard').length===3 && document.querySelectorAll('.raised').length===3");
        await Preview("compare.png");
        await Run("el('lesson5').click();el('earSlow').click();document.querySelector('[data-guess]').click()");
        await Check("el('earResult').textContent.length>0 && document.querySelectorAll('.rightGuess').length===1 && !el('earNext').disabled");
        await Run("el('earNext').click();el('lesson0').click();el('saveLesson').click()");
        await Check("JSON.parse(localStorage['keylith.songs']).some(s=>s.keySignature?.lessonForm==='melodic' && s.notes[6][0]-s.notes[8][0]===1)");
        await Run(@"el('learn').click(); el('lesson6').click();pick('lessonMode',0);pick('lessonKey',0);pick('lessonClef',0);pick('naming','en');
          window.playBlue=()=>[...document.querySelectorAll('#readingRoot [data-key]')].find(k=>k.dataset.key===document.querySelector('#readingStaff .readingNow').dataset.sound).click()");
        await Check("document.querySelectorAll('.courseCard').length===6 && document.querySelectorAll('[data-course-key]').length===15");
        await Preview("course.png");
        await Run("el('continueCourse').click();el('readHint').click();el('readReveal').click()");
        await Check("!!document.querySelector('#readingRoot .marked') && el('readStatus').className==='hint'");
        int pitch=int.Parse(await web.ExecuteScriptAsync("Number(document.querySelector('#readingStaff .readingNow').dataset.sound)"));
        web.PostWebMessageAsJson("{\"midi\":"+(144+pitch*256+100*65536)+"}");
        web.PostWebMessageAsJson("{\"midi\":"+(128+pitch*256)+"}");
        await Check("el('courseMeter').value===1");
        await Run("el('readingBack').click();pick('lessonClef',1);pick('lessonClef',0);el('continueCourse').click()");
        await Check("el('courseMeter').value===1");
        await Run("for(let i=0;i<5;i++)playBlue()");
        await Check("document.querySelector('.courseResult b').textContent==='83%'");
        await Run("el('readingBack').click();pick('lessonKey',1);document.querySelectorAll('.courseCard')[5].click()");
        await Check("document.querySelectorAll('#readingStaff [data-sound]').length===8");
        await Preview("reading.png");
        await Run("for(let i=0;i<24;i++)playBlue()");
        await Check("document.querySelector('.courseResult b').textContent==='100%'");
        await Run("el('keepStudy').click()");
        await Check("JSON.parse(localStorage['keylith.songs']).some(s=>s.keySignature?.fifths===1 && s.notes.length===24)");
        await Run(@"el('settings').click(); el('language').value='pl'; el('apply').click();
          el('learn').click();el('lesson6').click();pick('lessonMode',3);pick('lessonKey',-3);pick('lessonClef',1);pick('naming','pl');
          el('continueCourse').click()");
        await Check("el('lesson6').textContent==='Kurs czytania nut' && document.querySelectorAll('.starterKey').length===3");
        await Preview("first-lesson.png");
        await Run("el('readingBack').click();document.querySelectorAll('.courseCard')[5].click()");
        await Check("document.querySelectorAll('#readingStaff .readingNow').length===1 && el('courseName').textContent.includes('c-moll')");
        await Preview("reading-pl.png");
        await Run("localStorage.clear()");

    }
}

