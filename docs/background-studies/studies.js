// Preview-only study renderer. All geometry is original, procedural and decorative.
import { isDepthStudy, renderDepth } from './depth.js';
import { renderIsometric } from './isometric.js';
import { renderHorizon } from './horizon.js';
import { spaceStudies,isSpatialTravel,renderSpace } from './space.js';
export const studies = [
  { id: 'drift', name: 'Floating particles', detail: 'A layered field of drifting motes. Move the pointer to part the field.' },
  { id: 'blueprint', name: 'Living blueprint', detail: 'A precision lattice, registration crosses and a local elastic wave.' },
  { id: 'mesh', name: 'Packet mesh', detail: 'A sparse network carries moving packets along its links.' },
  { id: 'contour', name: 'Field contours', detail: 'Slow, offset isolines bend around the pointer like a field map.' },
  { id: 'vector', name: 'Vector currents', detail: 'Tiny directional strokes turn in an invisible flow field.' },
  { id: 'orbit', name: 'Orbital mechanics', detail: 'Offset trajectories and small bodies drift in three layers.' },
  { id: 'circuit', name: 'Circuit routing', detail: 'Orthogonal signal pathways carry short travelling highlights.' },
  { id: 'wave', name: 'Signal traces', detail: 'Oscilloscope-like waveform families stretch across the canvas.' },
  { id: 'lattice', name: 'Isometric space', detail: 'A perspective lattice recedes into the page. Nearby wireframe bays extend into depth as you move.' },
  { id: 'horizon', name: 'Horizon space', detail: 'Travel along a continuous perspective grid. Scroll to move forward and backward; move the pointer to gently look around.' },
  ...spaceStudies,
  { id: 'plates', name: 'Exploded drafting planes', detail: 'Technical sheets float apart with layered perspective and registration marks.' },
];

const TAU = Math.PI * 2;
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const wrap = (x, period) => ((x % period) + period) % period;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = x => (1 - clamp(x, 0, 1)) ** 2;

// Alpha is intentionally conservative: pattern is texture beneath actual content.
function dot(c, x, y, r, color, alpha) {
  c.fillStyle = color; c.globalAlpha = alpha;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}
function stroke(c, color, alpha, width, path) {
  c.globalAlpha = alpha; c.strokeStyle = color; c.lineWidth = width;
  c.beginPath(); path(c); c.stroke();
}
function cross(c, x, y, r, color, alpha) {
  stroke(c,color,alpha,.8,g=>{g.moveTo(x-r,y);g.lineTo(x+r,y);g.moveTo(x,y-r);g.lineTo(x,y+r);});
}
function displace(x,y,p,range,force) {
  const dx=x-p.x, dy=y-p.y, d=Math.hypot(dx,dy);
  const f=ease(d/range)*force*p.active/(d||1);
  return [x+dx*f,y+dy*f];
}
function geometry(c, state, palette, id) {
  const {w,h,t,s,p,mobile,strength} = state;
  const {line,accent,dark} = palette;
  const a = strength * (dark ? 1.22 : 1);
  const gap = mobile ? 44 : 54;
  const density = mobile ? .65 : 1;
  if(id === 'drift') {
    // Independent sizes and depth-weighted motion, not a pulsing status indicator.
    const count = Math.min(310, Math.round(w*h / 5200 * density));
    for(let i=0;i<count;i++){
      const z=hash(i+83), phase=hash(i+2)*TAU;
      const x=wrap(hash(i+123)*w+Math.sin(t*.14+phase)*18*(.3+z)+p.dx*z*10,w);
      const y=wrap(hash(i+394)*h+t*(1.7+z*4)+s*(.08+z*.1),h);
      const [px,py]=displace(x,y,p,mobile?95:160,18+z*24);
      const featured=i%12===0;
      dot(c,px,py,featured?1.65:.58+z*1.06,featured?accent:line,(featured?.34:.10+z*.19)*a);
      if(featured) stroke(c,accent,.11*a,.65,g=>{g.arc(px,py,4,0,TAU);});
    }
  } else if(id === 'blueprint') {
    const step=mobile?28:36, ox=0, oy=-wrap(s*.35,step);
    const point=(x,y)=>{
      const wave=Math.sin((x+y)*.012-t*.6)*1.2;
      return displace(x,y+wave,p,mobile?90:145,10);
    };
    // Fine lattice drawn as warped polylines; the major grid maintains a drafting hierarchy.
    for(let x=ox-step;x<=w+step;x+=step){
      const major=Math.round(x/step)%5===0;
      stroke(c,line,(major?.15:.08)*a,major?.95:.6,g=>{
        for(let y=oy-step;y<=h+step;y+=step){const [px,py]=point(x,y);y===oy-step?g.moveTo(px,py):g.lineTo(px,py);}
      });
    }
    for(let y=oy-step;y<=h+step;y+=step){
      const major=Math.round((y-oy)/step)%5===0;
      stroke(c,line,(major?.15:.08)*a,major?.95:.6,g=>{
        for(let x=ox-step;x<=w+step;x+=step){const [px,py]=point(x,y);x===ox-step?g.moveTo(px,py):g.lineTo(px,py);}
      });
    }
    for(let x=0;x<w+step;x+=step*5)for(let y=oy;y<h+step;y+=step*5){
      const [px,py]=point(x,y); cross(c,px,py,4,accent,.32*a);
      dot(c,px,py,1.5,line,.24*a);
    }
  } else if(id === 'mesh') {
    const step=mobile?94:132, cols=Math.ceil(w/step)+2, rows=Math.ceil(h/step)+2;
    const nodes=[];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const n=i+j*73, phase=hash(n+8)*TAU;
      const x=(i-.45)*step+(hash(n+111)-.5)*step*.8+Math.sin(t*.25+phase)*12;
      const y=(j-.45)*step+(hash(n+633)-.5)*step*.8+Math.cos(t*.19+phase)*12-wrap(s*.15,step);
      nodes.push(displace(x,y,p,155,24));
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const n=i+j*cols, [x,y]=nodes[n];
      for(const k of [i+1<cols?n+1:-1,j+1<rows?n+cols:-1,(i+1<cols&&j+1<rows&&hash(n)>.5)?n+cols+1:-1]){
        if(k<0||hash(n*17+k*13)<.23)continue;
        const [xx,yy]=nodes[k], f=wrap(t*.11+hash(n+k*9),1);
        stroke(c,line,.14*a,.8,g=>{g.moveTo(x,y);g.lineTo(xx,yy);});
        if(hash(n+k*7)>.65){
          const q=Math.max(0,f-.16);
          stroke(c,accent,.34*a,1.15,g=>{g.moveTo(x+(xx-x)*q,y+(yy-y)*q);g.lineTo(x+(xx-x)*f,y+(yy-y)*f);});
          dot(c,x+(xx-x)*f,y+(yy-y)*f,1.7,accent,.36*a);
        }
      }
      dot(c,x,y,i%3===0?1.8:1.1,line,.29*a);
    }
  } else if(id === 'contour') {
    const step=mobile?25:32, phase=t*.16+s*.004;
    for(let k=-7;k<Math.ceil(h/step)+7;k++){
      const y0=k*step;
      stroke(c,k%5===0?accent:line,(k%5===0?.22:.15)*a,k%5===0?1:.7,g=>{
        for(let x=-20;x<=w+30;x+=12){
          const xn=x/w, phase2=k*.13;
          let y=y0+Math.sin(xn*TAU*.86+phase+phase2)*(h*.08)+Math.cos(xn*TAU*1.7-phase2)*h*.045;
          const dy=y-p.y, dx=x-p.x, d=Math.hypot(dx,dy);
          y+=ease(d/(mobile?120:220))*32*p.active*(dy<0?-1:1);
          x===-20?g.moveTo(x,y):g.lineTo(x,y);
        }
      });
    }
  } else if(id === 'vector') {
    const step=mobile?34:42;
    for(let j=-1;j<h/step+1;j++)for(let i=-1;i<w/step+1;i++){
      let x=i*step+step/2,y=j*step+step/2-wrap(s*.12,step), n=i+j*101;
      const theta=Math.sin(x*.004+y*.006+t*.21)*1.75+Math.cos(y*.007-t*.15)*.9;
      const d=Math.hypot(x-p.x,y-p.y), f=ease(d/(mobile?95:180))*p.active;
      const angle=theta+Math.atan2(p.y-y,p.x-x)*f*.8;
      const len=5+hash(n+171)*10+f*5;
      const ax=Math.cos(angle)*len/2, ay=Math.sin(angle)*len/2;
      const signal=hash(n+81)>.91;
      stroke(c,signal?accent:line,(signal?.29:.18+f*.13)*a,.9,g=>{g.moveTo(x-ax,y-ay);g.lineTo(x+ax,y+ay);});
      if(signal)dot(c,x+ax,y+ay,1.2,accent,.31*a);
    }
  } else if(id === 'orbit') {
    // Ellipses have three independent centers and offsets; no simulated scientific claims.
    const groups=mobile?2:3;
    for(let j=0;j<groups;j++){
      const cx=w*(j===0?.66:j===1?.05:.98)+p.dx*(10+j*5), cy=h*(j===0?.45:j===1?.93:.03)+p.dy*13;
      const rotation=j===0?-.42:j===1?.48:.2;
      for(let i=0;i<5;i++){
        const rx=Math.min(w,h)*(.17+i*.087)*(j===0?1.14:.9), ry=rx*(.30+i*.018);
        const theta=rotation+Math.sin(t*.05+i*.3)*.035;
        stroke(c,line,(i%2?.105:.16)*a,.8,g=>{g.ellipse(cx,cy,rx,ry,theta,0,TAU);});
        if((i+j)%2===0){
          const b=t*(.13-i*.012)+i*1.65+j*1.8-s*.001;
          const x0=Math.cos(b)*rx,y0=Math.sin(b)*ry;
          const x=cx+x0*Math.cos(theta)-y0*Math.sin(theta), y=cy+x0*Math.sin(theta)+y0*Math.cos(theta);
          dot(c,x,y,1.8,accent,.46*a);
          stroke(c,accent,.24*a,.9,g=>{g.ellipse(cx,cy,rx,ry,theta,b-.22,b);});
        }
      }
      cross(c,cx,cy,5,line,.24*a);
    }
  } else if(id === 'circuit') {
    const row=mobile?66:84, columns=mobile?5:10;
    for(let j=-1;j<h/row+1;j++){
      const y=j*row+row*.5-wrap(s*.13,row);
      for(let i=0;i<columns;i++){
        const n=j*31+i+112, x= i*w/columns;
        if(hash(n+5)<.24)continue;
        const x1=x+w/columns*.16, x2=x+w/columns*.58, x3=x+w/columns*.92;
        const y1=y+(hash(n+8)-.5)*row*.78, y2=y1+(hash(n+29)>.5?1:-1)*row*.22;
        const points=[[x1,y],[x2,y],[x2,y1],[x3,y1],[x3,y2]];
        stroke(c,line,.20*a,.85,g=>points.forEach(([px,py],k)=>k?g.lineTo(px,py):g.moveTo(px,py)));
        dot(c,x1,y,1.65,line,.29*a); cross(c,x3,y2,2.8,line,.21*a);
        const f=wrap(t*.19+hash(n+18),1)*(points.length-1), k=Math.floor(f), q=f-k;
        const [sx,sy]=points[k], [ex,ey]=points[Math.min(k+1,points.length-1)];
        const px=sx+(ex-sx)*q, py=sy+(ey-sy)*q;
        const near=ease(Math.hypot(px-p.x,py-p.y)/130)*p.active;
        if(hash(n)>.48||near>.25){dot(c,px,py,1.55,accent,(.35+near*.18)*a);}
      }
    }
  } else if(id === 'wave') {
    const bands=mobile?3:5;
    for(let j=0;j<bands;j++){
      const center=h*(j+.65)/(bands+.25), frequency=j%2===0?1.5:2.3;
      const wavelength=(mobile?230:440)*(1+j*.12);
      for(let i=0;i<3;i++){
        const f=(i-1)*8;
        stroke(c,i===1?accent:line,(i===1?.22:.13)*a,i===1?1.1:.8,g=>{
          for(let x=-10;x<=w+15;x+=8){
            const t0=x/wavelength*TAU+t*(.42+j*.03)+j*.85+s*.002;
            const env=.34+.66*Math.sin(x/w*Math.PI)**2;
            const ripple=ease(Math.hypot(x-p.x,center-p.y)/180)*p.active*16;
            const y=center+f+(11+j*3+ripple)*env*(Math.sin(t0)*.75+Math.sin(t0*frequency+.5)*.28);
            x===-10?g.moveTo(x,y):g.lineTo(x,y);
          }
        });
      }
    }
  } else if(id === 'lattice') {
    renderIsometric(c,state,palette);
  } else if(id === 'plates') {
    const scale=Math.min(w,h), n=mobile?3:5;
    for(let i=0;i<n;i++){
      const cx=w*(.15+i/(n-1)*.72)+p.dx*(i+1)*4,cy=h*(.20+hash(i+8)*.64)+p.dy*(i+1)*3;
      const size=scale*(.23+hash(i+3)*.18), theta=-.36+hash(i)*.65;
      const offset=10+Math.sin(t*.18+i+s*.001)*4;
      c.save(); c.translate(cx,cy);c.rotate(theta);
      for(let k=2;k>=0;k--){
        const dx=k*offset,dy=-k*offset, r=size*.56;
        stroke(c,k===0?accent:line,(k===0?.23:.14)*a,.8,g=>{
          g.moveTo(-size*.5+dx,-r*.5+dy);g.lineTo(size*.5+dx,-r*.5+dy);
          g.lineTo(size*.5+dx,r*.5+dy);g.lineTo(-size*.5+dx,r*.5+dy);g.closePath();
        });
        if(k===0)for(const x of [-size*.5,size*.5])for(const y of [-r*.5,r*.5])cross(c,x,y,4,line,.26*a);
      }
      stroke(c,line,.16*a,.8,g=>{g.moveTo(-size*.5,-size*.39);g.lineTo(size*.5,-size*.39);g.moveTo(-size*.5,-size*.42);g.lineTo(-size*.5,-size*.36);g.moveTo(size*.5,-size*.42);g.lineTo(size*.5,-size*.36);});
      c.restore();
    }
  }
  c.globalAlpha=1;
}

export function renderScene(context,state,palette,id) {
  if(id==='horizon')renderHorizon(context,state,palette);
  else if(isSpatialTravel(id))renderSpace(context,state,palette,id);
  else if(isDepthStudy(id))renderDepth(context,state,palette,id);
  else geometry(context,state,palette,id);
}
