(function(root){
'use strict';
const ids=Array.from({length:60},(_,i)=>7200+i);
function plan(rows,zone,settings,now=Date.now()){
 const out=[];rows.forEach((row,i)=>{for(const [k,offset,title,slot] of [['fajr',settings.fajrMinutes,'Saharlik',0],['maghrib',settings.iftarMinutes,'Iftorlik',1]]){
 if(!(slot?settings.iftar:settings.fajr))continue;
 const mins=Number(offset);if(![0,5,10,15,30,60].includes(mins))continue;
 const at=root.RamadanTime.instant(row.date,row[k],zone)-mins*60000;
 if(Number.isFinite(at)&&at>now)out.push({id:7200+i*2+slot,title:'IslamTimeWorld - '+title,body: title+' vaqti '+row[k]+(mins?' ('+mins+' daqiqa qoldi)':''),schedule:{at:new Date(at),allowWhileIdle:true},extra:{screen:'ramadan'}});
 }});return out.sort((a,b)=>a.schedule.at-b.schedule.at);
}
let current=[],timer=null,chain=Promise.resolve();
function native(){try{const c=window.parent.Capacitor;return c?.isNativePlatform?.()?c:null}catch{return null}}
async function apply(rows,zone,settings,request=false){
 const cap=native(),list=cap?.Plugins?.LocalNotifications;
 current=[];clearInterval(timer);
 if(list){
 await list.cancel({notifications:ids.map(id=>({id}))});
 if(!settings.fajr&&!settings.iftar)return 'Eslatmalar o‘chirildi.';
 if(!rows.length||!root.RamadanTime.valid(zone))return 'Avval taqvimni yuklang.';
 let permission=await list.checkPermissions();if(permission.display!=='granted'&&request)permission=await list.requestPermissions();
 if(permission.display!=='granted')return 'Telefon sozlamalarida bildirishnomaga ruxsat bering.';
 let channel='itw_ramadan_'+(settings.sound?'sound':'silent')+'_v1';
 if(cap.getPlatform()==='android')await list.createChannel({id:channel,name:settings.sound?'Ramazon eslatmalari':'Ramazon ovozsiz eslatmalari',importance:settings.sound?4:2,vibration:!!settings.sound});
 const notifications=plan(rows,zone,settings).map(n=>({...n,channelId:channel,smallIcon:'ic_notification',...(cap.getPlatform()==='ios'?{sound:settings.sound?'default':undefined}:{})}));
 if(notifications.length)await list.schedule({notifications});
 return notifications.length+' ta telefon eslatmasi rejalashtirildi. Android quvvat cheklovlari vaqtga ta’sir qilishi mumkin.';
 }
 if(!settings.fajr&&!settings.iftar)return 'Eslatmalar o‘chirildi.';
 if(!rows.length||!root.RamadanTime.valid(zone))return 'Avval taqvimni yuklang.';
 if(request&&'Notification' in window&&Notification.permission==='default')try{await Notification.requestPermission()}catch{}
 current=plan(rows,zone,settings);
 timer=setInterval(()=>{let now=Date.now();for(const n of current.filter(n=>n.schedule.at<=now&&now-n.schedule.at<90000)){
 if('Notification' in window&&Notification.permission==='granted')try{new Notification(n.title,{body:n.body,silent:!settings.sound})}catch{}
 const status=document.getElementById('reminderStatus');if(status)status.textContent=n.body;
 }current=current.filter(n=>n.schedule.at>now)},1000);
 return current.length+' ta eslatma: faqat Ramazon oynasi ochiq bo‘lganda. Yopiq WebApp uchun push hali mavjud emas.';
}
root.RamadanReminders={plan,apply:(...args)=>{const job=chain.catch(()=>{}).then(()=>apply(...args));chain=job;return job}};
})(globalThis);
