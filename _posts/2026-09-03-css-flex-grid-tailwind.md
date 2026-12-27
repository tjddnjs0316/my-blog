---
layout: post
title: "카드 3장이 왜 한 줄에 안 들어갈까? (Flex와 Grid)"
date: 2026-09-03 21:00:00 +0900
categories: [Frontend]
tags: [css, flexbox, grid, tailwind]
mermaid: true
---

[전날]({% post_url 2026-09-02-html-form-css-selector %}) 남겨 둔 질문이 하나 있었다. 왜 `.class3`로 준 색이 `#id3`에 밀렸을까? 9월 3일 수업은 그 답에서 시작해서, 쇼핑몰의 "오늘의 추천 상품" 화면을 만드는 데까지 갔다.

## 나중에 적었는데 왜 질까?

나중에 적은 규칙이 이기는 건 우선순위가 같을 때 이야기였다. 선택자마다 힘이 다르다.

```mermaid
flowchart LR
    A["!important"] --> B[인라인 style] --> C[아이디] --> D[클래스] --> E[태그] --> F["전체 선택자"]
```

왼쪽일수록 강하다. `#id3`는 아이디고 `.class3`는 클래스라서 순서와 상관없이 진 것이다. 실습에서는 `!important`까지 붙여 봤다. 인라인으로 준 초록색도 이기고 클래스의 darkorange가 나왔다. 편해 보이지만 한 번 쓰면 그걸 이기려고 또 `!important`를 쓰게 된다.

## 혼자 785px을 차지한 카드

`div`는 한 줄을 통째로 차지해서 카드가 아래로만 쌓인다. 옆으로 놓으려고 카드를 감싸는 상자에 `display: flex`를 줬다.

```css
.card-list {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: flex-start;
    gap: 20px;
    flex-wrap: wrap;
}
```

그런데 넓은 화면에서도 세 번째 카드가 혼자 아랫줄로 떨어졌다. 속성을 이것저것 바꾸기 전에 브라우저 너비 약 1246px에서 카드 너비를 재 봤다. 모니터와 마우스는 214px인데, 설명 글이 긴 노트북 거치대 카드가 **785px**이었다.

카드에 너비를 정해 주지 않아서 글이 긴 카드가 옆으로 쭉 늘어난 것이다. 셋을 더하면 화면보다 넓으니 `flex-wrap: wrap`이 마지막 카드를 다음 줄로 내렸다. Flex는 시킨 대로 했다. 너비를 정해 주니 한 줄에 들어왔다. (예시 코드)

```css
.card-list .card {
    width: 214px;
    box-sizing: border-box; /* 안쪽 여백과 테두리까지 214px에 포함 */
}
```

`justify-content`를 "가로 정렬"이라고 외우면 틀린다는 것도 여기서 알았다. 정확히는 주축 정렬이라서 `flex-direction: column`이면 세로 정렬이 된다.

## 창을 좁히면 삐져나오는 카드

같은 화면을 Grid로도 만들었다. Flex가 한 줄로 세우는 방식이라면 Grid는 칸을 먼저 그려 두고 넣는 방식이다.

```css
.grid-list {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 20px;
}
```

`1fr`은 남은 공간을 나눈 한 몫이다. 넓은 화면에서는 완벽했는데, 창을 518px쯤으로 좁히니 가로 스크롤이 생겼다. 재 보니 페이지 너비가 690px이었다. `repeat(3, 1fr)`은 아무리 좁아도 세 칸을 지키고, 이미지 자리가 180px로 고정이라 카드가 214px보다 작아질 수 없었다.

칸 수를 내가 정하지 않고 맡기면 된다. (예시 코드)

```css
.grid-list {
    grid-template-columns: repeat(auto-fit, minmax(214px, 1fr));
}
```

"최소 214px을 지키면서 들어가는 만큼 만들어라"는 뜻이다. 같은 창에서 두 칸으로 바뀌고 스크롤도 사라졌다. 상품 목록처럼 칸이 필요하면 Grid, 메뉴처럼 한 줄이면 Flex가 편했다.

## 띄어쓰기 하나로 달라지는 hover

카드에 마우스를 올리면 살짝 떠오르게 했다.

```css
.card {
    transition: all 0.3s;
}

.card:hover {
    transform: translate(0, -8px) scale(1.05);
    box-shadow: 0 8px 20px rgba(0, 0, 0, 0.12);
}
```

`.card:hover`는 붙여 써야 한다. `.card :hover`처럼 띄우면 카드가 아니라 카드 안쪽 요소를 가리킨다. 전날 자손과 후손에서 본 그 띄어쓰기다. `transition`은 `:hover`가 아니라 원래 규칙에 써야 마우스를 뗄 때도 부드럽게 돌아온다.

## 같은 화면을 Tailwind로

마지막으로 똑같은 화면을 Tailwind로 다시 만들었다. CSS 파일 없이 미리 만들어진 클래스를 HTML에 바로 붙인다.

```html
<div class="bg-white border border-gray-200 rounded-lg p-4 transition
            hover:bg-gray-50 hover:-translate-y-2 hover:scale-105 hover:shadow-lg">
```

`p-4`의 4는 4px이 아니라 4 × 4px, 즉 16px이다. 두 화면의 실제 값을 비교하니 여백, 모서리, 간격, 글자 크기가 똑같았다. 다른 건 두 가지였다. 전환 시간이 0.3초가 아니라 0.15초였고, 깜빡이는 NEW 배지는 옮기지 않아 멈춰 있었다.

직접 CSS를 쓴 다음에 Tailwind를 만난 게 다행이다. 순서가 반대였으면 `p-4`가 무엇을 줄인 말인지 몰랐을 것이다. 이때 눈에 익은 `gray-800` 같은 색 이름이 [바로 다음 날]({% post_url 2026-09-04-ai-design-clone %}) 뜻밖의 단서가 됐다.

## 더 학습하면 좋은 개념

- **미디어 쿼리(`@media`)**: 화면 크기별로 다른 스타일을 준다. 창을 좁혔을 때의 문제를 더 세밀하게 다룰 수 있다.
- **`flex-grow`, `flex-shrink`, `flex-basis`**: 남거나 모자란 공간을 어떻게 나눌지 정한다. 785px 카드가 왜 늘어났는지 더 깊이 이해할 수 있다.
- **Tailwind의 반응형 접두사(`md:`, `lg:`)**: 미디어 쿼리를 클래스 하나로 쓸 수 있다.

## 참고 자료

- [MDN - 명시도(Specificity)](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity)
- [MDN - Flexbox의 기본 개념](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Flexible_box_layout/Basic_concepts)
- [MDN - Grid의 기본 개념](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Basic_concepts)
- [MDN - CSS transition 사용하기](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Transitions/Using)
- [Tailwind CSS - 유틸리티 클래스로 스타일링하기](https://tailwindcss.com/docs/styling-with-utility-classes)
