---
layout: post
title: "실행하기 전에 틀린 걸 알려준다 (TypeScript)"
date: 2026-11-30 21:00:00 +0900
categories: [Frontend]
tags: [typescript, type, union, generic]
---

일주일 전에 `style`을 `stytle`로 적어서 [테두리가 사라진 적]({% post_url 2026-11-24-react-component %})이 있다. 에러도 경고도 없었고 린트도 몰랐다. 똑같은 코드를 TypeScript 파일로 옮기고 검사해 봤다.

```
error TS2322: ... Property 'stytle' does not exist on type
'DetailedHTMLProps<HTMLAttributes<HTMLDivElement>, HTMLDivElement>'. Did you mean 'style'?
```

"혹시 `style`?"이라고 물어본다. 실행도 안 했는데 말이다. 자바스크립트를 배울 때 걱정했던 `order.suace`도 넣어 봤더니 `Did you mean 'sauce'?`라고 한다. 이 정도면 배울 이유는 충분했다.

## 10 더하기 '20'

TypeScript는 자바스크립트에 타입을 적는 문법을 더한 언어다. 첫 파일은 이렇게 시작한다.

```ts
function js(a: any, b: any) {
    return a + b;
}
console.log(js(10, '20'));   // 1020

function ts(a: number, b: number): number {
    return a + b;
}
console.log(ts(10, 20));     // 30
```

`ts(10, '20')`이라고 쓰면 막힌다.

```
error TS2345: Argument of type 'string' is not assignable to parameter of type 'number'.
```

[9월에 자바 메서드에 값을 바꿔 넣었을 때]({% post_url 2026-09-30-java-method-call %}) 본 `boolean cannot be converted to String`과 거의 같은 말이다. 두 달 만에 컴파일러가 돌아왔다.

## 그런데 실행이 된다

자바였으면 여기서 끝이다. 틀린 코드는 실행이 안 되니까. 그런데 `ts(10, '20')`을 그대로 두고 연습할 때 쓰던 `npx tsx`로 실행해 봤더니 아무렇지 않게 `1020`이 나왔다.

`tsx`는 타입을 지우고 바로 실행만 해 주는 도구였다. 틀렸는지 봐 주는 건 `tsc`다.

```bash
npx tsc --noEmit   # 검사만 한다
```

실행이 된다고 검사를 통과한 게 아니었다. 린트를 안 돌려서 [`loadUsers`를 놓쳤던 것]({% post_url 2026-11-26-react-useeffect-api %})처럼, 검사도 돌려야 검사다. 자바에서는 저절로 되던 일을 여기서는 내가 챙겨야 한다.

## any는 자바스크립트로 돌아가는 문

`any`를 붙이면 뭐든 넣을 수 있고 뭐든 할 수 있다.

```ts
let test: any = 'hi';
test = 25;
console.log(test.toUpperCase());
```

`tsc`는 통과했고, 실행하니 `TypeError: test.toUpperCase is not a function`으로 죽었다. 그 바람에 바로 아래 있던 `unknown` 예제는 출력도 못 해 봤다. 그날 주석에 "TS를 사용하는 이유를 포기한다"고 적어 놨는데 정확한 말이다.

`any`를 `unknown`으로 바꾸면 확인하기 전에는 못 쓰게 막는다. `'test' is of type 'unknown'`이라고 한다. `typeof`로 확인을 넣어야 통과한다.

```ts
let test2: unknown = 'hi';
if (typeof test2 === 'string') {
    console.log(test2.toUpperCase());   // HI
}
```

## 로그인 안 한 사람

타입 사이에 세로줄을 그으면 "이거나 저거"가 된다. 유니온이라고 한다. 제일 쓸모 있어 보인 건 `null`과 묶는 것이다.

```ts
type User = {id : number , name : string};

function printUserName(user : User | null) : void {
    if(user === null) {
        console.log('로그인 해주세요~');
        return
    }
    console.log(`${user.name} 님 환영합니다~`);
}
```

로그아웃하고 새로고침했다가 [`null.toString()`으로 500이 났던 서블릿]({% post_url 2026-10-23-servlet-cookie-session-filter %})이 생각났다. 여기서는 없을 수도 있다는 게 타입에 적혀 있다. 꼭 있지 않아도 되는 속성을 `email?`로 적어 두면, 확인 없이 쓸 때 `possibly 'undefined'`라며 막아 준다.

읽기 전용으로 만든 `id`를 바꾸거나, 정의에 없는 `price`를 넣는 것도 막힌다. 피카츄에게 `private`를 붙이던 때의 든든함이다.

## 첫 번째가 없으면?

[자바에서 토끼 농장으로 배운 제네릭]({% post_url 2026-10-07-java-generic-list-set %})이 여기에도 있다. 목록의 첫 번째를 꺼내는 함수다.

```ts
function getFirst<T>(list : T[]) : T {
    return list[0];
}
```

이번에도 빈칸을 넣어 봤다. 빈 배열을 주고 이름을 꺼내면 검사는 통과하는데 실행하면 터진다.

```
Cannot read properties of undefined
```

나는 언제나 `T`를 돌려준다고 적었는데 빈 배열이면 돌려줄 게 없다. TypeScript는 내가 적은 말을 믿었다. 사실대로 고쳐 적으니 그제야 실행 전에 잡아 준다.

```ts
function getFirst<T>(list : T[]) : T | undefined {
    return list[0];
}
```

이제 `getFirst(empty).name`은 `Object is possibly 'undefined'`로 막히고, `getFirst(empty)?.name`으로 써야 통과한다.

`unknown`과 `undefined`를 적어 주는 것은 결국 같은 이야기 같다. 모르면 모른다고, 없을 수 있으면 없을 수 있다고 적어야 도와준다. `any`로 적으면 아무것도 안 도와준다.

다음 날 [Next.js]({% post_url 2026-12-01-nextjs-routing %})는 처음부터 TypeScript로 시작했다. 이제 오타 걱정은 없겠다고 생각했는데, 첫날부터 게시글이 전부 404가 됐다.

## 더 학습하면 좋은 개념

- **`interface`와 `type`**: 둘 다 객체의 모양을 적는다. 어떤 때 무엇을 쓰는지 알면 다른 사람의 코드를 읽기 쉽다.
- **`noUncheckedIndexedAccess`**: 배열에서 꺼낸 값을 없을 수도 있는 값으로 봐 주는 설정이다. 위의 `getFirst` 실수를 고치기 전에도 잡아냈다.
- **런타임 검증(zod)**: 타입은 실행할 때 사라진다. 서버에서 받은 값이 정말 그 모양인지는 따로 확인해야 한다.

## 참고 자료

- [TypeScript - 자주 쓰는 타입](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)
- [TypeScript - 타입 좁히기](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
- [TypeScript - 제네릭](https://www.typescriptlang.org/docs/handbook/2/generics.html)
- [TypeScript - tsconfig 옵션](https://www.typescriptlang.org/tsconfig/)
- [tsx - TypeScript 검사하기](https://tsx.is/typescript)
