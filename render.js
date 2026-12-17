import {motionTokens,revealProgress,countAt} from './motion.js';
import {chapters,artwork,mark,countryChapter} from './art.js';
export {chapters};
const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const weekdays=['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'];
const countries={austria:'Österreich',deutschland:'Deutschland',greece:'Griechenland',nmk:'Nordmazedonien',romania:'Rumänien',turkey:'Türkei',uk:'Großbritannien',moldawien:'Republik Moldau'};
const country=s=>Object.hasOwn(countries,s)?countries[s]:s.charAt(0).toLocaleUpperCase('de-DE')+s.slice(1);
const number=n=>n.toLocaleString('de-DE');
const day=s=>s?Number(s.slice(8)) + '. '+months[Number(s.slice(5,7))-1]:'–';
const finds=n=>n===1?'Fund':'Funde';
const days=n=>n===1?'Sammeltag':'Sammeltage';
const lands=n=>n===1?'Land':'Länder';
const list=(names,values)=>names.map((name,i)=>name+' '+values[i]).join(', ');
export function chaptersFor(awards){
  if(!awards.length)return chapters;
  const extra=awards.map(award=>countryChapter(award,country(award.land)));
  return [...chapters.slice(0,3),...extra,...chapters.slice(3)];
}
export function describeCard({result:r,chapters:deck=chapters},index){
  const {page,award,title}=deck[index];
  if(award)return 'Glückwunsch! '+title+' ist komplett. '+number(award.total)+' von '+number(award.total)+' Kennzeichen gesammelt.';
  switch(page){
    case 0:return (r.total===1?'1 gespeicherter Fund':number(r.total)+' gespeicherte Funde')+' in '+(r.countries.length===1?'einem Land':r.countries.length+' Ländern')+' an '+(r.days===1?'einem Tag':r.days+' Tagen')+'.';
    case 1:return 'Erster Sammeltag am '+day(r.firstDay)+'. '+r.firstCount+' '+finds(r.firstCount)+'.';
    case 2:return r.countries.map(([l,v])=>country(l)+': '+number(v)+' '+finds(v)).join(', ');
    case 3:return 'Tagesrekord am '+day(r.peakDay)+'. '+r.peakCount+' '+finds(r.peakCount)+'.';
    case 4:return 'Funde je Monat: '+list(months,r.months)+'.';
    case 5:return 'Funde je Wochentag: '+list(weekdays,r.weekdays)+'.';
    case 6:return 'Längste Serie: '+r.streak+(r.streak===1?' Tag':' Tage')+' am Stück.';
    case 7:return [number(r.total)+' '+finds(r.total),r.days+' '+days(r.days),r.countries.length+' '+lands(r.countries.length),'Tagesrekord '+r.peakCount,'Längste Serie '+r.streak].join(', ')+'.';
  }
}

export function renderCard(canvas,model,index,{elapsed=Infinity}={}){
  const {result:r,year,demo,chapters:deck=chapters}=model;
  const c=canvas.getContext('2d'),{ink,bg,accent,title,page,award}=deck[index];
  function text(s,y,size,x=540,max=942,weight=800,color=ink,align='center'){
    c.fillStyle=color;c.textAlign=align;c.font=weight+' '+size+'px Manrope, sans-serif';
    c.fillText(String(s),x,y,max);
  }
  function reveal(delay,paint,duration=motionTokens.duration.slow){
    const p=revealProgress(elapsed,delay,duration);
    if(!p)return;
    c.save();c.globalAlpha=p;c.translate(0,motionTokens.distance.reveal*(1-p));paint(p);c.restore();
  }
  function figure(n,y,size,delay=500){
    reveal(delay,p=>{
      c.translate(540,y-size*.34);const zoom=1+.22*Math.sin(p*Math.PI)-.34*(1-p);
      c.scale(zoom,zoom);text(number(countAt(n,revealProgress(elapsed,delay,1400))),size*.34,size,0);
    },850);
  }
  function art(y,scale=1){
    c.save();c.translate(540,y);c.scale(scale,scale);artwork(c,deck[index],elapsed);c.restore();
  }
  function barChart(values,names){
    const max=Math.max(...values),best=values.indexOf(max),step=930/values.length;
    reveal(50,()=>text(page===4?'Dein stärkster Monat':'Dein stärkster Wochentag',244,55));
    reveal(440,()=>text(names[best],422,152,540,930,800,accent));
    reveal(950,()=>text(number(max)+' '+finds(max),506,52));
    values.forEach((value,i)=>{
      reveal(620+i*85,p=>{
        const x=75+step*(i+.5),h=495*value/(max||1)*p;
        if(h>0){
          c.fillStyle=value===max?accent:ink;c.beginPath();c.roundRect(x-step*.36,1140-h,step*.72,h,step*.16);c.fill();
        }
        text(number(countAt(value,p)),1112-h,34,x,step*.94,800);
        text(names[i].slice(0,page===4?1:2),1208,36,x,step*.92,700);
      },1050);
    });
  }
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle=bg;c.fillRect(0,0,1080,1350);
  mark(c,78,62,ink==='#100e20'?ink:'#ceff55');
  text('Kennzeichen Recap',95,36,149,550,800,ink,'left');
  text((demo?'Demo  /  ':'')+year,95,36,1004,360,700,ink,'right');
  if(award){
    reveal(50,()=>text('Glückwunsch!',287,122));
    art(638,1.14);
    reveal(930,()=>text(title,1040,142,540,940,800,accent));
    reveal(1500,p=>text(number(countAt(award.total,p))+' von '+number(award.total)+' Kennzeichen',1146,62),1000);
  }else if(page===0){
    art(447,1.22);
    figure(r.total,960,330);
    reveal(1240,()=>text(finds(r.total),1085,103));
    reveal(1710,()=>text(r.days+' '+days(r.days),1203,47,322,420,700));
    reveal(1950,()=>text(r.countries.length+' '+lands(r.countries.length),1203,47,797,350,700));
  }else if(page===1){
    art(472,1.18);
    reveal(480,()=>text('Los ging’s am',875,63));
    reveal(930,()=>text(day(r.firstDay),1040,143,540,925,800,accent));
    reveal(1650,()=>text(r.firstCount+' '+finds(r.firstCount)+' am ersten Tag',1164,51));
  }else if(page===2){
    const space=Math.max(0,5-r.countries.length);
    art(370+space*27,.89+space*.09);
    reveal(490,()=>text(r.countries.length+' '+lands(r.countries.length)+' in deiner Sammlung',699+space*51,58));
    const max=r.countries[0]?.[1]||1;
    r.countries.slice(0,5).forEach(([land,n],i)=>{
      const y=804+space*68+i*(91+space*10);
      reveal(780+i*195,p=>{
        text(country(land),y,46+space*5,76,687,800,ink,'left');
        text(number(countAt(n,p)),y,46+space*5,1004,225,800,ink,'right');
        c.fillStyle=accent;c.fillRect(76,y+17,928*n/max*p,11);
      },950);
    });
    if(r.countries.length>5)reveal(2050,()=>text('und '+(r.countries.length-5)+(r.countries.length===6?' weiteres Land':' weitere Länder'),1240,32));
  }else if(page===3){
    art(465,.97);figure(r.peakCount,982,270);
    reveal(1260,()=>text(finds(r.peakCount)+' an einem Tag',1084,76));
    reveal(1790,()=>text('Dein Rekord vom '+day(r.peakDay),1185,53));
  }else if(page===4)barChart(r.months,months);
  else if(page===5)barChart(r.weekdays,weekdays);
  else if(page===6){
    art(450,1.16);
    figure(r.streak,951,290);
    reveal(1250,()=>text(r.streak===1?'Tag':'Tage am Stück',1078,94));
    reveal(1720,()=>text('Deine längste Serie',1184,56));
  }else{
    art(362,.71);
    reveal(320,()=>text('Mein Jahr '+year,672,104));
    const stats=[[r.total,finds(r.total)],[r.days,days(r.days)],[r.countries.length,lands(r.countries.length)],[r.peakCount,finds(r.peakCount)+' am Rekordtag'],[r.streak,r.streak===1?'Tag in Serie':'Tage in Serie']];
    stats.forEach(([n,label],i)=>reveal(560+i*305,p=>{
      const y=799+i*105;
      text(label,y,51,78,649,700,ink,'left');
      text(number(countAt(n,p)),y,75,1000,265,800,accent,'right');
    },850));
  }
  text(award?'Land komplett':title,1293,34,76,660,700,ink,'left');text((index+1)+' / '+deck.length,1293,34,1004,250,700,ink,'right');
  return describeCard(model,index);
}
