---
layout: post
title: "부르질 않았는데 어떻게 나와요? (메서드)"
date: 2026-09-30 21:00:00 +0900
categories: [Java]
tags: [java, method, parameter, return]
mermaid: true
---

9월 30일 파일에는 주석이 하나 남아 있다.

> Why? 부르질 않았는데 어떻게 나와요

`methodB()`를 만들었는데 화면에 아무것도 안 나왔고, 이유는 부르지 않아서였다. 지금 읽으면 당연한 말 같아서 웃음이 나는데, 웃을 일이 아니라는 걸 [두 달 뒤]({% post_url 2026-11-26-react-useeffect-api %})에 알게 된다. 똑같은 실수를 또 했다.

## 더하기 열 번이면 서른 줄

메서드가 왜 필요한지부터 시작했다. 두 수를 더하는 프로그램을 그냥 쓰면 이렇게 된다.

```java
int num1 = 1;
int num2 = 2;
System.out.println("1번째 연산 결과: " + (num1 + num2));

int num3 = 3;
int num4 = 4;
System.out.println("2번째 연산 결과: " + (num3 + num4));
```

한 번에 세 줄씩이니 열 번이면 서른 줄이다. 더하는 일을 묶어서 이름을 붙이면 한 줄로 끝난다.

```java
public int sumTwoNumber(int a, int b) {
    return a + b;
}
```

줄 수가 줄어드는 것보다 좋은 건 고칠 곳이 하나가 된다는 점이다. 대신 묶어 두기만 하면 아무 일도 일어나지 않는다. 불러야 한다.

## 부른 순서대로

`methodA()` 안에서 `methodB()`를 부르도록 고치고 나서야 출력이 나왔다.

```java
public void methodA() {
    System.out.println("methodA() 호출됨...");
    methodB();
    int result = methodC(3, 4);
    System.out.println("methodC의 결과는 : " + result);
    System.out.println("methodA() 종료됨...");
}
```

파일에 적힌 순서와는 상관없이 부른 순서로 움직이고, 끝나면 부른 자리로 돌아온다.

```mermaid
sequenceDiagram
    participant M as main
    participant A as methodA
    participant B as methodB
    participant C as methodC
    M->>A: 호출
    A->>B: 호출
    B-->>A: 끝 (돌려주는 값 없음)
    A->>C: 호출 (3, 4)
    C-->>A: 12
    A-->>M: 끝
```

그럼 `main()`은 누가 부를까? 프로그램을 시작할 때 자바가 대신 불러 준다.

## 컴파일러가 막아 주는 것과 안 막아 주는 것

[전날 할인 코드]({% post_url 2026-09-29-java-condition-loop %})는 컴파일러가 못 잡았다. 메서드에서는 어디까지 잡아 주는지 일부러 틀려 봤다.

`main`에서 `methodA()`를 바로 부르면 막힌다.

```
error: non-static method methodA() cannot be referenced from a static context
```

`main`은 `static`이라 객체가 없어도 실행되지만 `methodA`는 객체가 있어야 부를 수 있다. 그래서 `new Application02()`로 객체를 먼저 만들었던 것이다.

값 네 개를 받는 메서드에 두 번째와 세 번째 자리를 바꿔 넣어도 막힌다.

```
error: incompatible types: boolean cannot be converted to String
```

돌려준다고 해 놓고 안 돌려줘도 막힌다.

```
error: missing return statement
```

여기까지는 든든하다. 그런데 `minNumberOf(100, 20)`과 `minNumberOf(20, 100)`은 둘 다 통과한다. 타입이 같으면 순서가 바뀌었는지 알 방법이 없다. 최솟값이라 괜찮았지 뺄셈이었으면 답이 달라졌을 것이다. 만들고 안 부르는 것도 마찬가지다. 자바는 그것도 틀린 코드로 보지 않는다.

## 보여주는 것과 돌려주는 것

이날 정리한 것 중에 뒤에서 제일 많이 써먹은 건 `println`과 `return`의 차이다. `println`은 화면에 보여 줄 뿐이고, `return`은 부른 곳에 값을 돌려준다. 돌려받은 값은 다시 계산하거나 저장할 수 있지만, 화면에 찍고 끝난 값은 다시 쓸 수 없다. 일주일 뒤 [몬스터를 만들 때]({% post_url 2026-10-07-java-encapsulation %}) `getInfo()`를 불러 놓고 화면에 왜 안 나오냐는 문제로 다시 만난다.

마지막에는 계산하는 메서드를 `Calculator` 클래스로 따로 모았다. `(a > b) ? b : a`처럼 한 줄로 쓰는 삼항 연산자도 처음 썼다. 다시 보니 파일 맨 위에 쓰지도 않는 `import java.sql.SQLOutput;`이 있었다. DB는 배우지도 않은 때인데, 자동 완성이 넣은 것 같다. 읽는 사람이 오해할 수 있으니 지우는 게 맞다.

다음 날은 `Calculator` 같은 클래스를 직접 자료형으로 쓰기 시작했다. 그리고 화면에 똑같이 `java`라고 나오는 두 값이 [서로 다르다는 답]({% post_url 2026-10-01-java-string-array-class %})을 받았다.

## 더 학습하면 좋은 개념

- **호출 스택(Call Stack)**: 메서드가 불리고 돌아오는 순서를 쌓아 두는 곳이다. 에러 메시지에 나오는 `at ...` 목록을 읽으려면 알아야 한다.
- **값에 의한 전달(Pass by Value)**: 자바는 값을 복사해서 넘긴다. 메서드 안에서 바꾼 값이 밖에 반영되는지 헷갈릴 때 기준이 된다.
- **메서드 오버로딩**: 같은 이름으로 받는 값만 다르게 만들 수 있다. `println`에 숫자와 글자를 모두 넣을 수 있는 이유다.

## 참고 자료

- [Oracle Java Tutorials - 메서드 정의하기](https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html)
- [Oracle Java Tutorials - 메서드에 값 전달하기](https://docs.oracle.com/javase/tutorial/java/javaOO/arguments.html)
- [Oracle Java Tutorials - 값 반환하기](https://docs.oracle.com/javase/tutorial/java/javaOO/returnvalue.html)
- [Oracle Java Tutorials - 클래스 멤버와 static](https://docs.oracle.com/javase/tutorial/java/javaOO/classvars.html)
