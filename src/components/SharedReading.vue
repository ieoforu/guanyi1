<script setup>
import { onMounted, ref } from 'vue';
const props = defineProps({ token: String });
const content = ref('正在打开解读…');
onMounted(async () => {
  try {
    const res = await fetch('/api/share', {
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'error',
      headers: { 'X-Guanyi-Share': props.token },
    });
    const data = await res.json();
    if (!res.ok || !data.text) throw Error();
    content.value = data.text;
  } catch {
    content.value = '无法打开这份解读。链接可能已过期或已被撤销。';
  }
});
</script>
<template>
  <main class="shared">
    <header>观 易　 /　只读分享</header>
    <h1>紫微解读</h1>
    <p aria-live="polite">{{ content }}</p>
    <footer>由分享者选编，内容可能包含 AI 解读，仅供参考。</footer>
  </main>
</template>
<style scoped>
.shared {
  width: min(90%, 650px);
  margin: auto;
  padding: 10vh 0;
  line-height: 2;
  color: #dfd5c6;
  font-size: 16px;
}
header,
footer {
  font-size: 13px;
  letter-spacing: 0.08em;
  color: #c2a678;
}
h1 {
  font: 32px var(--serif);
  letter-spacing: 0.12em;
  color: #ffebc6;
  margin: 24px 0;
}
p {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  padding: 28px 0;
  border-block: 1px solid #dfbf892e;
  margin: 22px 0;
}
</style>
