// Adapt dev's cached sprites and filled arcs (AIBackground.tsx at
// aabf407d851df20d1d3ff0e60f67d4022c20d593). Softness belongs only to
// selected particles and their compact edges, not a large low-alpha halo.
const particleInk=palette=>palette.dark?'#ffffff':'#000000';
export function dustSpriteStops(palette){
  const rgb=particleInk(palette).slice(1).match(/../g).map(c=>parseInt(c,16)).join(',');
  return [[0,1],[.52,1],[.76,.55],[.92,.08],[1,0]].map(([offset,alpha])=>[offset,`rgba(${rgb},${alpha})`]);
}

export function createParticlePainter(createCanvas=()=>document.createElement('canvas')){
  const cache=new Map();
  function softSprite(palette){
    const key=particleInk(palette);
    if(!cache.has(key)){
      const sprite=createCanvas();sprite.width=sprite.height=48;
      const c=sprite.getContext('2d');
      if(!c)throw new Error('Particle sprite canvas unavailable');
      const g=c.createRadialGradient(24,24,0,24,24,24);
      for(const [offset,color] of dustSpriteStops(palette))g.addColorStop(offset,color);
      c.fillStyle=g;c.fillRect(0,0,48,48);
      cache.set(key,sprite);
    }
    return cache.get(key);
  }

  return function paint(c,particles,palette,visibility=()=>1){
    const dust=softSprite(palette);
    c.save();c.fillStyle=particleInk(palette);
    // Light paper needs a slightly stronger, neutral-black point; retain
    // the dark theme's existing gain. Reading zones attenuate both as before.
    const gain=palette.dark?1.25:3.0;
    // Paint soft dust first so the solid cores stay in focus when they cross.
    for(const soft of [true,false])for(const p of particles){
      if(p.soft!==soft)continue;
      c.globalAlpha=Math.min(1,p.opacity*gain*visibility(p.x,p.y,palette));
      if(soft)c.drawImage(dust,p.x-p.r,p.y-p.r,p.r*2,p.r*2);
      else {c.beginPath();c.arc(p.x,p.y,p.r,0,Math.PI*2);c.fill();}
    }
    c.restore();
  };
}
