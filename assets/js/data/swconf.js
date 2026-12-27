---
# 테마의 같은 파일을 대신한다.
# 예전에 브라우저에 저장된 화면을 지우고, 알림의 업데이트 버튼을 누르지 않아도 바로 새 화면으로 바꾼다.
# 이 파일이 있으면 _config.yml의 pwa.cache.enabled를 true로 바꿔도 저장 기능은 켜지지 않는다.
layout: null
permalink: /assets/js/data/swconf.js
---
const swconf = { purge: true };
self.skipWaiting();
