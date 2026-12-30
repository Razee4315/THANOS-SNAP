// Reproducible grain, orbital tracks and fragments, drawn at the device pixel ratio.
export function drawOrbit(canvas: HTMLCanvasElement, variant: 'eclipse' | 'daylight' | 'nebula') {
  const g = canvas.getContext('2d')
  if (!g) return
  const scale = Math.min(2, window.devicePixelRatio || 1)
  canvas.width = 560 * scale
  canvas.height = 440 * scale
  g.scale(scale, scale)
  let seed = 941
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const light = variant === 'daylight'
  const violet = variant === 'nebula'
  const dark = light ? '#44332b' : '#181621'
  const colors = violet ? ['#fffcff', '#e8daff', '#bfa6ff', '#8262dc', '#453477'] :
    light ? ['#fff5da', '#ffce84', '#fa9559', '#d95425', '#773929'] :
      ['#fffbd8', '#ffda89', '#ffad61', '#f87644', '#873d42']
  const ink = light ? '#68392a' : colors[1]
  const tau = 2 * Math.PI
  function star(x: number, y: number, r: number, alpha: number) {
    if (!g) return
    g.globalAlpha = alpha
    g.fillStyle = ink
    g.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = Math.PI * i / 4
      const length = i % 2 ? r / 4 : r
      g.lineTo(x + length * Math.cos(a), y + length * Math.sin(a))
    }
    g.fill()
  }
  for (let i = 0; i < 345; i++) {
    const x = random() * 560
    const y = random() * 440
    const size = random() * 1.7
    g.globalAlpha = random() * .7 * Math.min(1, x/90, (560-x)/80, y/70,(440-y)/70)
    g.fillStyle = ink
    g.fillRect(x, y, size, size)
  }
  g.translate(252, 221)
  const halo = g.createRadialGradient(12, 0, 90, 12, 0, 219)
  halo.addColorStop(0, colors[3])
  halo.addColorStop(1, colors[3] + '00')
  g.globalAlpha = light ? .18 : .26
  g.fillStyle = halo
  g.fillRect(-226, -220, 456, 440)
  g.rotate(-.32)
  const orbit = (w: number, h: number, start: number, end: number, alpha: number) => {
    g.beginPath()
    g.ellipse(0,0,w,h,0,start,end)
    g.strokeStyle = ink
    g.globalAlpha = alpha
    g.lineWidth = 1
    g.stroke()
  }
  orbit(245, 65, Math.PI, tau, .46)
  orbit(222, 60, Math.PI, tau, .28)
  g.setLineDash([2,5])
  orbit(171,171,.46,4.9,.35)
  g.setLineDash([])
  g.rotate(.32)
  const r = 129
  g.save()
  g.beginPath()
  g.arc(0,0,r,Math.PI*.5,Math.PI*1.5)
  g.closePath()
  g.clip()
  const sphere = g.createRadialGradient(16, -88, 6, 22, -68, 193)
  sphere.addColorStop(0,colors[0])
  sphere.addColorStop(.38,colors[2])
  sphere.addColorStop(.68,colors[3])
  sphere.addColorStop(.88,colors[4])
  sphere.addColorStop(1,dark)
  g.fillStyle = sphere
  g.globalAlpha = 1
  g.fillRect(-r,-r,2*r,2*r)
  for (let i=0; i<41000; i++) {
    const x=-r*random(), y=r*(random()*2-1)
    g.fillStyle = random() > .58 ? colors[0] : dark
    g.globalAlpha = random()*.44
    g.fillRect(x,y,random()*1.25,random()*1.7)
  }
  g.restore()
  for (let x=1; x<=r; x+=3) {
    for (let y=-r; y<=r; y+=3) {
      if (x*x+y*y>r*r) continue
      const spread = (x/r)**2.35
      const trail = random()**2 * spread
      const xx=x + trail*190 + (random()-.5)*x*.17
      const yy=y - trail*74 + (random()-.5)*x*.38
      const s=1+random()*3.6 + spread*random()*4
      const shade = Math.min(4,Math.max(0,Math.floor(1.9 + y/r*1.8 + (random()-.5)*3)))
      g.fillStyle=colors[shade]
      g.globalAlpha=Math.min(1,(1-spread*.72)*(.4+random())*Math.min(1,(304-xx)/52))
      if (random()<.07+spread*.17) continue
      g.fillRect(xx,yy,s,s)
    }
  }
  g.rotate(-.32)
  orbit(245,65,0,Math.PI,.84)
  orbit(222,60,0,Math.PI,.45)
  g.rotate(.32)
  star(-176, -88, 8,.95)
  star(113, -143, 6,.82)
  star(152, 104, 9,.9)
  star(-52, 168, 4,.96)
  g.globalAlpha=1
}
