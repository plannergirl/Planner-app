// Planner PWA core script (simple but extendable)
const defaultShop = [
  { id:'devilcore', name:'Devilcore Cover', cost:50 },
  { id:'wendigo', name:'Wendigo Sticker Pack', cost:30 },
  { id:'gothic', name:'Gothic Frames', cost:20 }
]

function $(sel){return document.querySelector(sel)}
function $all(sel){return Array.from(document.querySelectorAll(sel))}

// state
let coins = Number(localStorage.getItem('planner_coins')||0)
let habits = JSON.parse(localStorage.getItem('planner_habits')||'[]')
let moods = JSON.parse(localStorage.getItem('planner_moods')||'[]')
let journals = JSON.parse(localStorage.getItem('planner_journals')||'[]')
let reminders = JSON.parse(localStorage.getItem('planner_reminders')||'[]')

// init
document.getElementById('coinDisplay').innerText = 'Coins: '+coins

function saveAll(){ localStorage.setItem('planner_coins',coins); localStorage.setItem('planner_habits',JSON.stringify(habits)); localStorage.setItem('planner_moods',JSON.stringify(moods)); localStorage.setItem('planner_journals',JSON.stringify(journals)); localStorage.setItem('planner_reminders',JSON.stringify(reminders)) }

// tabs
$all('.tabbar button').forEach(b=>b.addEventListener('click', (e)=>{ showTab(e.target.dataset.tab) }))
function showTab(tab){
  $all('section.page').forEach(s=>s.classList.remove('active'))
  const el = document.getElementById(tab)
  el.classList.add('active')
  $all('.tabbar button').forEach(b=>b.classList.toggle('active', b.dataset.tab===tab))
}
// wire home buttons
document.getElementById('completeTaskBtn').addEventListener('click', ()=>{ coins+=5; document.getElementById('coinDisplay').innerText='Coins: '+coins; saveAll(); })
document.getElementById('openCardBtn').addEventListener('click', ()=>{ alert('Swipe animation placeholder — fake card used!') })

// Habits
function renderHabits(){ const ul = document.getElementById('habitList'); ul.innerHTML=''; habits.forEach((h,idx)=>{ const li=document.createElement('li'); li.className='card'; li.innerHTML=`<div><strong>${h.name}</strong></div><div class="row"><button onclick="completeHabit(${idx})">✓</button><button onclick="removeHabit(${idx})">Remove</button><button onclick="setHabitReminder(${idx})">Remind</button></div>`; ul.appendChild(li) }) }
function addHabit(){ const v=$('#habitInput').value.trim(); if(!v) return; habits.push({name:v,created:Date.now()}); $('#habitInput').value=''; renderHabits(); saveAll(); }
window.addHabit = addHabit
function completeHabit(i){ coins+=3; habits.splice(i,1); renderHabits(); document.getElementById('coinDisplay').innerText='Coins: '+coins; saveAll(); }
function removeHabit(i){ habits.splice(i,1); renderHabits(); saveAll(); }
function setHabitReminder(i){ const h=habits[i]; const t = prompt('Remind me at (HH:MM) — example 19:00'); if(!t) return; const [hh,mm]=t.split(':'); const now=new Date(); const when=new Date(now.getFullYear(),now.getMonth(),now.getDate(),Number(hh),Number(mm),0); if(when<now) when.setDate(when.getDate()+1); reminders.push({id:'r'+Date.now(),label:'Habit: '+h.name,time:when.getTime()}); saveAll(); scheduleReminders(); renderReminders(); alert('Reminder set for '+when.toLocaleString()) }

// Moods
function renderMoods(){ const ul=document.getElementById('moodList'); ul.innerHTML=''; moods.forEach(m=>{ const li=document.createElement('li'); li.className='card'; li.textContent = m; ul.appendChild(li) }) }
document.getElementById('logMoodBtn').addEventListener('click', ()=>{ const v=document.getElementById('moodSelect').value; moods.push(v); renderMoods(); saveAll(); })

// Journal
function renderJournals(){ const ul=document.getElementById('journalList'); ul.innerHTML=''; journals.forEach(j=>{ const li=document.createElement('li'); li.className='card'; li.innerHTML = `<div><small>${new Date(j.time).toLocaleString()}</small></div><div>${j.text}</div>`; ul.appendChild(li) }) }
document.getElementById('addJournalBtn').addEventListener('click', ()=>{ const v=document.getElementById('journalInput').value.trim(); if(!v) return; journals.unshift({text:v,time:Date.now()}); document.getElementById('journalInput').value=''; renderJournals(); saveAll(); })

// Shop
function renderShop(){ const grid=document.getElementById('shopGrid'); grid.innerHTML=''; defaultShop.forEach(it=>{ const d=document.createElement('div'); d.className='shop-item'; d.innerHTML=`<div><strong>${it.name}</strong></div><div>Cost: ${it.cost}</div><div class="row"><button onclick="buyItem('${it.id}',${it.cost})">Unlock</button></div>`; grid.appendChild(d) }) }
function buyItem(id,cost){ if(coins>=cost){ coins-=cost; alert('Unlocked '+id); document.getElementById('coinDisplay').innerText='Coins: '+coins; saveAll(); } else { alert('Not enough coins') } }

// Reminders (simple scheduling while app is open)
function requestNotificationPermission(){ if(!('Notification' in window)){ alert('Notifications not supported'); return } Notification.requestPermission().then(p=>{ if(p==='granted') alert('Notifications enabled — reminders will notify while app is open and if browser supports background notifications.'); else alert('Notifications denied') }) }
function scheduleReminders(){ // schedule upcoming reminders using setTimeout for those while the app is open
  // clear existing timers
  if(window._plannerTimers) window._plannerTimers.forEach(t=>clearTimeout(t))
  window._plannerTimers=[]
  const now = Date.now()
  reminders.forEach(r=>{ if(r.time>now){ const delay = r.time - now; const t = setTimeout(()=>{ showNotification(r.label); }, delay); window._plannerTimers.push(t) } })
}
function showNotification(text){ try{ if(Notification.permission==='granted'){ // try showTrigger if available (some browsers)
      const opts = { body:text, tag:'planner-reminder' }
      // show regular notification
      new Notification('Planner Reminder', opts)
    } else { console.log('No permission for notifications') } } catch(e){ console.error(e) } }

// manual reminder setter
document.getElementById('setReminderBtn').addEventListener('click', ()=>{
  const dt = document.getElementById('reminderTime').value
  const label = document.getElementById('reminderLabel').value || 'Planner Reminder'
  if(!dt){ alert('Choose date and time'); return }
  const when = new Date(dt).getTime()
  reminders.push({ id:'r'+Date.now(), label:label, time:when })
  saveAll(); renderReminders(); scheduleReminders(); alert('Reminder set: '+new Date(when).toLocaleString())
})

function renderReminders(){ const ul=document.getElementById('reminderList'); ul.innerHTML=''; reminders.forEach(r=>{ const li=document.createElement('li'); li.className='card'; li.innerHTML=`<div><strong>${r.label}</strong></div><div><small>${new Date(r.time).toLocaleString()}</small></div><div class="row"><button onclick="removeReminder('${r.id}')">Remove</button></div>`; ul.appendChild(li) }) }
function removeReminder(id){ reminders = reminders.filter(r=>r.id!==id); saveAll(); renderReminders(); scheduleReminders(); }

// initial render
renderHabits(); renderMoods(); renderJournals(); renderShop(); renderReminders(); scheduleReminders()

// wire add buttons
document.getElementById('addHabitBtn').addEventListener('click', addHabit)
// global helper to show tab
window.showTab = (t)=>{ showTab(t) }

// service worker registration
if('serviceWorker' in navigator){
  navigator.serviceWorker.register('/sw.js').then(()=>{ console.log('sw registered') }).catch(err=>console.warn(err))
}

// expose some for dev
window.requestNotificationPermission = requestNotificationPermission
