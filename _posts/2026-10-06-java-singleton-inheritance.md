---
layout: post
title: "하나만 만들기로 했는데 두 개가 만들어졌다 (싱글톤과 상속)"
date: 2026-10-06 21:00:00 +0900
categories: [Java]
tags: [java, static, singleton, inheritance, polymorphism]
---

싱글톤 퀴즈 5문항을 풀었다. 정답 1개, 부분 정답 3개, 오답 1개. 객체를 딱 하나만 만들어서 다 같이 쓰는 방법이라는 건 알겠는데, 왜 하나만 만들어지는지 물어보면 대답을 못 했다.

그래도 틀린 문제를 학습일지에 적어 둔 덕분에 이번에 뭘 다시 봐야 할지는 분명했다. 퀴즈를 다시 푸는 마음으로 코드를 하나씩 돌려 봤다.

## 틀린 문제 1. private 생성자는 왜 필요할까?

설명하지 못한 문제다. 그런데 내 코드를 열어 보니 답을 못 할 만했다.

```java
public class EagerSingleton {
    private static EagerSingleton eager = new EagerSingleton();

    // 기본생성자 private
    public EagerSingleton() {}

    public static EagerSingleton getInstance() {
        return eager;
    }
}
```

주석에는 `private`라고 적혀 있는데 코드는 `public`이다. 일지에는 그날 컴파일 에러를 직접 확인했다고 되어 있으니 그 뒤에 바뀐 것 같다. 언제 바뀌었는지는 기록이 없다.

이 상태로 실험해 봤다. (예시 코드)

```java
EagerSingleton x = EagerSingleton.getInstance();
EagerSingleton y = EagerSingleton.getInstance();
EagerSingleton z = new EagerSingleton();
```

`x == y`는 `true`, `x == z`는 `false`가 나왔다. [며칠 전에 배운 `==`]({% post_url 2026-10-01-java-string-array-class %})가 위치를 비교하니, 객체가 두 개라는 뜻이다. `private`로 되돌리자 `new`를 쓴 줄이 바로 막혔다.

```
error: EagerSingleton() has private access in EagerSingleton
```

이제 답할 수 있다. 밖에서 `new`를 못 하게 막아야 개수가 하나로 지켜진다. 여기서는 에러가 나는 게 정상이다.

## 틀린 문제 2. 부를 때마다 new를 할까?

두 번이나 틀린 문제다. `getInstance()`를 부를 때마다 `new`가 실행된다고 예측했다.

```java
public static LazySingleton getInstance() {
    if (lazy == null) {
        lazy = new LazySingleton();
    }
    return lazy;
}
```

생성자에 출력문을 넣은 프로그램을 돌려 봤다.

```
3. LazySingleton.getInstance() 첫 호출 직전
  [Lazy] 인스턴스 생성됨!
   첫 호출 직후
   두 번째 호출 직후
   lazy1 == lazy2 : true
```

두 번 불렀는데 "생성됨"은 한 번이다. `if`가 "이미 있으면 건너뛰기"를 맡고 있었다. `lazy1`과 `lazy2`는 변수가 두 개일 뿐 가리키는 객체는 하나다. 이게 일지에 적힌 세 번째 약점, "모두 같은 주소를 가리킨다는 그림을 못 그렸다"의 답이기도 하다.

## Eager는 미리 만들어진다고 외웠는데

그날은 "Eager는 미리, Lazy는 부를 때"라고 정리했다. 그런데 같은 프로그램의 Eager 쪽 출력을 보니 이상했다.

```
1. main 시작. 아직 getInstance() 를 한 번도 안 불렀다.

2. EagerSingleton.getInstance() 첫 호출 직전
  [Eager] 인스턴스 생성됨!
```

미리가 아니라 첫 호출 때 만들어졌다. Lazy와 똑같아 보인다. 언어 명세를 찾아보니 클래스는 프로그램이 시작할 때 한꺼번에 준비되는 게 아니라 처음 쓰이는 순간에 준비된다. 그래서 `getInstance()`가 아닌 다른 메서드 `hello()`를 먼저 불러 봤다. (예시 코드)

```
main 시작
  [Eager] 인스턴스 생성됨!
  Eager.hello()
  Lazy.hello()
getInstance 호출
  [Lazy] 인스턴스 생성됨!
```

드디어 차이가 나온다. Eager는 클래스를 처음 쓸 때, Lazy는 `getInstance()`를 처음 부를 때 만들어진다. 외운 문장은 반만 맞았다.

## 달리는데 안 달리는 경찰차

다음은 상속이다. `CapsCar`는 `Car`를 물려받고 `run()`을 자기 방식으로 다시 정의했다.

```java
// Car
public void run() {
    runningStatus = true;
    System.out.println("자동차가 달려갑니다~~~~~~");
}

// CapsCar
@Override
public void run() {
//        super.run();
    System.out.println("경찰차는 삐용삐용~~ 하면서 달립니다!!🚗🚗");
}
```

경찰차에게 달리라고 하면 삐용삐용 잘 달린다. 그런데 `isRunning()`으로 물어보면 `false`다. 부모의 `run()`은 출력만 하는 게 아니라 달리는 중이라고 상태를 바꾸는 일도 하는데, 그걸 부르는 `super.run()`이 주석으로 막혀 있었다. 화면만 봐서는 알 수 없는 문제다. 메서드를 다시 정의할 때는 부모가 하던 일 중에 빠지는 게 없는지 봐야 한다.

이름이 비슷한 오버로딩도 여기서 구분했다. 오버라이딩은 물려받은 것을 다시 만드는 것이고, 오버로딩은 같은 이름으로 받는 값만 다르게 여러 개 만드는 것이다.

다형성은 너구리로 배웠다.

```java
Animal a1 = new Raccoon();
a1.bark();               // 너굴너굴 너굴맨..
((Raccoon) a1).bite();   // 분노한 너구리가 꺠물기 시작합니다..
```

변수는 `Animal`이어도 실제로 들어 있는 게 너구리니까 너구리 소리가 난다. 대신 `Animal`에 없는 `bite()`는 `Raccoon`으로 바꿔야 부를 수 있다. `Animal` 하나로 너구리도 코알라도 다룰 수 있다는 게 왜 좋은지는, [스프링이 객체를 대신 만들어 줄 때]({% post_url 2026-10-26-spring-ioc-di %}) 다시 나온다. 스프링은 싱글톤도 알아서 해 준다.

`private` 하나가 객체 개수를 지켜 줬다. 다음 날에는 같은 `private`가 [피카츄의 체력]({% post_url 2026-10-07-java-encapsulation %})을 지킨다.

## 더 학습하면 좋은 개념

- **멀티스레드와 싱글톤**: 두 스레드가 동시에 `lazy == null`을 확인하면 객체가 두 개 생길 수 있다. 서버에서는 꼭 생각해야 하는 문제다.
- **enum 싱글톤**: 자바가 하나만 만들어지도록 보장해 준다. 생성자를 `public`으로 바꾸는 실수가 아예 불가능하다.
- **상속보다 조합**: 물려받는 대신 필드로 가지는 방식이다. 부모의 동작을 빠뜨리는 실수를 줄일 수 있다.

## 참고 자료

- [Oracle Java Tutorials - 클래스 멤버와 static](https://docs.oracle.com/javase/tutorial/java/javaOO/classvars.html)
- [Java 21 언어 명세 - 12.4 클래스 초기화](https://docs.oracle.com/javase/specs/jls/se21/html/jls-12.html#jls-12.4)
- [Oracle Java Tutorials - 오버라이딩](https://docs.oracle.com/javase/tutorial/java/IandI/override.html)
- [Oracle Java Tutorials - super 사용하기](https://docs.oracle.com/javase/tutorial/java/IandI/super.html)
- [Oracle Java Tutorials - 다형성](https://docs.oracle.com/javase/tutorial/java/IandI/polymorphism.html)
