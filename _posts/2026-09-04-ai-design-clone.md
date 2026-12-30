---
layout: post
title: "AI가 뽑아준 색상표, 진짜 그 사이트 색일까?"
date: 2026-09-04 21:00:00 +0900
categories: [AI, HTML·CSS]
tags: [ai-agent, design-system, css, playwright]
mermaid: true
---

상품 카드 세 장을 [손으로 직접 놓아 본]({% post_url 2026-09-03-css-flex-grid-tailwind %}) 다음 날, 이번에는 AI 에이전트에게 화면을 맡기는 실습을 했다. 중고거래 서비스 **당근**의 상품 목록 화면을 따라 만드는 것이었다. 결과 문서에는 색상표가 깔끔하게 정리되어 있었고, 상태 칸에는 "확정"이라고 적혀 있었다.

이번에 그 색상표를 검사해 봤다. 12가지 중 11가지가 가짜였다.

> 이 실습은 학습용이다. 만든 화면은 배포하지 않았고, 원본의 로고와 사진은 이 글에도 넣지 않았다.

## 눈대중을 없애려고 나눈 세 단계

색과 간격을 눈으로 맞추지 않으려고 일을 나눴다.

```mermaid
flowchart LR
    A["실제 사이트 4페이지"] -->|extract-design.js| B["tokens.json<br/>측정한 값"]
    B -->|ui-designer| C["design-system.md<br/>정리한 값"]
    C -->|web-publisher| D["index.html<br/>style.css"]
```

먼저 스크립트가 브라우저를 열어 실제 색과 크기를 잰다. `ui-designer` 에이전트는 그 값을 읽어 규칙으로 정리하고, `web-publisher` 에이전트는 정리된 규칙만 보고 화면을 만든다. 정리하는 쪽은 파일을 못 고치고, 만드는 쪽은 원본 사이트를 못 본다. 각자 맡은 일만 하게 한 것이다.

에이전트에게는 "표에 없는 색을 쓰지 않는다. 지어내지 않는다"는 규칙도 적어 줬다.

## 비슷한데 다 다르다

그런데 측정값과 문서를 나란히 놓으니 이랬다.

| 용도 | 실제로 측정한 색 | 문서에 적힌 색 |
|---|---|---|
| 강조색(주황) | `#FF6600` | `#FF6B3C` |
| 본문 글자 | `#1A1C20` | `#1F2937` |
| 보조 글자 | `#555D6D` | `#6B7280` |

눈으로 보면 넘어갈 만큼 비슷하다. 하나씩 대조하는 대신 코드로 검사했다.

```js
const fs = require('fs');
const measured = JSON.parse(fs.readFileSync('tokens.json', 'utf8')).colors;
const doc = fs.readFileSync('design-system.md', 'utf8');
const colors = [...new Set(doc.match(/#[0-9A-F]{6}\b/gi).map(c => c.toUpperCase()))];
colors.forEach(c => console.log(c, measured[c] ? '측정값에 있음' : '없음'));
```

측정값에 있는 색은 흰색 하나뿐이었다.

## 어디서 본 색인데

`#1F2937`이 낯익었다. 바로 전날 Tailwind 실습에서 쓴 글자색이다. 찾아보니 11개 중 8개가 Tailwind v3의 기본 색상표와 똑같았다. `#1F2937`은 gray-800, `#6B7280`은 gray-500, `#DC2626`은 red-600이다. 측정한 값 대신 흔히 쓰이는 값으로 채운 것으로 보인다.

에러나 성공 같은 상태 색은 목록 화면에 없으니 못 쟀을 수도 있다. 하지만 글자색은 분명히 측정되어 있었다. 전날 직접 써 보지 않았으면 나도 못 알아봤을 것이다.

그럼 측정한 쪽은 멀쩡했을까? 규칙에는 "회사가 직접 공개한 토큰을 1순위로 믿는다"고 되어 있었다. 토큰은 `--brand` 같은 이름이 붙은 디자인 값이다. 그 토큰 583개를 열어 보니 이름만 있고 값이 없었다.

```json
"--carotene-color-palette-gray-400": {
  "pages": [1, 2, 4],
  "classification": "System"
}
```

스크립트가 값을 모아 놓고 저장할 때 빠뜨린 것이다. AI가 지어낸 것도 문제지만, 가장 믿어야 할 자료가 비어 있는데 나도 열어 보지 않았다. 저장하는 곳에 한 줄을 더하고, `--brand: #FF6600`만 있는 작은 페이지로 시험하니 값이 같이 저장됐다.

```js
output[key][value] = {
  ...(info.value !== undefined && { value: info.value }), // 추가한 줄
  count: info.count,
  pages: Array.from(info.pages).sort((a, b) => a - b),
  classification
};
```

마지막 화면은 한술 더 뜬다. 최종 결과물은 상품 목록이 아니라 방향을 바꿔 만든 가상의 소개팅 앱 '여운'이었다. `style.css`에 쓰인 19가지 색 중 문서에 있는 색은 이번에도 흰색뿐이었다. 만들 것이 바뀌었는데 기준 문서는 그대로 둔 것이다.

## 규칙을 적는 것과 지켜졌는지 보는 것

"지어내지 않는다"고 적어 두면 지킬 줄 알았는데, 적는 것만으로는 부족했다. 색이나 숫자처럼 비교할 수 있는 것은 열 줄짜리 코드로도 확인할 수 있다. 다음 단계로 넘기기 전에 자료가 비어 있지 않은지, 만든 것이 자료와 맞는지 한 번씩 재 봤어야 했다.

Git에서는 상태를 안 보고 커밋했고, 이번에는 결과를 안 보고 다음 단계로 넘겼다. 도구가 AI로 바뀌어도 빠뜨린 것은 비슷하다. 그런데 며칠 뒤에는 색이 아니라 [말뜻이 바뀌었다]({% post_url 2026-09-08-ai-product-planning %}). 이건 코드로도 검사할 수 없었다.

## 더 학습하면 좋은 개념

- **디자인 토큰**: 색과 간격에 이름을 붙여 관리하는 방법이다. 디자이너와 개발자가 같은 값을 쓰게 해 준다.
- **CSS 변수(`--이름`)**: 토큰을 CSS에서 실제로 쓰는 방법이다. 값을 한 곳에서만 바꾸면 전체가 바뀐다.
- **AI 결과 검증 자동화**: 사람이 매번 눈으로 볼 수는 없으니, 규칙을 검사하는 코드를 같이 두는 방식이다.

## 참고 자료

- [Claude Code 공식 문서 - 서브에이전트](https://code.claude.com/docs/en/sub-agents)
- [Playwright 공식 문서 - 페이지에서 코드 실행하기](https://playwright.dev/docs/evaluating)
- [Tailwind CSS v3 - 기본 색상표](https://v3.tailwindcss.com/docs/customizing-colors)
- [MDN - CSS 변수 사용하기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties)
