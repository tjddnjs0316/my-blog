---
layout: post
title: "둘 다 java인데 왜 false일까? (String과 클래스)"
date: 2026-10-01 21:00:00 +0900
categories: [Java]
tags: [java, string, array, class, constructor]
mermaid: true
---

[메서드]({% post_url 2026-09-30-java-method-call %})까지는 숫자를 넣고 숫자를 돌려받았다. 10월 1일부터 문자열, 배열, 직접 만든 클래스가 나왔는데, 첫 파일부터 결과가 이상했다. 화면에 찍으면 둘 다 `java`인데 비교하면 `false`다.

## 같은 글자, 다른 자리

```java
String str1 = "java";
String str2 = new String("java");
String str3 = "java";
String str4 = new String("java");
```

`str1 == str3`은 `true`인데 `str1 == str2`는 `false`다. `str2 == str4`도 `false`다. `int` 같은 기본 자료형은 변수에 값이 들어 있지만, `String`부터는 변수에 **객체가 있는 위치**가 들어 있다. `==`는 그 위치를 비교한다.

```mermaid
flowchart LR
    s1[str1] --> P["문자열 풀의 java"]
    s3[str3] --> P
    s2[str2] --> A["새 객체 java"]
    s4[str4] --> B["또 다른 새 객체 java"]
```

따옴표로 바로 쓴 문자열은 자바가 하나만 만들어 두고 같이 쓴다. `new`를 만나면 무조건 새로 만든다.

그럼 `new`만 안 쓰면 `==`를 써도 될까? 이번에 확인해 봤다. (예시 코드)

```java
String part = "ja";
String made = part + "va";
System.out.println(made == "java");       // false
System.out.println(made.equals("java"));  // true
```

`new`가 없는데도 `false`다. 실행 중에 이어 붙인 문자열은 새 객체라서 그렇다. 문자열의 내용은 `equals()`로 비교한다고 정해 두는 게 안전하다. 알고 나면 별것 아닌 규칙인데, 이 `==`는 이름만 바꿔서 계속 돌아온다. [책을 `Set`에 넣을 때]({% post_url 2026-10-07-java-generic-list-set %}), [메뉴를 지울 때]({% post_url 2026-11-04-jpa-menu-project %}), [로그인한 사람을 셀 때]({% post_url 2026-11-06-spring-security-session %}) 전부 이 이야기였다.

## [I@1f32e575는 고장이 아니다

변수 다섯 개 대신 배열 하나를 만들고 출력했더니 이런 게 나왔다.

```java
int[] iarr = new int[5];
System.out.println("iarr = " + iarr);      // [I@1f32e575
System.out.println(iarr[0]);               // 0
```

배열 변수에도 위치가 들어 있으니 출력하면 내용이 아니라 정체 모를 글자가 나온다. `[I`는 `int` 배열이라는 뜻이고 뒤는 해시코드다. 내용을 보려면 `Arrays.toString(iarr)`을 쓴다. 아무것도 안 넣었는데 0인 것은 자바가 기본값으로 채워 주기 때문이다. 정수는 `0`, 논리는 `false`, 객체는 `null`이다.

이 파일의 주석에 그날의 공부법이 적혀 있다. "메소드를 다 외운다 XXX, 사용해보고 출력해보고 이해한다 OOO". `trim()`을 배울 때도 눈에 안 보이는 공백을 확인하려고 양쪽에 `#`을 붙여 찍어 봤다. 지금 글을 쓰면서 하는 일도 결국 이거다.

## 이름이 null인 회원

배열은 같은 타입만 담는다. 회원 정보처럼 글자와 숫자가 섞여 있으면 직접 자료형을 만든다.

```java
public class Member {
    String id;
    String pwd;
    String name;
    int age;
    char gender;
    String[] hobby;
}
```

`new Member()`로 만들고 바로 찍으니 이름은 `null`, 나이는 `0`이었다. 배열에서 본 기본값이 여기서도 채워진 것이다. 하지만 이름 없는 회원은 이상하니, 만들 때부터 값을 받는 생성자를 추가했다. `this.id = id`에서 `this.id`는 객체의 필드, 그냥 `id`는 받아 온 값이다.

생성자를 하나라도 직접 쓰면 자바가 넣어 주던 빈 생성자가 사라진다. 정말인지 복사본에서 `public Member() { }`를 지우고 `new Member()`를 해 봤다.

```
error: constructor Member in class Member cannot be applied to given types;
  required: String,String,String,int,char,String[]
  found:    no arguments
```

그래서 내 코드에는 둘 다 적혀 있다.

## 비밀번호까지 친절하게 출력하는 toString

객체도 그냥 출력하면 알아보기 힘드니 `toString()`을 다시 정의했다. 이제 읽기 좋게 나온다. 너무 잘 나온다.

```
member = Member{id='user01', pwd='pass01', name='raccoon', age=20, gender=남, hobby=[탁구, 야구]}
```

비밀번호가 그대로 보인다. 연습용 값이라 그날은 지나갔고 주석에도 아무 말이 없다. 이번에 뒤의 코드까지 읽고 나서야 이게 왜 문제인지 보였다. 4주 뒤 [스프링 AOP로 로그를 남길 때]({% post_url 2026-10-27-spring-aop %}), 그리고 로그인 기능을 만들 때도 똑같이 비밀번호가 콘솔에 찍힌다. `toString()`에서 빼 두는 습관이 이때 있었으면 두 번 다 안 일어났을 일이다.

`new`를 하면 새 객체가 생긴다는 걸 배웠으니, 다음은 자연스럽게 이런 질문이 된다. 객체를 [딱 하나만 만들게]({% post_url 2026-10-06-java-singleton-inheritance %}) 할 수는 없을까?

## 더 학습하면 좋은 개념

- **`equals()`와 `hashCode()`**: 직접 만든 클래스는 내용이 같아도 `equals()`가 `false`다. 회원 두 명이 같은 사람인지 비교하려면 둘 다 다시 정의해야 한다.
- **String 불변성**: 문자열은 한 번 만들면 바뀌지 않는다. `trim()`이 원본을 고치지 않고 새 문자열을 주는 이유다.
- **`record`**: 필드, 생성자, `toString()`을 자동으로 만들어 주는 문법이다. 값만 담는 클래스를 짧게 쓸 수 있다.

## 참고 자료

- [Java 21 API - String](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/lang/String.html)
- [Java 21 API - Arrays](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html)
- [Oracle Java Tutorials - 배열](https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html)
- [Oracle Java Tutorials - 생성자](https://docs.oracle.com/javase/tutorial/java/javaOO/constructors.html)
