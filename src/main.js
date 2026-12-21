import {createApp} from 'vue';
import App from './App.vue';
import './style.css';
import './theme.css';
import './origin.css';
import './revision.css';
import {reveal} from './motion';
const share=()=>location.hash.match(/^#\/s\/([a-zA-Z0-9_-]{43})$/)?.[1];
const token=share();
if(token){
  import('./components/SharedReading.vue').then(({default:Page})=>createApp(Page,{token}).mount('#app'));
}else{
  createApp(App).directive('reveal',reveal).mount('#app');
}
window.addEventListener('hashchange',()=>{if(token!==share())location.reload();});
