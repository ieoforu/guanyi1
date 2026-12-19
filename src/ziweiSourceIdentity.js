// Citation labels and page locators may differ within one unchanged document.
// Compare declared content identity; never infer an edition from its title.
export function ziweiSourceIdentity(source){
 const id={url:typeof source?.url==='string'?source.url.trim():''},invalid=[];
 if(!id.url)invalid.push('url');
 if(source?.sha256!==undefined){if(typeof source.sha256==='string'&&/^[a-f0-9]{64}$/i.test(source.sha256))id.sha256=source.sha256.toLowerCase();else invalid.push('sha256');}
 if(source?.version!==undefined){if(typeof source.version==='string'&&source.version.trim())id.version=source.version.trim();else invalid.push('version');}
 return {id,invalid};
}
export function ziweiKnownSourceDifference(a,b){
 const left=ziweiSourceIdentity(a).id,right=ziweiSourceIdentity(b).id;
 return ['url','sha256','version'].some(k=>left[k]&&right[k]&&left[k]!==right[k]);
}
export function ziweiSourceRequirements(sources){
 const requirements=new Map();
 for(const source of sources){const {id}=ziweiSourceIdentity(source);if(!id.url)continue;if(!requirements.has(id.url))requirements.set(id.url,new Set());for(const k of ['sha256','version'])if(source?.[k]!==undefined)requirements.get(id.url).add(k);}
 return requirements;
}
export function ziweiSourceIssues(source,requirements){
 const {id,invalid}=ziweiSourceIdentity(source),fields=new Set(invalid);
 for(const field of requirements.get(id.url)||[])if(!id[field])fields.add(field);
 const names={url:'来源链接',sha256:'文件 SHA-256',version:'已登记版本'};
 return [...fields].map(field=>`${names[field]}缺失或格式无效，不能据此认定文献版本一致。`);
}
export function ziweiSourceSafeUrl(source){
 const {id}=ziweiSourceIdentity(source);
 try{const u=new URL(id.url);return ['http:','https:'].includes(u.protocol)&&u.hostname?id.url:null;}catch{return null;}
}
export function ziweiSourceCitationIssues(source,requirements=new Map()){
 const issues=ziweiSourceIssues(source,requirements),{id}=ziweiSourceIdentity(source);
 if(id.url&&!ziweiSourceSafeUrl(source))issues.push('来源链接不是有效的 HTTP(S) 地址。');
 if(typeof source?.title!=='string'||!source.title.trim())issues.push('来源标题缺失，需另核对应资料。');
 return issues;
}
