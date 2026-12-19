// Module code only. Never cache a candidate, query, component instance or
// rendered report here; pending views receive current props when they mount.
const loaders={verify:()=>import('./components/ZiweiVerification.vue'),topic:()=>import('./components/ZiweiTopicContent.vue'),compare:()=>import('./components/ZiweiComparisonContent.vue'),flight:()=>import('./components/ZiweiFeixingReview.vue')};
export function loadZiweiPanel(kind){
 if(!Object.hasOwn(loaders,kind))return Promise.reject(new Error('未知紫微阅读面板。'));
 return loaders[kind]();
}
