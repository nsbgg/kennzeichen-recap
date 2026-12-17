// GedFlow's compact, non-searchable dropdown adapted for a list of years.
export function yearPicker(root){
  const button=root.querySelector('#year'),list=root.querySelector('#years');
  const items=list.children;
  let active=0,selected=0,onChange;

  function highlight(index,scroll=true){
    items[active]?.classList.remove('is-active');
    active=(index+items.length)%items.length;
    const item=items[active];
    item.classList.add('is-active');
    list.setAttribute('aria-activedescendant',item.id);
    if(scroll)item.scrollIntoView({block:'nearest'});
  }
  function position(){
    const rect=button.getBoundingClientRect();
    const below=window.innerHeight-rect.bottom-12,above=rect.top-12;
    const flip=below<Math.min(300,list.scrollHeight+2)&&above>below;
    list.classList.toggle('above',flip);
    list.style.maxHeight=Math.max(60,Math.min(300,flip?above:below))+'px';
  }
  function close(restoreFocus=false){
    if(list.hidden)return;
    list.hidden=true;
    button.setAttribute('aria-expanded','false');
    window.removeEventListener('resize',position);
    window.removeEventListener('scroll',position);
    if(restoreFocus)button.focus({preventScroll:true});
  }
  function open(){
    list.hidden=false;
    button.setAttribute('aria-expanded','true');
    position();
    highlight(selected);
    list.focus({preventScroll:true});
    window.addEventListener('resize',position);
    window.addEventListener('scroll',position);
  }
  function choose(index){
    items[selected]?.setAttribute('aria-selected','false');
    selected=index;
    items[index]?.setAttribute('aria-selected','true');
    button.textContent=items[index]?.textContent??'';
    close(true);
    onChange(button.textContent);
  }
  button.onclick=()=>list.hidden?open():close(true);
  button.onkeydown=e=>{
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      open();
    }
  };
  list.onkeydown=e=>{
    switch(e.key){
      case 'Tab':close(true);return;
      case 'Escape':close(true);break;
      case 'ArrowDown':highlight(active+1);break;
      case 'ArrowUp':highlight(active-1);break;
      case 'Home':highlight(0);break;
      case 'End':highlight(items.length-1);break;
      case 'Enter':case ' ':choose(active);break;
      default:return;
    }
    e.preventDefault();
  };
  function closeOutside(e){
    if(!list.hidden&&!root.contains(e.target))close();
  }
  document.addEventListener('pointerdown',closeOutside);
  document.addEventListener('focusin',closeOutside);

  function setYears(years,change){
    close();
    onChange=change;
    root.hidden=!years.length;
    list.replaceChildren(...years.map((year,index)=>{
      const item=document.createElement('div');
      item.id='year-'+year;
      item.setAttribute('role','option');
      item.setAttribute('aria-selected','false');
      item.textContent=year;
      item.onpointermove=()=>highlight(index,false);
      item.onclick=()=>choose(index);
      return item;
    }));
    choose(0);
  }
  return {setYears,close};
}
