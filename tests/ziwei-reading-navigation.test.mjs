import test from 'node:test';import assert from 'node:assert/strict';import {revealZiweiReading} from '../src/ziweiReadingNavigation.js';
test('定位条目先展开自身、祖先及第一层依据，再聚焦滚动，不改URL或建立浏览记录',()=>{
 const order=[],outer={tagName:'DETAILS',open:false,parentElement:null},section={tagName:'SECTION',parentElement:outer},child={open:false},node={tagName:'DETAILS',open:false,parentElement:section,isConnected:true,querySelector:selector=>{assert.equal(selector,'details');return child;},focus:options=>{assert.deepEqual(options,{preventScroll:true});assert.ok(node.open&&outer.open&&child.open);order.push('focus');},scrollIntoView:options=>{assert.deepEqual(options,{block:'start',behavior:'auto'});order.push('scroll');}};
 assert.equal(revealZiweiReading(node),true);assert.deepEqual(order,['focus','scroll']);assert.deepEqual(Object.keys(outer).sort(),['open','parentElement','tagName']);
});
test('主题阅读的article定位保留原有展开行为；移除节点和无节点不触发定位',()=>{
 let calls=0;const detail={open:false},node={tagName:'ARTICLE',querySelector:()=>detail,focus:()=>calls++,scrollIntoView:()=>calls++};assert.equal(revealZiweiReading(node),true);assert.equal(detail.open,true);assert.equal(calls,2);node.isConnected=false;assert.equal(revealZiweiReading(node),false);assert.equal(calls,2);assert.equal(revealZiweiReading(null),false);
});
