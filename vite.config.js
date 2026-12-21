import {defineConfig} from 'vite';
import vue from '@vitejs/plugin-vue';

const proxy={'/api':{target:'http://127.0.0.1:8787',headers:{'X-Real-IP':'127.0.0.1'}}};
export default defineConfig({
  plugins:[vue()],
  server:{proxy,fs:{deny:['.env','.env.*','*.{crt,pem}','**/.git/**','**/server/**','**/*.db*','**/*.sqlite*']}},
  preview:{proxy},
  build:{manifest:true,rollupOptions:{input:['index.html','invite.html'],output:{manualChunks:{calendar:['lunar-javascript'],vue:['vue']}}}},
});
