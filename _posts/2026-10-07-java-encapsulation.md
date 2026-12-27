---
layout: post
title: "피카츄 체력이 -200이 됐다 (캡슐화와 추상화)"
date: 2026-10-07 20:00:00 +0900
categories: [Java]
tags: [java, encapsulation, abstraction, oop]
mermaid: true
---

몬스터는 이름과 체력을 가진다. 등장인물은 성원몬, 피카츄, 갸라도스다 ㅋㅋ

```java
Monster monster2 = new Monster();
monster2.name = "피카츄";
monster2.hp = -200;
```

체력이 -200인 피카츄는 말이 안 된다. 하지만 자바가 보기에는 `int`에 숫자를 넣은 것뿐이다. "체력은 0 이상"이라는 규칙은 내 머릿속에만 있고 코드 어디에도 없었다. 실습 폴더는 `problem1`, `problem2`, `problem3`, `problem_solved`로 나뉘어 있는데, 하나를 고치면 다음 문제가 나오는 순서였다.

## 검사하는 문을 만들었다

필드에 바로 넣지 않고 검사하는 메서드를 거치게 했다.

```java
public void setHp(int hp) {
    if (hp >= 0) {
        System.out.println("정상 값입니다. 몬스터의 체력을 " + hp + "로 설정합니다.");
        this.hp = hp;
    } else {
        System.out.println("삐빅... 오류 발생 잘못된 값이 탐지되어 hp 를 0으로 강제합니다.");
        this.hp = 0;
    }
}
```

갸라도스에게 `setHp(-300)`을 하니 체력이 0이 됐다.

## 이름 하나 바꿨다고 전부 빨간 줄

`problem2`에서는 요구사항이 바뀌어 `name`을 `kinds`로 바꿨다. 그러자 `monster1.name`이라고 쓴 곳이 전부 컴파일 에러가 났다. 그래서 `problem2`의 실행 코드는 통째로 주석 처리되어 있다. 몬스터가 세 마리라 몇 줄이지만 100군데에서 쓰고 있었으면 100군데를 고쳐야 한다.

`problem3`에서는 이름도 `setName()`으로만 넣게 바꿨다. 밖에서는 메서드만 부르니 안에서 필드 이름이 `name`이든 `kinds`든 상관없다. 고칠 곳이 클래스 안으로 모였다. [더하기를 메서드로 묶었을 때]({% post_url 2026-09-30-java-method-call %})와 같은 이유다.

## 문 옆에 구멍이 있었다

여기서 끝난 줄 알았는데 `problem3`의 마지막에 이런 코드가 있다.

```java
monster3.setHp(-300);
System.out.println(monster3.getInfo());

monster3.hp = -5500;
System.out.println(monster3.getInfo());
```

```
몬스터의 이름은 갸라도스 이고, 체력은 0 입니다!
몬스터의 이름은 갸라도스 이고, 체력은 -5500 입니다!
```

문을 만들어 놓고 옆에 구멍을 그대로 둔 셈이다. 검사를 만드는 것과 검사를 꼭 거치게 하는 것은 다른 문제였다. 전날 [싱글톤의 생성자]({% post_url 2026-10-06-java-singleton-inheritance %})를 막았던 `private`를 필드에도 붙였다.

```java
private String kinds;
private int hp;
```

복사본에서 `monster.hp = -5500;`을 다시 쓰니 실행하기도 전에 막힌다.

```
error: hp has private access in Monster
```

```mermaid
flowchart LR
    A[Application] -->|"hp = -5500"| X[컴파일 에러]
    A -->|"setHp(-300)"| B{0 이상인가?}
    B -->|Yes| C[그대로 저장]
    B -->|No| D[0으로 저장]
```

처음에는 "값을 숨기는 것"이라고 하면 왜 숨기는지 와닿지 않는데, 네 단계를 거치고 나면 캡슐화는 잘못된 값이 들어올 길을 하나만 남기고 막는 일로 보인다.

다시 보다가 놓친 것도 찾았다. 성원몬과 피카츄는 `getInfo()`를 부르기만 하고 출력하지 않아서, 화면에는 갸라도스 정보만 나온다. 보여주는 것과 돌려주는 것은 다르다고 정리한 지 일주일 만이다.

## 자동차에서 두 가지만 남기기

이어서 카레이싱 프로그램을 만들면서 추상화를 배웠다. 진짜 자동차에는 부품이 수만 개지만 이 프로그램에는 두 개면 충분했다.

```java
private int speed;
private boolean isOn;
```

클래스는 요구사항 문장에서 찾았다. "카레이서는 자동차에 시동을 건다"에서 `CarRacer`와 `Car`가 나온다. 메뉴를 받는 `Application`은 `Car`를 모르고 `CarRacer`에게만 부탁한다. 속력을 밖에서 직접 바꿀 방법이 없으니 자동차의 규칙은 `Car` 안에만 있으면 된다.

정말 규칙이 지켜지는지 메뉴를 하나씩 눌러 봤다.

| 누른 메뉴 | 결과 |
|---|---|
| 시동 없이 전진 | 시동이 걸려있지 않습니다 |
| 시동 두 번 | 시동이 이미 걸려 있습니다 |
| 전진 두 번 | 10km/h, 20km/h |
| 달리면서 시동 끄기 | 달리는 상태에서는 끌 수 없습니다 |
| 정지 후 시동 끄기 | 시동이 꺼집니다 |

요구사항 일곱 가지가 모두 맞았다. [기획 문서에서 뜻이 바뀌었던 것]({% post_url 2026-09-08-ai-product-planning %})과 달리, 이번에는 요구사항이 문장으로 적혀 있으니 확인할 목록이 그대로 나왔다.

아쉬운 점은 하나 남았다. `setHp(-300)`은 값을 조용히 0으로 바꾼다. 잘못 넣은 사람은 자기가 틀렸는지 모른다. 이건 [다음 날]({% post_url 2026-10-08-java-exception-file %}) 예외를 배우면서 풀렸다.

## 더 학습하면 좋은 개념

- **setter를 줄이는 설계**: `setHp()` 대신 `takeDamage(30)`처럼 행동을 메서드로 만드는 방식이다. 규칙을 객체 안에 더 잘 모을 수 있다.
- **불변 객체**: 만든 뒤에는 값을 바꿀 수 없는 객체다. 중간에 값이 이상해질 걱정이 없다.
- **인터페이스**: `CarRacer`가 `Car`만이 아니라 여러 종류의 차를 운전하게 만들 때 필요하다.

## 참고 자료

- [Oracle Java Tutorials - 접근 제어](https://docs.oracle.com/javase/tutorial/java/javaOO/accesscontrol.html)
- [Oracle Java Tutorials - 메서드 정의하기](https://docs.oracle.com/javase/tutorial/java/javaOO/methods.html)
- [Oracle Java Tutorials - switch 문](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/switch.html)
