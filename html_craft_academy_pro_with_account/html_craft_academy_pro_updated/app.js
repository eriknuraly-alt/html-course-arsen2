(() => {
  const STORE = 'htmlCraftAcademyProgress_v1';
  const LESSONS = [
    ['theory.html','Основы HTML'],['structure.html','Структура документа'],['text.html','Текст и семантика'],
    ['lists.html','Списки и таблицы'],['media.html','Ссылки и мультимедиа'],['forms.html','Формы'],['advanced.html','Продвинутый HTML']
  ];
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } };
  const write = data => { try { localStorage.setItem(STORE, JSON.stringify(data)); } catch { /* storage may be unavailable */ } };
  let progress = read();
  const page = location.pathname.split('/').pop() || 'index.html';

  document.addEventListener('DOMContentLoaded', () => {
    const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#main-nav');
    if(toggle&&nav) toggle.addEventListener('click',()=>{const open=nav.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open));});

    // Restore quiz selections and results, then save each completed attempt.
    document.querySelectorAll('.lesson-quiz').forEach(form => {
      const lesson = page;
      const saved = progress.quizzes?.[lesson];
      const grade = () => {
        const qs=[...form.querySelectorAll('.question')]; let score=0,answered=0;
        qs.forEach((q,qi)=>{
          const correct=Number(q.dataset.correct),selected=q.querySelector('input:checked'),feedback=q.querySelector('.feedback'),labels=[...q.querySelectorAll('.answer-option')];
          labels.forEach((label,i)=>{label.classList.remove('correct','wrong');if(i===correct)label.classList.add('correct');});
          if(selected){answered++;if(Number(selected.value)===correct)score++;else labels[Number(selected.value)].classList.add('wrong');}
          if(feedback){feedback.textContent=!selected?'Ответ не выбран. '+q.dataset.explanation:(Number(selected.value)===correct?'Верно! ':'Неверно. ')+q.dataset.explanation;feedback.className='feedback '+(selected&&Number(selected.value)===correct?'good':'bad');}
        });
        const pct=Math.round(score/qs.length*100), result=`${score} из ${qs.length} (${pct}%). Отвечено: ${answered} из ${qs.length}. `+(pct>=90?'Отлично! Тема усвоена.':pct>=70?'Хороший результат. Повторите отмеченные ошибки.':'Вернитесь к теории и пройдите тест ещё раз.');
        form.querySelector('.quiz-result').textContent='Результат: '+result;
        progress.quizzes={...(progress.quizzes||{}),[lesson]:{score,total:qs.length,pct,answers:qs.map(q=>q.querySelector('input:checked')?.value ?? null),date:new Date().toISOString()}};
        write(progress); renderDashboard();
      };
      if(saved){
        [...form.querySelectorAll('.question')].forEach((q,i)=>{const v=saved.answers?.[i];if(v!==null&&v!==undefined){const input=q.querySelector(`input[value="${v}"]`);if(input)input.checked=true;}});
        grade();
      }
      form.querySelector('[data-grade]')?.addEventListener('click',grade);
      form.addEventListener('reset',()=>setTimeout(()=>{form.querySelectorAll('.feedback').forEach(e=>{e.textContent='';e.className='feedback';});form.querySelectorAll('.answer-option').forEach(e=>e.classList.remove('correct','wrong'));form.querySelector('.quiz-result').textContent='';if(progress.quizzes){delete progress.quizzes[lesson];write(progress);renderDashboard();}},0));
    });

    // Keep the sandbox draft between visits.
    const editor=document.querySelector('#code-editor'),preview=document.querySelector('#code-preview');
    if(editor&&preview){
      const initial=editor.value,stored=progress.sandboxCode;
      if(typeof stored==='string')editor.value=stored;
      const run=()=>{preview.srcdoc=editor.value;progress.sandboxCode=editor.value;write(progress);};
      editor.addEventListener('input',()=>{progress.sandboxCode=editor.value;write(progress);});
      document.querySelector('#run-code')?.addEventListener('click',run);
      document.querySelector('#reset-code')?.addEventListener('click',()=>{editor.value=initial;run();});
      document.querySelector('#download-code')?.addEventListener('click',()=>{const blob=new Blob([editor.value],{type:'text/html;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='my-html-page.html';a.click();URL.revokeObjectURL(url);});run();
    }

    // Persist final-project checklist.
    const checklist=document.querySelector('#project-checklist');
    if(checklist){
      const boxes=[...checklist.querySelectorAll('input[type=checkbox]')],score=document.querySelector('#project-score'),bar=document.querySelector('#project-score-bar'),feedback=document.querySelector('#project-feedback');
      const checked=progress.projectChecks||[];
      boxes.forEach((b,i)=>b.checked=checked.includes(i));
      const update=()=>{const total=boxes.reduce((s,b)=>s+(b.checked?Number(b.dataset.points):0),0);score.textContent=`${total} / 100`;bar.style.width=total+'%';feedback.textContent=total===100?'Все критерии отмечены. Проверьте проект в браузере перед сдачей.':total>=70?'Хороший прогресс. Завершите оставшиеся критерии.':total?'Продолжайте работу по контрольному списку.':'Отметьте выполненные критерии для расчёта предварительной оценки.';progress.projectChecks=boxes.map((b,i)=>b.checked?i:null).filter(i=>i!==null);progress.projectScore=total;write(progress);};
      boxes.forEach(b=>b.addEventListener('change',update));update();
    }
    initAccount();
    renderDashboard();
  });

  function initAccount(){
    const form=document.querySelector('#profile-form');
    const profile=progress.profile||{};
    const name=document.querySelector('#profile-name'),group=document.querySelector('#profile-group'),goal=document.querySelector('#profile-goal');
    if(name){name.value=profile.name||'';group.value=profile.group||'';goal.value=profile.goal||'';}
    const avatar=document.querySelector('#profile-avatar');
    const updateAvatar=()=>{if(avatar)avatar.textContent=(name?.value||profile.name||'У').trim().charAt(0).toUpperCase()||'У';};
    updateAvatar(); name?.addEventListener('input',updateAvatar);
    form?.addEventListener('submit',e=>{e.preventDefault();progress.profile={name:name.value.trim(),group:group.value.trim(),goal:goal.value.trim()};write(progress);const status=document.querySelector('#profile-status');if(status)status.textContent='Профиль сохранён';updateAvatar();});
    const stats=document.querySelector('#account-stats'),list=document.querySelector('#account-lessons');
    if(stats&&list){const quizzes=progress.quizzes||{},done=LESSONS.filter(([file])=>quizzes[file]).length,avg=done?Math.round(LESSONS.reduce((sum,[file])=>sum+(quizzes[file]?.pct||0),0)/done):0;
      stats.innerHTML=`<div class="account-stat"><strong>${done}/7</strong><span>пройдено тестов</span></div><div class="account-stat"><strong>${avg}%</strong><span>средний результат</span></div><div class="account-stat"><strong>${progress.projectScore||0}/100</strong><span>балл проекта</span></div><div class="account-stat"><strong>${Math.round(done/7*100)}%</strong><span>прогресс курса</span></div>`;
      list.innerHTML=LESSONS.map(([file,label],i)=>{const q=quizzes[file];return `<a href="${file}#quiz"><span>${i+1}. ${label}</span><b>${q?`${q.score}/${q.total} · ${q.pct}%`:'Не пройден'}</b></a>`;}).join('');
    }
  }

  function renderDashboard(){
    const host=document.querySelector('#learning-progress');if(!host)return;
    const quizzes=progress.quizzes||{},done=LESSONS.filter(([file])=>quizzes[file]).length,avg=done?Math.round(LESSONS.reduce((s,[file])=>s+(quizzes[file]?.pct||0),0)/done):0;
    host.innerHTML=`<div class="progress-overview"><div><strong>${done}/7</strong><span>уроков с результатом</span></div><div><strong>${avg}%</strong><span>средний балл</span></div><div><strong>${progress.projectScore||0}/100</strong><span>проект</span></div></div><div class="progress-track"><span style="width:${done/7*100}%"></span></div><div class="progress-lessons">${LESSONS.map(([file,name],i)=>{const q=quizzes[file];return `<a href="${file}#quiz"><span>${String(i+1).padStart(2,'0')} · ${name}</span><b>${q?`${q.score}/${q.total} · ${q.pct}%`:'Не пройден'}</b></a>`;}).join('')}</div><p class="storage-note">Прогресс автоматически сохраняется в этом браузере на этом устройстве.</p>`;
  }
})();
