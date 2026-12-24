// Deterministic deep-space plate for DX3906, baked at build time and inlined.
import { createNoise2D } from 'simplex-noise';
import jpeg from 'jpeg-js';

export function skyPlate(width=2560,height=1600){
  let seed=39061;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const noise=createNoise2D(random),pixels=new Float32Array(width*height*3);
  const bell=x=>Math.exp(-x*x);
  function dust(x,y,layers=6){let v=0,w=.52;for(let i=0;i<layers;i++){v+=w*noise(x,y);const s=1.7*x+1.14*y;y=1.7*y-1.14*x+13;x=s+37;w*=.56;}return v;}
  for(let y=0,ptr=0;y<height;y++)for(let x=0;x<width;x++){
    const u=x/width,v=y/height,dx=u*5.2,dy=v*3.2;
    const axis=.72-.68*u-v+.055*noise(dx*2.4,dy*2.4),d=Math.abs(axis);
    const cloud=dust(dx+3,dy-2),curl=Math.abs(dust(dx*1.7+cloud,dy*1.6-cloud));
    const veil=Math.pow(Math.max(0,.48+cloud*.55+curl*.78),2.65);
    const light=(bell(d*2.4)*5.2+bell(d*8.5)*9.)*veil;
    const core=5.5*bell((u-.76)*3.1)*bell((v-.35)*3.5);
    const grain=random()*1.7-.85;
    pixels[ptr++]=1.7+grain+light*.35+core*.22;
    pixels[ptr++]=4.1+grain+light*.68+core*.55;
    pixels[ptr++]=10.2+grain+light*1.1+core*1.1;
  }
  function star(x,y,size,flux,r,b,cross=false){
    const radius=Math.ceil(size*(cross?9:4));
    for(let j=Math.max(0,Math.floor(y-radius));j<Math.min(height,y+radius+1);j++)for(let i=Math.max(0,Math.floor(x-radius));i<Math.min(width,x+radius+1);i++){
      const dx=(i-x)/size,dy=(j-y)/size,d=dx*dx+dy*dy;
      let light=Math.exp(-d*1.7)+Math.exp(-d*.1)*.04;
      if(cross)light+=(bell(dx*3.7)+bell(dy*3.7))*Math.exp(-Math.sqrt(d)*.4)*.38;
      const p=(j*width+i)*3;pixels[p]+=light*flux*r;pixels[p+1]+=light*flux;pixels[p+2]+=light*flux*b;
    }
  }
  const scale=width/2560;
  for(let i=0;i<11800;i++){
    const u=random(),v=random(),m=random()**8,s=random(),warm=random()<.18;
    if(i>4200&&Math.abs(.72-.68*u-v)>.2*random())continue;
    star(u*width,v*height,scale*(.4+m*.8+s*.2),20+98*s*s+95*m,warm?1.08:.82,warm?.83:1.14);
  }
  for(const [u,v,s] of [[.18,.2,1.5],[.78,.14,1.7],[.66,.7,1.9],[.34,.82,1.4],[.91,.52,1.5],[.47,.42,1.6]]){
    star(u*width,v*height,s*scale,270,.8,1.15,true);
  }
  const data=Buffer.alloc(width*height*4);
  for(let i=0,j=0;i<pixels.length;i+=3){data[j++]=Math.min(255,pixels[i]);data[j++]=Math.min(255,pixels[i+1]);data[j++]=Math.min(255,pixels[i+2]);data[j++]=255;}
  return jpeg.encode({data,width,height},92).data;
}
