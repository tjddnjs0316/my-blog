---
layout: post
title: "자바랑 이름만 비슷했다 (JavaScript 기초)"
date: 2026-11-17 21:00:00 +0900
categories: [Frontend]
tags: [javascript, hoisting, array, spread, typeof]
---

[자바로 로그인까지 만들고]({% post_url 2026-11-06-spring-security-session %}) 와서 자바스크립트를 열었다. 이름이 비슷하니 금방일 줄 알았다. 이틀 동안 만든 연습 파일 8개에는 자바 쓰던 손버릇이 그대로 남아 있다. 주석에 `test.length()`라고 적어 놨는데, 자바스크립트의 `length`는 메서드가 아니라 값이라 괄호를 붙이면 `is not a function`이다.

8개를 다시 돌려 보니 7개는 끝까지 갔고, 함수 파일 하나가 마지막 줄에서 죽었다.

## 만들기 전에 불렀다

```js
console.log(cook('떡볶이'));

// 함수 선언
function cook(menuName) {
    return `${menuName} 조리 시~작~!`
}

console.log(test1("떡볶이"))

// 함수 표현
const test1 = function (menuName) {
    return `${menuName} 조리 시~작~!`
}
```

```
떡볶이 조리 시~작~!
ReferenceError: Cannot access 'test1' before initialization
```

둘 다 만들기 전에 불렀는데 하나는 되고 하나는 안 된다. 자바에서는 메서드를 [아래에 적고 위에서 불러도]({% post_url 2026-09-30-java-method-call %}) 상관없었는데, 여기서는 만드는 방법에 따라 달랐다.

`function cook()`처럼 쓰면 코드가 실행되기 전에 함수가 통째로 준비된다. 호이스팅이라고 한다. `test1`은 함수를 변수에 담은 것이라 그 줄에 도착해야 쓸 수 있다. 순서를 바꾸니 잘 나왔다.

`const` 자리에 `var`를 넣으면 에러가 `f is not a function`으로 바뀐다. 원인은 똑같이 순서인데 메시지는 엉뚱한 소리를 한다. `const`를 쓰라는 이유를 하나 찾았다.

## 분식집에 분식이 없다

메뉴 5개에서 만 원보다 싼 분식을 찾는 코드다. 자바에서 목록을 거르려면 반복문을 돌렸는데 여기서는 이어서 쓴다.

```js
const result = menus
                .filter(menu => menu.category === '분식')
                .filter(menu => menu.price < 10000)
                .map(menu => menu.name)

console.log(result);   // []
```

빈 배열이 나왔다. [마늘 메뉴가 하나만 나왔던 날]({% post_url 2026-10-12-sql-select-where %})이 떠올라 조건부터 의심했다. 한 단계씩 끊어서 찍어 보니 분식은 치즈 떡볶이 하나고, 가격이 14,000원이다. 조건은 맞았다. 떡볶이가 비쌀 뿐이다 ㅋㅋ

이번에는 결과가 맞고 내 기대가 틀린 경우였다. 어느 쪽이든 중간을 끊어 봐야 알 수 있다.

`===`는 여기서 처음 봤다. `==`는 타입을 맞춰 가며 비교해서 `1 == '1'`이 `true`다. `===`는 타입까지 본다. 자바에서 `==`에 그렇게 데었는데 자바스크립트에는 등호가 하나 더 있다니, 그냥 `===`만 쓰기로 했다.

## 복사했다고 생각했는데

```js
const cart = ['치킨', '피자'];
const cartRef = cart;
const cartCopy = [...cart];

cartRef.push('파스타');      // cart에도 파스타가 생긴다
cartCopy.push('빠네파스타');  // cart는 그대로
```

`cartRef`는 복사본이 아니라 같은 장바구니의 다른 이름이다. 변수에 위치가 들어 있다는 자바의 규칙과 같다. 그런데 그날 주석에는 이걸 "깊은 복사"라고 적어 뒀다. 정반대다.

이참에 제대로 확인해 봤다. `[...cart]`나 `{...order}`는 겉만 새로 만드는 얕은 복사다. (예시 코드)

```js
const order = { menuName: '뿌링클', qty: 2, options: { sauce: '치즈' } };
const orderCopy = {...order};

orderCopy.qty = 5;
orderCopy.options.sauce = '매운맛';

console.log(order.qty, order.options.sauce);   // 2 매운맛
```

수량은 그대로인데 소스는 원본까지 매워졌다. 안에 든 `options`는 둘이 같이 쓰고 있어서다. 진짜 깊은 복사는 안쪽까지 새로 만드는 `structuredClone(order)`이고, 이걸로 하니 원본은 치즈 맛으로 남았다.

## 너무 너그러운 언어

`const`를 `final`과 같다고 배웠는데, 정말 다시 담는 것만 막고 내용은 바꿀 수 있었다. 자바와 다른 건 없던 속성도 그냥 생긴다는 점이다.

```js
const order = { menuName: '치킨' };
order.sauce = '뿌링클 시즈닝';   // 된다
order = {};                      // Assignment to constant variable.
```

그러면 `order.suace`라고 오타를 내도 `suace`라는 속성이 하나 생기고 끝이다. 자바였으면 컴파일러가 바로 막았을 것이다. `typeof`도 배열과 `null`과 객체를 전부 `object`라고 해서, 배열인지 알려면 `Array.isArray()`를 따로 써야 한다.

[9월 29일]({% post_url 2026-09-29-java-condition-loop %})에는 컴파일러가 다 봐 주는 게 아니라며 아쉬워했는데, 없어지고 나니 그동안 꽤 많이 봐 주고 있었다. 이 오타를 실행 전에 잡아 주는 방법은 2주 뒤 [TypeScript]({% post_url 2026-11-30-typescript-basic %})에서 만난다.

그 전에 이 언어로 하려던 일부터 해야 한다. [화면을 움직이는 것]({% post_url 2026-11-18-dom-event %}).

## 더 학습하면 좋은 개념

- **스코프와 클로저**: 변수를 어디까지 쓸 수 있는지에 대한 규칙이다. 함수를 주고받는 코드를 이해하는 데 필요하다.
- **화살표 함수의 this**: 일반 함수와 `this`가 다르다. 객체의 메서드를 화살표 함수로 만들면 `this.name`이 `undefined`가 될 수 있다.
- **reduce**: 배열을 값 하나로 모은다. 장바구니 합계를 구할 때 쓸 수 있다.

## 참고 자료

- [MDN - 문법과 자료형](https://developer.mozilla.org/ko/docs/Web/JavaScript/Guide/Grammar_and_types)
- [MDN - 호이스팅](https://developer.mozilla.org/en-US/docs/Glossary/Hoisting)
- [MDN - typeof](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/typeof)
- [MDN - Array.prototype.filter()](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Global_Objects/Array/filter)
- [MDN - 전개 구문](https://developer.mozilla.org/ko/docs/Web/JavaScript/Reference/Operators/Spread_syntax)
- [MDN - structuredClone()](https://developer.mozilla.org/en-US/docs/Web/API/Window/structuredClone)
