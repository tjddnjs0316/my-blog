---
layout: post
title: "조건만 뒤집었더니 25살이 학생 할인을 받았다 (조건문과 반복문)"
date: 2026-09-29 21:00:00 +0900
categories: [Java]
tags: [java, if, switch, loop]
mermaid: true
---

자바는 틀리면 실행도 안 시켜 주는 언어다. HTML과 CSS가 [조용히 넘어가던 것]({% post_url 2026-09-02-html-form-css-selector %})에 비하면 든든하다. 9월 29일에 조건문과 반복문을 배우면서 만든 파일들도 전부 문제없이 실행된다.

그런데 이번에 출력까지 읽어 보니 그중 하나가 25살에게 "학생 할인 가능"이라고 말하고 있었다.

## 같은 25살, 다른 답

"조건의 순서를 바꾸면 더 빨라질까?"를 시험하는 코드였다. 나이를 25로 고정하고 같은 일을 두 가지 방법으로 시켰다.

```
=========== 비효율적 조건 순서 ===========
결과 : 할인 불가, 시간 : 4600(ns)
=========== 효율적 조건 순서 ===========
결과 : 학생 할인 가능, 시간 : 2400(ns)
```

두 배쯤 빨라졌다. 그리고 답이 틀렸다 ㅋㅋ 두 코드를 나란히 놓으면 이유가 보인다.

```java
// 첫 번째
if (age <= 19) {
    discount = "학생 할인 가능";
} else {
    discount = "할인 불가";
}

// 두 번째
if (age > 19) {
    discount = "학생 할인 가능";   // 조건만 바뀌고 결과는 그대로다
} else {
    discount = "할인 불가";
}
```

조건을 반대로 뒤집었으면 안에 든 결과도 자리를 바꿔야 한다. 조건만 뒤집고 끝낸 것이다. 문법은 완벽하니 컴파일러도 할 말이 없다. 컴파일러가 봐 주는 것은 말이 되는 코드인지까지고, 내가 원한 답인지는 내가 읽어야 했다.

## 그럼 정말 빨라지긴 했을까?

답을 고치고 나니 2400ns도 의심스러웠다. 한 프로그램 안에서 다섯 번 반복해 봤다.

| 회차 | `age <= 19` 먼저 | `age > 19` 먼저 |
|---|---|---|
| 1 | 3400ns | 300ns |
| 2 | 300ns | 200ns |
| 3 | 100ns | 200ns |
| 4 | 100ns | 100ns |
| 5 | 100ns | 200ns |

첫 회만 크게 차이 나고 그다음부터는 비슷하거나 뒤집힌다. 먼저 실행된 쪽이 처음이라 느렸을 뿐이다. 한 번 재 보고 "두 배 빨라졌다"고 했으면 틀린 답에 틀린 이유까지 붙일 뻔했다.

사실 비교가 하나뿐이면 순서를 바꿔도 얻을 게 없다. 순서가 중요해지는 건 조건이 둘 이상일 때다. 그날 주석에 적어 둔 회원가입 예시가 딱 맞는다. 아이디 중복 확인은 1분, 비밀번호 길이 확인은 0.5초가 걸린다고 해 보자. `&&`는 왼쪽이 `false`면 오른쪽을 아예 실행하지 않는다.

```mermaid
flowchart LR
    A[비밀번호 길이 확인] -->|false| X[바로 가입 실패]
    A -->|true| C[아이디 중복 확인]
    C -->|false| X
    C -->|true| O[가입 성공]
```

정말 건너뛰는지 궁금해서 출력문이 있는 메서드 두 개로 확인했다. (예시 코드)

```java
static boolean slow() { System.out.println("느린 검사 실행"); return true; }
static boolean fast() { System.out.println("빠른 검사 실행"); return false; }
```

`slow() && fast()`는 두 줄이 모두 나오고, `fast() && slow()`는 "빠른 검사 실행"만 나온다. 비밀번호가 짧은 사람은 1분을 기다리지 않아도 된다.

## 69점은 재수강 확정

같은 날의 다른 파일도 돌려 봤다. 점수에 등급을 매기는 프로그램에 69점을 넣어 뒀더니 1점 차이로 "재수강 확정!"이 나온다. `if`는 위에서부터 보다가 처음 맞는 것 하나만 실행한다. 그래서 70점 조건을 맨 위에 두면 95점도 C가 된다.

`switch`에는 함정이 하나 있다. 1월과 2월의 `break`를 지우고 실행하니 1월만 골랐는데 이렇게 나왔다.

```
1월~
2월~
3월~
```

멈추라는 말이 없으니 아래로 계속 내려간 것이다. 자바 14부터는 `case 1 -> "1월~";`처럼 화살표로 쓰면 `break` 없이도 하나만 실행된다.

반복문은 벤치프레스로 배웠다. 내 이름으로 5회를 돌리는데, 짝수 번에는 트레이너가 침묵한다.

```java
for (int i = 1; i <= 5; i++) {
    if (i % 2 == 0) {
        System.out.println("침묵함...");
    } else {
        System.out.println("성원님 " + i + "번 했습니다~");
    }
}
```

`while`에서는 `count = 0`에서 시작해 `count <= 5`까지 돌리면 5번이 아니라 6번이다. 0도 한 번으로 치기 때문이다. 운동이었으면 한 개 더 한 셈이니 좋은 일이지만 프로그램에서는 버그다.

이날의 실수는 전부 실행이 잘 되는 코드 안에 있었다. 다음 날에는 반대로, [만들었는데 아무것도 안 나오는 코드]({% post_url 2026-09-30-java-method-call %})를 만났다.

## 더 학습하면 좋은 개념

- **단위 테스트(JUnit)**: "25살은 할인 불가"를 코드로 적어 두면 조건을 고칠 때 이런 실수를 바로 잡아 준다. 매번 출력을 눈으로 읽지 않아도 된다.
- **JMH**: 자바 코드의 속도를 제대로 재는 도구다. 첫 실행이 느린 문제를 준비 실행으로 줄여 준다.
- **드모르간 법칙**: "둘 다 맞다"의 반대는 "하나라도 틀리다"가 된다는 규칙이다. 복잡한 조건을 실수 없이 뒤집을 때 필요하다.

## 참고 자료

- [Oracle Java Tutorials - if 문](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/if.html)
- [Oracle Java Tutorials - 조건 연산자](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/op2.html)
- [Oracle Java 21 - switch 식과 문](https://docs.oracle.com/en/java/javase/21/language/switch-expressions-and-statements.html)
- [Oracle Java Tutorials - while과 do-while](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/while.html)
- [Java 21 API - System.nanoTime](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/System.html)
