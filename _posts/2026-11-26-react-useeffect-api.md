---
layout: post
title: "포켓몬을 화면에 불러오기 (useEffect, API)"
date: 2026-11-26 21:00:00 +0900
categories: [Frontend]
tags: [react, useeffect, fetch, api]
mermaid: true
---

[체력이 -200이던 피카츄]({% post_url 2026-10-07-java-encapsulation %})를 만든 지 한 달 반 만에 진짜 포켓몬을 불러왔다. 번호를 넘기면 그림과 이름과 타입이 나오는 도감이다. 잘 된다.

그런데 그 바로 앞에 만든 회원 목록은 열어 두고 아무리 기다려도 "불러오는 중..."이었다.

## 부르질 않았는데 어떻게 나와요

```jsx
useEffect(() => {
    async function loadUsers() {
        const res = await fetch("https://jsonplaceholder.typicode.com/users");
        const json = await res.json();
        setUsers(json);
    }
}, []);
```

서버가 느린가 싶어 네트워크 탭을 열었는데 요청이 0번이다. 늦는 게 아니라 보낸 적이 없다. 코드를 다시 읽으니 `loadUsers`를 만들기만 하고 부르는 줄이 없다.

[9월 30일]({% post_url 2026-09-30-java-method-call %})에 `methodB()`를 만들어 놓고 "부르질 않았는데 어떻게 나와요"라고 주석을 달았던 그 실수다. 두 달이 지나고 언어도 바뀌었는데 똑같다. 그때는 화면이 비어 있어서 바로 이상한 줄 알았고, 이번에는 "불러오는 중..."이라는 그럴듯한 글자가 있어서 기다리고 있었다.

```jsx
        setUsers(json);
    }
    loadUsers();
}, []);
```

한 줄을 넣으니 회원 카드 10개가 나왔다. 허탈한 건 프로젝트의 린트를 돌려 보니 정확히 이걸 알려 주고 있었다는 점이다.

```
src/chap/06_fetch.jsx: Function 'loadUsers' is declared but never used.
```

자바 컴파일러도 안 알려 주던 걸 `npm run lint`는 알고 있었다. 안 돌렸을 뿐이다.

## 언제 다시 실행할까?

`useEffect`는 화면을 그린 다음에 할 일을 적는 곳이고, 뒤의 배열이 언제 다시 할지를 정한다. 셋을 만들어 버튼과 입력창을 만지면서 비교했다. `[]`는 처음 한 번, `[count]`는 `count`가 바뀔 때마다 실행된다. 배열을 아예 빼면 글자 하나를 칠 때마다 실행된다. 그 안에서 데이터를 받아 state를 바꾼다면, 다시 그리고 다시 받는 일이 끝없이 돈다.

```mermaid
sequenceDiagram
    participant U as 화면
    participant C as 컴포넌트
    participant A as API 서버
    C->>U: "불러오는 중..." 표시
    C->>A: useEffect에서 fetch
    A-->>C: 데이터
    C->>C: state에 저장
    C->>U: 목록으로 다시 그리기
```

## 숨겨도 도는 시계

현재 시간을 보여주는 타이머는 빈칸으로 남아 있어서 이번에 채웠다. (예시 코드)

```jsx
useEffect(() => {
    const timer = setInterval(() => {
        console.log('tick');
        setTime(new Date().toLocaleTimeString());
    }, 1000);

    return () => clearInterval(timer);
}, []);
```

마지막 `return`이 없으면 어떻게 되는지 봤다. 타이머를 숨겼는데도 콘솔에 `tick`이 3초에 세 번 찍힌다. 다시 켰다가 숨기니 3초에 여섯 번이다. 화면에서 사라져도 뒤에서는 계속 돌고, 켤 때마다 하나씩 늘어난다. `return`한 함수는 컴포넌트가 사라질 때 불려서 정리를 맡는다. 파일도, DB 연결도, [배달 타이머]({% post_url 2026-11-20-javascript-async %})도 그랬듯이 연 것은 닫아야 한다.

## 3번을 눌렀는데 2번이 나온다

도감은 번호가 바뀔 때마다 새로 요청한다.

```jsx
useEffect(() => {
    let ignore = false;

    async function loadPokemon() {
        const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const json = await res.json();
        if (!ignore) setPokemon(json);
    }
    loadPokemon();

    return () => { ignore = true; };
}, [id])
```

`ignore`가 왜 필요한지 몰라서 일부러 상황을 만들었다. 2번 포켓몬의 응답만 2.5초 늦게 오게 해 놓고, 1번에서 3번까지 빠르게 넘겼다. 확인하는 코드를 다 빼니 화면에는 No.3이라고 적혀 있는데 2번 `ivysaur`가 서 있었다. 3번이 먼저 도착하고, 늦게 온 2번이 덮어쓴 것이다.

요청한 순서대로 답이 온다는 보장이 없다. `ignore`가 있으면 번호를 넘길 때 이전 요청에 "넌 이제 됐어"라고 표시해 두고, 늦게 온 답은 버린다. 다시 해 보니 3번 `venusaur`가 제대로 나왔다.

## 1026번째 포켓몬

1번에서는 "이전" 버튼이 막혀 있는데 "다음"에는 끝이 없었다. 마지막인 1025번에서 한 번 더 누르니 익숙한 글자가 나왔다. "불러오는 중...".

이번에는 요청은 갔다. 서버는 404와 함께 `Not Found`라고 답했다. [`fetch`는 404도 성공으로 친다]({% post_url 2026-11-20-javascript-async %})는 걸 엿새 전에 확인해 놓고 `res.ok`를 안 봤다. (예시 코드)

```jsx
const [error, setError] = useState('');

async function loadPokemon() {
    setError('');
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
    if (!res.ok) {
        if (!ignore) setError(`${id}번 포켓몬을 불러오지 못했습니다. (${res.status})`);
        return;
    }
    const json = await res.json();
    if (!ignore) setPokemon(json);
}
```

"1026번 포켓몬을 불러오지 못했습니다. (404)"가 나오고, 이전을 누르면 1025번으로 돌아온다.

안 보낸 것과 실패한 것이 화면에서는 똑같이 "불러오는 중..."이었다. 로딩 화면을 만들 때는 실패했을 때의 화면도 같이 만들어야 한다.

작은 것도 하나 고쳤다. 이상해씨의 타입이 `grasspoison`이라고 나왔다. 풀과 독인데 `span` 두 개가 띄어쓰기 없이 붙어서 새로운 타입이 탄생했다 ㅋㅋ 이름만 모아 `join(', ')`으로 이으니 `grass, poison`이 됐다.

린트가 실수를 미리 알려 주는 걸 보고 나니, 이런 걸 더 많이 해 주는 도구가 있으면 좋겠다 싶다. 다음 주에 배운 게 [그런 도구였다]({% post_url 2026-11-30-typescript-basic %}).

## 더 학습하면 좋은 개념

- **커스텀 훅**: 로딩, 에러, 데이터를 다루는 코드를 `usePokemon()`처럼 묶는다. 화면마다 같은 코드를 반복하지 않아도 된다.
- **TanStack Query**: 받은 데이터를 저장해 두고 재사용한다. 이미 본 포켓몬을 다시 요청하지 않게 할 수 있다.
- **AbortController**: 늦은 응답을 버리는 대신 요청 자체를 취소한다. `ignore`의 다음 단계다.

## 참고 자료

- [React - useEffect](https://ko.react.dev/reference/react/useEffect)
- [React - Effect로 동기화하기](https://ko.react.dev/learn/synchronizing-with-effects)
- [React - Effect가 필요하지 않은 경우](https://ko.react.dev/learn/you-might-not-need-an-effect)
- [MDN - Fetch API 사용하기](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch)
- [oxlint - no-unused-vars](https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-unused-vars)
- [PokéAPI](https://pokeapi.co/)
