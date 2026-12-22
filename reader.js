'use strict';
// A separate reader. No game imports, analytics, profile writes, or remote assets.
(()=>{
 const $=id=>document.getElementById(id);
 const pages=JSON.parse($('pages').textContent);
 const books=[
  ['snow','Find Santa!',11],['sea','Cap Cana',11],['savedada','Save Dada',13],
  ['savemama','Save Mama · Mountain',14,6],['savemama','Save Mama · River',14,5],
  ['rainbow','Rainbow',2],['wishstar','Wish Stars',2]
 ];
 const voice=$('voice'),movie=$('movie'),art=$('art');
 let owner=null,book=[],position=0,epoch=0;
 function stop(){
   ++epoch;voice.onended=null;voice.onerror=null;voice.pause();voice.removeAttribute('src');voice.load();
 }
 function close(){
   stop();movie.pause();movie.removeAttribute('src');movie.load();
   $('view').hidden=true;$('choose').hidden=false;art.removeAttribute('src');
   owner?.focus();owner=null;book=[];
 }
 function open(button,title,film){
   owner=button;
   $('choose').hidden=true;$('view').hidden=false;
   $('title').textContent=title;
   $('turn').hidden=art.hidden=film;movie.hidden=!film;
   $('title').focus();
 }
 function speak(){
   stop();
   const token=epoch,tracks=book[position].voice;
   let line=0;
   const failed=()=>{if(token===epoch)$('repeat').textContent='▶ Tap to listen'};
   const play=()=>{
     if(token!==epoch)return;
     voice.src=tracks[line];
     voice.onended=()=>{if(token===epoch&&++line<tracks.length)play()};
     voice.onerror=failed;
     try{voice.play()?.catch(failed)}catch{failed()}
   };
   $('repeat').textContent='↻ Listen again';play();
 }
 function turn(index){
   if(index>=book.length){close();return}
   if(index<0)return;
   position=index;
   $('status').textContent=(position+1)+' / '+book.length;
   $('prev').disabled=position===0;
   $('next').textContent=position===book.length-1?'Done ✓':'Next ›';
   art.src=book[position].image;art.alt=$('title').textContent+', page '+(position+1);
   speak();
 }
 for(const [id,title,n,omit] of books){
   const parts=[];
   for(let j=1;j<=n;j++)if(j!==omit)parts.push(pages[id+'-'+String(j).padStart(2,'0')]);
   const btn=document.createElement('button'),cover=document.createElement('img'),label=document.createElement('span'),count=document.createElement('i');
   btn.type='button';cover.alt='';cover.src=parts[omit?4:0].image;
   label.textContent=title;count.textContent=parts.length+' pages';
   btn.append(cover,label,count);
   btn.onclick=()=>{book=parts;open(btn,title,false);turn(0)};
   $('books').append(btn);
 }
 $('caracas').onclick=()=>{
    open($('caracas'),'Caracas with Lelo & Lela',true);
    $('status').textContent='0:45';movie.src='video/caracas.mp4';
    const prompt=()=>{if(!movie.hidden&&owner)$('status').textContent='Tap ▶'};
    try{movie.play()?.catch(prompt)}catch{prompt()}
 };
 $('back').onclick=close;
 $('next').onclick=()=>turn(position+1);
 $('prev').onclick=()=>turn(position-1);
 $('repeat').onclick=speak;
 document.addEventListener('keydown',e=>{
   if(!owner)return;
   if(e.key==='Escape')close();
   else if(book.length && e.key==='ArrowRight')turn(position+1);
   else if(book.length && e.key==='ArrowLeft')turn(position-1);
 });
 document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();movie.pause()}});
 window.addEventListener('pagehide',()=>{if(owner)close()});
})();
