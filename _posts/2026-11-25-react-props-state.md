---
layout: post
title: "값을 바꿨는데 화면은 왜 그대로일까? (props, state)"
date: 2026-11-25 21:00:00 +0900
categories: [Frontend]
tags: [react, props, state, usestate]
mermaid: true
---

[어제의 카드]({% post_url 2026-11-24-react-component %})는 조성원 전용이었다. props로 값을 넘기니 같은 카드로 강감찬도 보여줄 수 있게 됐다.

```jsx
function Profile({name, age}) {
    return <h3>{name}님은 {age}살입니다.</h3>;
}

<Profile name="조성원" age={25}/>
<Box><Profile name="강감찬" age={30}/></Box>
```

9월에 [더하기를 메서드로 묶고 값을 넘기던 것]({% post_url 2026-09-30-java-method-call %})과 같다. 여기까지는 쉬웠다. 문제는 화면에 있는 숫자를 바꾸는 것부터였다.

## 콘솔은 3, 화면은 0

```jsx
let count = 0;

const onClickPlusOne = () => {
    count = count + 1;
    console.log(`count: ${count}`);
};
```

버튼을 세 번 눌렀다.

```
렌더링!
count: 1
count: 2
count: 3
```

변수는 분명히 3인데 화면은 0이다. "렌더링!"은 컴포넌트가 실행될 때 찍히는 글자인데 처음 한 번뿐이다. 값은 바뀌었지만 리액트에게 다시 그리라고 말한 사람이 없다. 자바스크립트로 DOM을 만질 때는 바꾸고 나서 내가 직접 `textContent`에 넣어 줬다. 이제 그 일을 리액트가 하는 대신, 바뀌었다고 알려 줘야 한다.

```jsx
const [count , setCount] = useState(0);

const onClickPlusOne = () => {
    setCount(count + 1);
};
```

```mermaid
flowchart LR
    A[버튼 클릭] --> B["setCount(1)"]
    B --> C[컴포넌트 함수를 다시 실행]
    C --> D[count가 1인 새 화면]
    D --> E[바뀐 부분만 DOM에 반영]
```

`setCount`가 저장과 알림을 같이 한다. 함수가 통째로 다시 실행되니 `let count = 0`이었으면 매번 0으로 돌아가겠지만, `useState`의 값은 리액트가 따로 기억해 준다.

## 세 번 더했는데 1

```jsx
setCount(count + 1);
setCount(count + 1);
setCount(count + 1);
```

3을 기대했는데 1이 됐다. 다음 줄에서 `count`를 찍어 봐도 여전히 0이다. `setCount`를 불러도 지금 실행 중인 함수의 `count`는 안 바뀐다. 세 줄 모두 `0 + 1`을 저장한 셈이다.

쿠키를 [담자마자 읽어서 한 박자 늦던 것]({% post_url 2026-10-23-servlet-cookie-session-filter %})과 느낌이 비슷하다. 새 값은 다음번에 온다. 앞의 결과에 이어서 계산하려면 함수를 넘긴다.

```jsx
setCount(prev => prev + 1);
setCount(prev => prev + 1);
setCount(prev => prev + 1);
```

이러면 3이 된다. 두 경우 모두 다시 그리는 건 한 번이었다. 모아서 한꺼번에 처리한다.

## 이메일을 쓰니 이름이 사라졌다

회원가입 폼은 이름과 이메일을 객체 하나로 관리한다.

```jsx
const [form, setForm] = useState({ username: '', email: '' });

setForm({
    ...form,
    [e.target.name] : e.target.value
});
```

`...form`이 왜 있는지 궁금하면 빼 보면 된다. 이름을 쓰고 이메일을 쓰는 순간 이름이 사라졌다. `setForm`은 바뀐 것만 합쳐 주는 게 아니라 통째로 갈아 끼운다. 그래서 [전개 구문]({% post_url 2026-11-17-javascript-basic %})으로 있던 걸 먼저 다 옮겨 담고 바뀐 것만 덮어쓴다. `[e.target.name]`은 입력창의 `name`을 그대로 열쇠로 쓰는 것이다. 이 `name`은 정말 어디에나 나온다.

## 추가했는데 안 보인다

목록에 이름을 추가할 때는 새 배열을 만들어서 넘긴다.

```jsx
setNames([ ...names , {id : nextId , name : inputText} ]);
```

자바라면 `list.add()`를 했을 테니, `push`로 하면 안 되는지 해 봤다. (예시 코드)

```jsx
names.push({id : nextId , name : inputText});
setNames(names);
```

추가를 눌러도 여전히 3줄이다. 안 되나 보다 하고 입력창에 글자를 하나 쳤더니, 그 순간 4줄이 됐다. 귀신이 곡할 노릇이다.

리액트는 배열 안을 들여다보지 않고 [같은 배열인지만]({% post_url 2026-10-01-java-string-array-class %}) 본다. `push`는 같은 배열 안에 넣은 거라 "바뀐 게 없네" 하고 넘어간다. 데이터는 이미 들어가 있으니, 다른 이유로 다시 그릴 때 덩달아 나타난 것이다. 10월 1일의 "같은 위치인가?"가 여기까지 왔다.

목록의 줄마다 붙이는 `key`에는 배열 순서 대신 `id`를 썼다. 순서를 쓰면 앞의 것을 지울 때 번호가 다 밀려서 누가 지워졌는지 리액트가 알아볼 수 없다.

## 이름 없는 4번

빈칸으로 추가를 두 번 눌러 봤다. "4 번", "5 번"만 있는 줄이 생겼다. [공백 검색]({% post_url 2026-11-18-dom-event %})까지 막아 보고도 새 화면을 만들면 또 처음부터다. (예시 코드)

```jsx
const onClickHandler = () => {
    const name = inputText.trim();
    if (!name) return;

    setNames([ ...names , {id : nextId , name} ]);
    setNextId(nextId + 1);
    setInputText('');
};
```

이제 공백은 추가되지 않는다. 빈칸을 막는 코드는 나중에 붙이는 게 아니라 추가 버튼을 만들 때 같이 만드는 걸로 하자.

지금 목록에 있는 이름은 전부 코드에 적어 둔 것이다. 다음 날은 [진짜 서버에서 받아 온다]({% post_url 2026-11-26-react-useeffect-api %}). 포켓몬 1025마리다.

## 더 학습하면 좋은 개념

- **State 끌어올리기**: 두 컴포넌트가 같은 값을 써야 할 때 부모로 옮긴다. 지금은 컴포넌트마다 따로 가지고 있다.
- **useReducer**: 값을 바꾸는 방법이 많아지면 한곳에 모아 관리한다. 추가, 삭제, 수정이 있는 목록에 잘 맞는다.
- **Strict Mode**: 개발할 때 컴포넌트를 두 번 실행해서 실수를 찾는다. 콘솔이 두 번 찍히는 이유이기도 하다.

## 참고 자료

- [React - 컴포넌트에 props 전달하기](https://ko.react.dev/learn/passing-props-to-a-component)
- [React - State: 컴포넌트의 기억 저장소](https://ko.react.dev/learn/state-a-components-memory)
- [React - 스냅샷으로서의 State](https://ko.react.dev/learn/state-as-a-snapshot)
- [React - state 업데이트 큐](https://ko.react.dev/learn/queueing-a-series-of-state-updates)
- [React - 객체 State 업데이트하기](https://ko.react.dev/learn/updating-objects-in-state)
- [React - 배열 State 업데이트하기](https://ko.react.dev/learn/updating-arrays-in-state)
- [React - 리스트 렌더링](https://ko.react.dev/learn/rendering-lists)
