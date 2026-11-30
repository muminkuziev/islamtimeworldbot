/* Convert calendar dates and local prayer times in the API's IANA zone. */
(function(root){
'use strict';
const formatters=new Map();
function formatter(zone){if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));return formatters.get(zone)}
function valid(zone){if(typeof zone!=='string'||!zone)return false;try{formatter(zone);return true}catch{return false}}
function parts(ms,zone){const a={};for(const p of formatter(zone).formatToParts(new Date(ms)))if(p.type!=='literal')a[p.type]=Number(p.value);return a}
function day(ms,zone){const p=parts(ms,zone);return [p.year,String(p.month).padStart(2,'0'),String(p.day).padStart(2,'0')].join('-')}
function instant(date,time,zone){if(!valid(zone)||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))return NaN;const [y,m,d]=date.split('-').map(Number),[h,min]=time.split(':').map(Number);const target=Date.UTC(y,m-1,d,h,min);let guess=target;for(let i=0;i<6;i++){const p=parts(guess,zone);const delta=target-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute,p.second);if(!delta)return guess;guess+=delta}return NaN}
const api={valid,day,instant};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RamadanTime=api;
})(typeof globalThis!=='undefined'?globalThis:this);
