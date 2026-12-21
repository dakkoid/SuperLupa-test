import {createLina} from './lina.js?v=botany'
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const video=$('video'), panel=$('aside'), voice=new Audio(), scope=$('#scope')
let level=0, actor, tips, current=0, frame
const guideReady=Promise.all([createLina(),fetch('media/tips.json?v=sketch').then(r=>r.json())]).then(([a,t])=>{
 actor=a;tips=t;$('.actor').append(actor.svg)
})
function draw(){
 if(panel.hidden||!actor)return
 const t=voice.currentTime
 const v=voice.paused?0:Math.min(1,1.5*(tips[current][1][Math.floor(30*t)]||0))
 actor.pose(performance.now()/1000,v)
 frame=requestAnimationFrame(draw)
}
function closeGuide(){
 panel.hidden=true; voice.pause();cancelAnimationFrame(frame)
}
function speak(i){
 video?.pause()
 closeGuide()
 current=i;voice.src='media/tip'+i+'.mp3?v=sketch'
 panel.hidden=false
 $('aside p').textContent='…'
 voice.play().catch(()=>$('#repeat').textContent='Послушать')
 guideReady.then(()=>{
  $('aside p').textContent=tips[current][0]
  cancelAnimationFrame(frame);draw()
 })
}
voice.onpause=()=>$('#repeat').textContent='Продолжить'
voice.onended=()=>$('#repeat').textContent='Повторить'
voice.onplay=()=>$('#repeat').textContent='Пауза'
$('#repeat').onclick=()=>voice.paused?voice.play():voice.pause()
$('.close').onclick=closeGuide
$('.guide').onclick=()=>panel.hidden?speak(0):closeGuide()
$('.menu').onclick=()=>$('.menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'))
function closeNav(){$('nav').classList.remove('open');$('.menu').setAttribute('aria-expanded','false')}
$('nav').onclick=closeNav
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeNav();closeGuide()}})
if(scope){
 const zoom=all('.controls button')
 const entries=[
 ['Контур листа','Найдите главную жилку. Она тянется от черешка к верхушке.'],
 ['Ветвление','Проследите, как боковые жилки расходятся от главной.'],
 ['Ареолы','Посмотрите на участки, замкнутые между мелкими жилками.'],
 ['Клетки','Внутри сетки жилок виден мелкий рисунок ткани листа.']]
 function select(i){
  if(i!==level)closeGuide()
  level=i;zoom.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $('.observation strong').textContent=zoom[i].textContent+' · '+entries[i][0]
  $('.observation p').textContent=entries[i][1]
 }
 select(0)
 $('[data-tip]').onclick=()=>speak(level+1)
 async function init(){
  let model
  try{const {mountLoupe}=await import('./loupe3d.js?v=lina')
   model=await mountLoupe(scope,{onLevel:select})
  }catch(e){console.error(e)}
  if(!model){
   scope.classList.add('no-webgl')
   $('.loading').textContent='Для 3D нужен WebGL 2'
   $('.controls').hidden=$('#snap').hidden=true
   return
  }
  zoom.forEach((b,i)=>b.onclick=()=>model.setLevel(i))
  const snap=$('#snap')
  snap.disabled=false
  snap.onclick=()=>{
   model.render()
   const url=$('canvas').toDataURL('image/jpeg',.95)
   const a=document.createElement('a'),img=new Image()
   img.src=url;img.alt='Сохранить снимок '+zoom[level].textContent
   a.href=url;a.download='Luma-'+[2,5,10,20][level]+'x-'+Date.now()+'.jpg';a.append(img)
   const album=$('#album');album.prepend(a)
   if(album.children.length>4)album.lastChild.remove()
   a.click()
  }
 }
 const observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){observer.disconnect();init()}},{rootMargin:'600px'})
 observer.observe(scope)
}
if(video){
 const marks=all('[data-at]')
 const start=time=>{closeGuide();const seek=()=>{video.currentTime=time};if(video.readyState)seek();else video.onloadedmetadata=seek;video.play().catch(()=>$('.start').hidden=false)}
 $('.start').onclick=()=>start(0)
 marks.forEach(b=>b.onclick=()=>{
  start(+b.dataset.at)
  if(innerWidth<=800)video.scrollIntoView({block:'center'})
 })
 video.onplay=()=>{closeGuide();$('.start').hidden=true}
 video.onended=()=>$('.start').hidden=false
 video.ontimeupdate=()=>marks.forEach((b,i)=>b.classList.toggle('active',video.currentTime>=+b.dataset.at&&(!marks[i+1]||video.currentTime<+marks[i+1].dataset.at)))
 $('.compare input').oninput=e=>$('.compare').style.setProperty('--x',e.target.value+'%')
}
