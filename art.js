import {revealProgress} from './motion.js';
import {outlines} from './outlines.js';

const lime='#ceff55',night='#100e20',lilac='#c5abff',violet='#6735ed',white='#faf9ff';
// Each chapter gets a foreground, a ground and a contrasting signal colour.
export const chapters=[
  ['Deine Funde',lime,night,violet],
  ['Dein Start',violet,white,lime],
  ['Deine Länder',lilac,night,violet],
  ['Dein Rekordtag',lime,night,violet],
  ['Deine Monate',violet,white,lime],
  ['Deine Woche',lilac,night,violet],
  ['Deine Serie',lime,night,violet],
  ['Dein Jahr',night,white,lime],
].map(([title,bg,ink,accent],page)=>({title,bg,ink,accent,page}));

export function countryChapter(award,title){
  return {title,award,bg:violet,ink:white,accent:lime};
}

export function mark(c,x,y,color){
  c.save();c.translate(x,y);c.transform(1,0,-.21,1,0,0);
  c.fillStyle=color;c.beginPath();c.roundRect(0,0,54,36,8);c.fill();
  c.fillStyle=color===lime?night:lime;
  c.fillRect(7,6,4,24);
  for(const a of [16,30]){
    c.beginPath();c.moveTo(a,7);c.lineTo(a+9,7);c.lineTo(a+18,18);c.lineTo(a+9,29);
    c.lineTo(a,29);c.lineTo(a+9,18);c.fill();
  }
  c.restore();
}

// Local coordinates are centred on the illustration. The gallery and PNGs share the same art.
export function artwork(c,chapter,time=Infinity){
  const {ink,accent,bg,page,award}=chapter,tau=Math.PI*2;
  const p=revealProgress(time,30,1200), spin=revealProgress(time,100,2100);
  function stroke(col,w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}
  function disc(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
  function line(x,y,u,v,col,w){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);stroke(col,w)}
  function flare(x,y,r,col){
    c.beginPath();c.moveTo(x-r,y);
    c.quadraticCurveTo(x,y,x,y-r);c.quadraticCurveTo(x,y,x+r,y);
    c.quadraticCurveTo(x,y,x,y+r);c.quadraticCurveTo(x,y,x-r,y);c.fillStyle=col;c.fill();
  }
  function rays(n,r,len,col,w,turn){
    c.save();c.rotate(turn);
    for(let i=0;i<n;i++){c.rotate(tau/n);line(0,r,0,r+len*(i%2?.63:1),col,w)}
    c.restore();
  }
  c.save();c.globalAlpha*=p;c.scale(.72+.28*p,.72+.28*p);
  if(award){
    const trace=revealProgress(time,120,1550),stamp=revealProgress(time,1320,520);
    c.lineJoin='round';c.lineCap='round';
    const confetti=[[-305,-83],[-360,4],[-175,-202],[-70,-230],[36,-220],[166,-208],
      [302,-119],[352,5],[333,121],[132,214],[33,221],[-75,216],[-270,134],[-305,192]];
    for(const [i,[x,y]] of confetti.entries()){
      c.save();c.translate(x*spin,y*spin);c.rotate(i*2.7+spin*2);
      c.fillStyle=i%2?lilac:accent;c.fillRect(-5,-11,10,22);c.restore();
    }
    for(const [x,y,r] of [[-278,-155,41],[251,-182,31],[-190,177,25],[352,-68,17],[-333,76,15]]){
      flare(x*spin,y*spin,r*spin,ink);
    }
    for(const ring of outlines[award.land]){
      c.beginPath();c.moveTo(ring[0],ring[1]);
      let length=Math.hypot(ring[0]-ring.at(-2),ring[1]-ring.at(-1));
      for(let i=2;i<ring.length;i+=2){
        c.lineTo(ring[i],ring[i+1]);
        length+=Math.hypot(ring[i]-ring[i-2],ring[i+1]-ring[i-1]);
      }
      c.closePath();
      c.fillStyle=night;c.fill();
      c.setLineDash(trace<1?[length*trace,length+1]:[]);
      stroke(accent,ring.length>30?8:4);
    }
    c.setLineDash([]);
    // The seal lands as the outline closes.
    c.save();c.translate(226,128);c.rotate(-.16-.48*(1-stamp));
    const size=stamp+.15*Math.sin(Math.PI*stamp);
    c.scale(size,size);
    disc(0,0,85,bg);disc(0,0,74,accent);
    c.beginPath();c.moveTo(-33,0);c.lineTo(-8,26);c.lineTo(36,-24);stroke(night,17);
    c.restore();
  }else if(page===0){
    // Tachometer with a sweeping needle and a high-rev arc.
    c.translate(0,110);
    for(let i=0;i<=40;i++){
      const a=Math.PI*(1+i/40);
      c.save();c.rotate(a);line(i%5?279:244,0,310,0,i>31?accent:ink,i%5?7:15);c.restore();
    }
    c.beginPath();c.arc(0,0,212,Math.PI,Math.PI*(1+.81*p));stroke(ink,28);
    c.rotate(Math.PI*(1+.805*spin));
    c.beginPath();c.moveTo(-60,-29);c.lineTo(324,0);c.lineTo(-60,29);c.fillStyle=accent;c.fill();
    disc(0,0,44,ink);disc(0,0,17,bg);
  }else if(page===1){
    // Checked cloth, offset strip by strip like a flag in the wind.
    c.rotate(-.16+.2*(1-p));c.translate(-225,-150);
    line(0,-20,0,383,ink,18);disc(0,-19,18,accent);
    for(let i=0;i<8;i++)for(let j=0;j<5;j++){
      const wave=x=>38*Math.sin(x/90+(1-spin)*6);
      c.beginPath();
      for(let k=0;k<=8;k++){const x=i*58+k*7.25;c.lineTo(x,j*55+wave(x))}
      for(let k=8;k>=0;k--){const x=i*58+k*7.25;c.lineTo(x,(j+1)*55+wave(x)+1)}
      c.fillStyle=(i+j)%2?night:accent;c.fill();
    }
    flare(540,-30,54,ink);flare(367,345,28,ink);
  }else if(page===2){
    c.rotate(-.38);disc(0,0,211,bg);
    for(let i=0;i<6;i++){
      const rx=Math.abs(Math.sin(i*tau/12+spin*Math.PI))*209;
      c.beginPath();c.ellipse(0,0,rx,210,0,0,tau);stroke(ink,8);
    }
    for(let i=-2;i<=2;i++){let y=i*70,x=Math.sqrt(210**2-y**2);line(-x,y,x,y,ink,8)}
    c.beginPath();c.arc(0,0,210,0,tau);stroke(ink,10);
    c.beginPath();c.ellipse(0,0,352,78,0,-.45,Math.PI+.45);stroke(accent,17);
    disc(349*Math.cos(spin*3.5),78*Math.sin(spin*3.5),25,accent);flare(267,-110,48,ink);
  }else if(page===3){
    c.rotate(-.12-.45*(1-p));
    rays(30,232,82,accent,8,spin*.6);
    for(const side of [-1,1]){
      c.save();c.scale(side,1);c.beginPath();c.moveTo(117,-117);c.lineTo(212,-117);
      c.quadraticCurveTo(213,12,100,12);stroke(ink,25);c.restore();
    }
    c.fillStyle=ink;c.beginPath();c.moveTo(-148,-173);c.lineTo(148,-173);
    c.quadraticCurveTo(145,64,0,87);c.quadraticCurveTo(-145,64,-148,-173);c.fill();
    c.fillRect(-21,50,42,110);c.fillRect(-97,150,194,41);flare(0,-62,78,bg);
  }else if(page===4){
    for(let i=0;i<9;i++){
      const h=[90,220,170,295,250,375,275,340,425][i]*revealProgress(time,i*80,1100);
      c.fillStyle=i===8?accent:ink;c.fillRect(-311+i*70,206-h,58,h);
    }
    flare(-192,-155,70,accent);flare(-262,-86,25,ink);
  }else if(page===5){
    c.rotate(-.2);disc(0,0,198,ink);disc(0,0,170,bg);rays(12,134,19,ink,10,0);
    c.rotate((1-spin)*-tau);line(0,0,0,-114,accent,20);line(0,0,90,35,accent,22);disc(0,0,20,ink);
    for(let i=0;i<3;i++)line(-230,i*52-50,-376+32*i,i*52-50,ink,15);
  }else if(page===6){
    c.rotate(.12+.26*(1-p));
    for(let i=0;i<3;i++){
      c.save();c.translate(-144+i*144,0);c.rotate(-.56+spin*Math.PI);
      c.beginPath();c.ellipse(0,0,90,184,0,0,tau);stroke(i===1?accent:ink,42);c.restore();
    }
    flare(305,-132,54,ink);flare(-300,140,38,accent);
  }else{
    c.translate(0,-25);rays(42,183,120,lilac,7,spin*.42);
    disc(0,0,151,lime);c.fillStyle=night;
    for(let i=0;i<6;i++)c.fillRect(-160,i*25,320,i*3+3);
    flare(250,-172,62,lime);
  }
  c.restore();
}
