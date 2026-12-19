// Local disclosure/focus only: no URL fragments, birth data or visit history.
export function revealZiweiReading(node){
 if(!node||node.isConnected===false||typeof node.focus!=='function'||typeof node.scrollIntoView!=='function')return false;
 for(let parent=node;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 const details=node.querySelector?.('details');if(details)details.open=true;
 node.focus({preventScroll:true});node.scrollIntoView({block:'start',behavior:'auto'});return true;
}
