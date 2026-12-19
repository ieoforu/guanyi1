import fs from 'node:fs/promises';
import {load} from 'cheerio';
const raw={hexagrams:JSON.parse(await fs.readFile('src/data/classics.json','utf8'))};
const names='乾 坤 屯 蒙 需 訟 師 比 小畜 履 泰 否 同人 大有 謙 豫 隨 蠱 臨 觀 噬嗑 賁 剝 復 無妄 大畜 頤 大過 坎 離 咸 恆 遯 大壯 晉 明夷 家人 睽 蹇 解 損 益 夬 姤 萃 升 困 井 革 鼎 震 艮 漸 歸妹 豐 旅 巽 兌 渙 節 中孚 小過 既濟 未濟'.split(' ');
await fs.mkdir('../wiki-cache',{recursive:true});
const result=[];
async function get(i){
 const url='https://zh.wikisource.org/zh-hans/'+encodeURIComponent('周易/'+names[i]);
 let html;try{html=await fs.readFile('../wiki-cache/'+i+'.html','utf8')}catch{const r=await fetch(url);if(!r.ok)throw new Error(r.status+' '+url);html=await r.text();await fs.writeFile('../wiki-cache/'+i+'.html',html)}
 const $=load(html);const root=$('.mw-parser-output').first();root.find('style,script,.mw-editsection,small').remove();
 const sections={};
 root.find('li').each((_,li)=>{const e=$(li); const own=e.clone();own.children('ul,ol').remove();const title=own.text().replace(/\s+/g,'').replace(/：/g,':');if(['易经:','易經:','彖曰:','象曰:','文言曰:'].includes(title))sections[title]=e;});
 const classic=sections['易经:']||sections['易經:'];const xiang=sections['象曰:'];const tuan=sections['彖曰:'];
 if(!classic||!xiang||!tuan)throw new Error('Missing section '+names[i]+' '+Object.keys(sections));
 const text=e=>e.text().replace(/\s+/g,'').replace(/\[.*?\]/g,'');
 const guaci=text(classic.children('ul').first());
 const yaoci=classic.children('ol').first().children('li').map((_,e)=>({position:text($(e)).match(/^(初[九六]|[九六][二三四五]|上[九六]|用[九六])/u)?.[0],text:text($(e))})).get();
 const xs=xiang.children('ol').first().children('li').map((_,e)=>text($(e))).get();
 const big=text(xiang.children('ul').first());
 if(yaoci.length<6||xs.length<6||!guaci||!big)throw new Error('Invalid counts '+names[i]+' '+yaoci.length+' '+xs.length);
 result[i]={...raw.hexagrams[i],name:text(root.find('table').eq(1))||names[i],number:i+1,guaci,yaoci,tuan:text(tuan.children('ul')),xiang:[big,...xs],wenyan:sections['文言曰:']?[text(sections['文言曰:'])]:[],source:url};
 result[i].name=names[i];console.log(i+1,names[i],yaoci.length,xs.length);
}
let next=0;await Promise.all(Array.from({length:5},async()=>{while(next<64){const i=next++;await get(i)}}));
await fs.writeFile('src/data/classics.json',JSON.stringify(result,null,2));console.log('Imported 64 original texts.');
