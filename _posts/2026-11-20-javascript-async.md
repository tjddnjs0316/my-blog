---
layout: post
title: "왜 순서대로 실행되지 않을까? (비동기)"
date: 2026-11-20 21:00:00 +0900
categories: [Frontend]
tags: [javascript, async, promise, fetch]
mermaid: true
---

[분식집]({% post_url 2026-11-18-dom-event %}) 이야기가 이어진다. 떡볶이 하나 조리하는 데 3초가 걸린다. 자바스크립트는 한 번에 한 가지 일만 한다. 그럼 떡볶이가 끓는 3초 동안 주문은 누가 받을까?

그냥 3초를 붙잡아 두면 아무도 못 받는다. 0.1초 뒤에 울리라고 해 둔 타이머조차 3초가 지나서야 울렸다. `setTimeout`으로 "3초 뒤에 알려 줘"라고 맡기면 그 사이에 주문 7개를 받고 떡볶이가 나온다.

```mermaid
flowchart LR
    A[setTimeout 호출] --> B[브라우저가 시간을 잰다]
    B --> C[시간이 되면 대기줄에 넣는다]
    D[지금 실행 중인 코드] --> E{모두 끝났나?}
    C --> E
    E -->|끝났으면| F[대기줄의 함수 실행]
```

맡긴 일은 줄을 서고, 지금 하는 일이 끝나야 차례가 온다. 그래서 0초로 맡겨도 바로 실행되지 않는다. 9월부터 코드는 위에서 아래로 읽는 거라고 배웠는데 처음으로 그 말이 안 맞는 곳이 나왔다.

## 5초 배달이 4초에 왔다

배달 타이머를 돌리면서 시계로 재 봤다. 4초에 "배달 도착까지 1초"와 "배달 완료"가 같이 나왔다.

```js
let count = 1;

const interval = setInterval(() => {
    console.log(`배달 도착까지 ${5 - count} 초`);
    count++;

    if(count == 5) {
        clearInterval(interval);
        console.log('배달 완료~~~🛒');
    }
} , 1000);
```

1에서 시작해서 출력하고 나서 더하니, 네 번째에 이미 5가 된다. 벤치프레스를 `count = 0`부터 세서 [한 개 더 했던 반복문]({% post_url 2026-09-29-java-condition-loop %})의 반대 버전이다. 헷갈리지 않게 남은 시간을 직접 세기로 했다. (예시 코드)

```js
let left = 5;

const interval = setInterval(() => {
    left--;

    if (left === 0) {
        clearInterval(interval);
        console.log('배달 완료~~~🛒');
        return;
    }
    console.log(`배달 도착까지 ${left} 초`);
} , 1000);
```

이제 정확히 5초에 온다. `clearInterval`을 안 부르면 배달이 끝나도 계속 세고 있다.

## 안으로, 안으로

1초마다 10포인트를 쌓는데 앞의 결과가 있어야 다음을 할 수 있다. 끝나면 할 일을 함수로 넘기다 보면 이렇게 된다.

```js
pointCallback(0 , point => {
    pointCallback(point, point => {
        pointCallback(point , point => {
            // 계속 안으로 들어간다
        })
    })
});
```

다섯 번만 해도 오른쪽으로 한참 간다. Promise를 쓰면 `.then()`으로 아래로 펼 수 있고, `async/await`를 쓰면 평범한 코드처럼 보인다.

```js
try {
    let point = await earnPoint(0);
    console.log(`${point}P`);
    point = await earnPoint(point);
    // ... 반복
} catch(e) {
    console.log(e , '발생!!!')
}
```

실패하면 바로 `catch`로 넘어간다. 여섯 번째에 "적립 한도 초과"가 나고 그 아래 줄은 실행되지 않았다. 자바의 `try-catch`와 똑같이 읽혀서 반가웠다.

그날 주석에는 이걸 "동기 방식으로 동작하게 만든다"고 적었는데, 정확히는 순서대로 적을 수 있게 해 주는 것이다. 기다리는 건 그 함수뿐이고 화면은 계속 움직인다.

줄마다 `await`를 붙이다 보면 기다릴 필요 없는 것까지 기다리게 된다. 서로 상관없는 1초짜리 세 개를 하나씩 기다리니 3039ms, `Promise.all`로 한꺼번에 시작하니 1002ms였다. (예시 코드)

```js
await Promise.all([earnPoint(0), earnPoint(0), earnPoint(0)]);
```

## 없는 주소인데 성공이라고 한다

마지막은 서버에서 리뷰를 가져오는 `fetch`다.

```js
const data = fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
const res = await data;
const reviews = await res.json();
console.log(reviews[0].title);
```

잘 나온다. 이제 할 일은 정해져 있다. 주소를 `postss`로 틀리게 바꿔 봤다.

```
ok false 404
Cannot read properties of undefined (reading 'title')
```

404인데 `catch`로 안 가고 그다음 줄까지 내려가서, `title`을 못 읽는다는 엉뚱한 에러가 났다. `fetch`는 응답이 오기만 하면 404든 500이든 성공으로 친다. 상태 코드를 [내가 직접 봐야 한다]({% post_url 2026-10-29-spring-exception-interceptor %}). 서버를 만들 때 200으로 잘못 보내던 숫자를, 이번에는 받는 쪽에서 안 보고 있었던 것이다. (예시 코드)

```js
async function getReviews() {
    try {
        const res = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=5');
        if (!res.ok) throw new Error(`요청 실패: ${res.status}`);

        const reviews = await res.json();
        console.log(reviews[0].title);
    } catch (e) {
        console.log(e.message);
    }
}
```

이제 "요청 실패: 404"라고 제대로 말한다.

여기까지가 순수한 자바스크립트다. 요소를 찾고, 이벤트를 걸고, 데이터를 받아서 하나하나 바꿔 넣는다. 손이 많이 간다 싶으면 도구가 나올 차례다. 다음 주부터 [리액트]({% post_url 2026-11-23-react-jsx %})다.

## 더 학습하면 좋은 개념

- **마이크로태스크 큐**: `setTimeout`을 0초로 해도 Promise의 다음 일이 먼저 실행된다. 실행 순서를 예측할 때 필요하다.
- **Promise.allSettled**: 하나가 실패해도 나머지 결과를 받을 수 있다. `Promise.all`은 하나라도 실패하면 전체가 실패한다.
- **CORS**: 다른 주소의 서버에 요청할 때 브라우저가 확인하는 규칙이다. 직접 만든 백엔드와 연결할 때 만나게 된다.

## 참고 자료

- [MDN - setTimeout()](https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout)
- [MDN - setInterval()](https://developer.mozilla.org/en-US/docs/Web/API/Window/setInterval)
- [MDN - 자바스크립트 실행 모델](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Execution_model)
- [MDN - Promise 사용하기](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises)
- [MDN - async function](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/async_function)
- [MDN - Fetch API 사용하기](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
