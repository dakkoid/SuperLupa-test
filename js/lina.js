export async function createLina(){
 const source=await (await fetch(new URL('../lina.svg',import.meta.url))).text()
 const svg=new DOMParser().parseFromString(source,'image/svg+xml').documentElement
 const part=id=>svg.querySelector('#'+id)
 const move=(id,attr)=>part(id).setAttribute('transform',attr)
 function pose(t,v=0){
  const sin=Math.sin, bounce=2*sin(t*3)-2*v
  move('body','translate(0 '+bounce+')')
  move('head','translate(0 '+bounce+') rotate('+(3*sin(t*2)+v*2)+' 164 216)')
  move('armRight','rotate('+(6+9*sin(t*3)+5*v)+' 213 263)')
  move('armLeft','rotate('+(4*sin(t*3.2))+' 110 253)')
  move('brows','translate(0 '+(-3*v)+')')
  const blink=Math.max(.055,Math.min(1,Math.abs(t%3.4-2.6)*10,Math.abs(t%7-1.2)*12))
  move('eyes','translate(0 166) scale(1 '+blink+') translate(0 -166)')
  const w=13-4*v,top=216-32*v,bottom=216+10*v
  part('mouth').setAttribute('d','M'+(164-w)+' 202 Q164 '+top+' '+(164+w)+' 202 Q164 '+bottom+' '+(164-w)+' 202Z')
  part('tongue').setAttribute('opacity',v>.52?'1':'0')
  part('tongue').setAttribute('cy',206+5*v)
 }
 return {svg,pose}
}
