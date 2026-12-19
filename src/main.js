import {createApp} from 'vue';
import App from './App.vue';
import './style.css';
import './theme.css';
import './origin.css';
import './revision.css';
import {reveal} from './motion';
createApp(App).directive('reveal',reveal).mount('#app');
