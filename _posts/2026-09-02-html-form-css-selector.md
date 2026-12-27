---
layout: post
title: "분명히 색을 줬는데 왜 안 바뀔까? (CSS 선택자)"
date: 2026-09-02 21:00:00 +0900
categories: [Frontend]
tags: [html, css, form, selector]
mermaid: true
---

[전날의 빌드 실패]({% post_url 2026-09-01-html-basic-tags-practice %})는 적어도 실패했다고 알려 줬다. 9월 2일에는 강사님이 강조하신 **폼 태그**를 끝내고 바로 **CSS 선택자**로 넘어갔는데, 이번에 그날 파일을 다시 열어 보니 세 군데가 틀려 있었다. 셋 다 에러는 없다. HTML과 CSS는 틀려도 조용히 넘어간다.

## 남자이면서 여자일 수 있는 폼

폼은 사용자가 입력한 값을 서버로 보내는 태그다. `action`에 받을 주소를, `method`에 보내는 방식을 적는다. `get`은 주소 뒤에 `?이름=값`으로 붙고 `post`는 요청 본문에 담긴다. 수업 때 "post는 데이터가 감춰진다"고 메모해 뒀는데, 주소창에 안 보일 뿐 암호화되는 건 아니라고 고쳐 적었다.

회원가입 폼을 눌러 보다가 이상한 걸 발견했다. 성별에서 남성과 여성이 둘 다 선택된다.

```html
<input id="male" type="radio" name="gender1" value="남성">
<label for="male">남성</label>
<input id="female" type="radio" name="gender" value="여성">
<label for="female">여성</label>
```

한쪽은 `gender1`, 한쪽은 `gender`다. 라디오 버튼은 `name`이 같은 것끼리 한 묶음이 되고 그 안에서만 하나가 선택된다. 이름이 다르니 브라우저는 서로 상관없는 버튼으로 봤다. `gender`로 맞추니 하나만 선택됐다.

글자 하나 차이로 짝이 안 맞는 이 실수는 나중에 스프링에서도, 리액트에서도 또 나온다. 그때마다 증상은 다른데 원인은 이름이다.

폼에서 같이 확인한 것도 적어 둔다. `<button>`은 타입을 안 쓰면 `submit`이라서 누르는 순간 폼이 전송된다. 전송용이 아니면 `type="button"`을 꼭 적어야 한다.

## 보라색을 줬는데 빨간색이 나온다

이제 CSS다. `li`에 보라색을 줬는데 화면에는 빨간색으로 나왔다.

```css
/* 전체 선택자 테스트 */
* *{color:red} */
/* 태그 선택자 텍스트 */
li{color:blueviolet}
```

둘째 줄은 주석으로 막아 둔 줄처럼 보인다. 그런데 맨 앞이 `/*`가 아니라 `*`다. 슬래시 하나가 빠졌다.

그래서 `* *{color:red}`가 진짜 규칙으로 살아남아 글자가 빨개졌다. 여기서 끝이 아니다. 뒤에 남은 `*/`가 다음 줄에 붙어 `*/ li`라는 말이 안 되는 선택자가 됐고, 브라우저는 `li` 규칙을 통째로 버렸다. 실제로 브라우저가 읽은 규칙 목록을 뽑아 보니 `li` 규칙이 아예 없었다. 슬래시를 채우자 `li` 11개가 한꺼번에 보라색이 됐다.

그런데 `li` 2개는 고치기 전에도 후에도 초록 글자에 노란 배경 그대로였다. 둘 다 `id="id3"`이다. `id`는 한 페이지에 하나만 있어야 하는데 클래스를 연습하는 줄에도 같은 `id`를 줘서, `.class3`로 준 색이 `#id3`에 밀렸다. 왜 밀리는지는 다음 날 배웠다.

## 선택자 6개를 썼는데 전부 같은 색

마지막은 속성 선택자다. `div` 네 개에 선택자를 여섯 개나 적용했는데 결과는 모두 orchid 한 색이었다.

```html
<div name="name1 name5 name6" class="div-class">div1</div>
<div name="name2" class="div-class">div2</div>
<div name="name3" class="div-class">div3</div>
<div name="name4" class="class-div">div4</div>
```

하나가 틀렸나 싶어서 선택자를 하나씩만 켜고 무엇이 잡히는지 확인했다. 아래는 `selector.css`에 적힌 순서다.

| 기호 | 의미 | 준 색 | 선택된 요소 |
|---|---|---|---|
| `=` | 값이 정확히 일치 | orange | div2 |
| `~=` | 띄어쓰기로 나눈 단어 중 일치 | yellow | div1 |
| 파이프(OR 기호) + `=` | 값이 같거나 `값-`으로 시작 | chartreuse | div4 |
| `^=` | 값으로 시작 | blueviolet | 전부 |
| `$=` | 값으로 끝 | white | div1, div2, div3 |
| `*=` | 값을 포함 | orchid | 전부 |

여섯 개 모두 멀쩡했다. 다만 우선순위가 같으면 나중에 적은 규칙이 이긴다. 맨 마지막 `div[class*=div]`가 네 개를 전부 잡으니 앞에서 뭘 칠했든 orchid로 덮였다.

```mermaid
flowchart LR
    A[한 요소에 규칙이 여러 개] --> B{우선순위가 다른가?}
    B -->|예| C[우선순위가 높은 규칙 적용]
    B -->|아니오| D[나중에 적은 규칙 적용]
```

자손과 후손도 헷갈리기 쉬웠다. `#test1>ul>li`로 적었더니 아무것도 안 잡혔다. `ul`이 `#test1` 바로 아래가 아니라 `div` 안에 한 겹 더 들어가 있었기 때문이다. `>`는 바로 아래만, 띄어쓰기는 깊이와 상관없이 안쪽을 모두 찾는다. 이 띄어쓰기 하나가 다음 날 카드에 마우스를 올릴 때 다시 중요해진다.

## 조용한 실수를 찾는 법

세 가지를 고치는 데 걸린 시간보다 찾는 데 걸린 시간이 길었다. 코드만 들여다보면 다 맞아 보이기 때문이다. 개발자 도구(F12)를 열면 어떤 규칙이 적용됐고 어떤 규칙에 취소선이 그어졌는지 바로 나온다. 에러 메시지를 읽는 것이 지난주 숙제였다면, 메시지가 없을 때 어디를 볼지 아는 것이 이번 숙제다.

[다음 날]({% post_url 2026-09-03-css-flex-grid-tailwind %})은 색이 아니라 위치였다. 카드 세 장을 나란히 놓는데 한 장이 자꾸 아래로 떨어졌다.

## 더 학습하면 좋은 개념

- **CSS 명시도(Specificity)**: 여러 규칙이 겹칠 때 누가 이기는지 계산하는 방법이다. `#id3`가 `.class3`를 이긴 이유다.
- **폼 유효성 검사(`required`, `pattern`)**: 서버로 보내기 전에 잘못된 입력을 걸러 준다. 우회할 수 있어서 서버 검사도 필요하다.
- **HTTP 메서드(GET, POST)**: 폼의 `method`는 나중에 서블릿과 스프링에서 그대로 다시 나온다.

## 참고 자료

- [MDN - form 요소](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/form)
- [MDN - input type="radio"](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/radio)
- [MDN - button 요소](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button)
- [MDN - 속성 선택자](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/Attribute_selectors)
