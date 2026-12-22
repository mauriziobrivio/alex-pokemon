import { read,write } from './storage.js';
export const evidence=()=>read('learning',{});
export function observe(task,item,correct,help=false,example='',date=new Date().toLocaleDateString('sv-SE')){
 const data=evidence(),key=task+'.'+item;
 const x=data[key]||{days:0,last:'',tries:0,varied:false,example:''};
 if(!correct){x.days=0;x.last='';x.varied=false;x.example=''}
 else if(!help){
   if(x.last!==date){x.days=Math.min(2,x.days+1);x.last=date}
   if(x.example&&x.example!==example)x.varied=true;
   if(!x.example)x.example=example;
 }
 data[key]={...x,tries:Math.min(999,x.tries+1),correct:!!correct,help:!!help};write('learning',data);
}
export function ready(task,item){const x=evidence()[task+'.'+item];return !!(x?.days>=2&&x.varied&&x.correct&&!x.help)}
export function summary(task,item){
 const x=evidence()[task+'.'+item];
 return !x?'Not tried yet':!x.correct?'Needed another try':x.help?'With help':ready(task,item)?'Across days':'Without an in-game hint';
}
