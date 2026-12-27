---
layout: post
title: "'프로그램 종료'가 끝까지 안 나왔다 (예외와 파일)"
date: 2026-10-08 21:00:00 +0900
categories: [Java]
tags: [java, exception, map, file-io]
---

10월 8일 파일에는 컴파일 오류 옆에 이런 주석이 있다. "발생하면 하늘에 감사하기!!"

자바를 시작한 지 며칠 안 된 사람의 말치고는 꽤 맞는 말이다. [할인 코드]({% post_url 2026-09-29-java-condition-loop %})도 [빼먹은 정렬]({% post_url 2026-10-07-java-generic-list-set %})도 컴파일러가 조용해서 몰랐던 것이니까. 이날은 그 중간쯤 되는, 실행은 되는데 도중에 멈추는 오류를 배웠다.

## 마지막 줄까지 가지 못했다

```java
System.out.println("프로그램 시작...");

int[] iarr = new int[5];
System.out.println("6번째 인덱스 출력 : " + iarr[6]);

String str = null;
str.length();

System.out.println("프로그램 종료...");
```

```
프로그램 시작...
Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 6 out of bounds for length 5
```

문제가 될 줄은 두 개인데 첫 번째에서 바로 끝났다. 두 번째 문제는 있는지도 알 수 없다. 메시지는 친절하다. 길이가 5인데 6번을 찾았다고 숫자까지 적혀 있다.

`try-catch`로 감싸니 마지막 줄까지 갔다.

```
프로그램 시작...
예외 메시지 = Index 6 out of bounds for length 5
프로그램 종료...
```

그런데 이 경우에는 잡는 게 답이 아니다. 배열 번호나 `null`은 내가 코드를 잘못 쓴 것이라서, 잡아서 넘기면 버그가 그대로 남는다. 번호를 고치는 게 맞다.

## 갸라도스에게 못 해 준 것

전날 [몬스터의 체력]({% post_url 2026-10-07-java-encapsulation %})은 음수를 넣으면 조용히 0이 됐다. 잘못 넣은 사람은 자기가 틀렸는지 모른다. 예외를 던지면 부른 쪽에 바로 알릴 수 있다.

```java
public static void checkAge(int age) {
    if (age < 0) {
        throw new IllegalArgumentException("나이는 음수일 수 없습니다!");
    }
    System.out.println("전달 받은 " + age + " 는 유효한 나이입니다!");
}
```

자바에 없는 상황이면 예외도 직접 만든다. "돈이 부족하다"를 `NotEnoughMoneyException`으로 만들고 `checkMoney(50000, 30000)`을 부르면 "가진 돈 보다 상품의 가격이 더 비싸요.."가 나온다. 이름만 봐도 무슨 일인지 안다.

`Exception`을 물려받은 예외는 처리하지 않으면 아예 컴파일이 안 된다. `throws`로 "이 메서드는 이런 예외를 던질 수 있다"고 알리거나 그 자리에서 잡아야 한다. 반대로 `RuntimeException` 쪽은 처리하지 않아도 넘어간다. 그날은 이 구분이 왜 필요한지 몰랐는데, 한 달 뒤 [DB 작업을 취소해야 할 때]({% post_url 2026-11-04-jpa-menu-project %}) 결과가 갈리는 기준이 바로 이것이었다.

## 열고 안 닫은 파일

파일에 글을 쓰는 코드도 만들었다.

```java
FileWriter writer = new FileWriter("output.txt");
writer.write("Hello, File IO!!");
writer.write("File Test");
writer.flush();
```

이번에 읽어 보니 `flush()`만 있고 `close()`가 없다. 읽는 쪽도 마찬가지다. 작은 프로그램은 끝나면서 정리되지만 계속 켜져 있는 서버라면 열린 파일이 쌓인다. `try-with-resources`로 쓰면 알아서 닫는다. (예시 코드)

```java
try (FileWriter writer = new FileWriter("output.txt")) {
    writer.write("Hello, File IO!!\n");
    writer.write("File Test");
}
```

중간에 일부러 예외를 내 봤더니 `catch`보다도 먼저 닫혔다. 일주일 뒤 [DB 연결]({% post_url 2026-10-15-jdbc-connection-resultset %})에서도 열고 닫는 문제가 그대로 다시 나온다.

읽는 코드는 결과가 웃겼다. 25글자를 `println`으로 한 글자씩 찍어서 25줄이 나왔다 ㅋㅋ `write()`가 줄을 바꿔 주지 않아 내용도 `Hello, File IO!!File Test`로 붙어 있었다.

## 확인하는 줄이 확인을 안 하고 있었다

같은 날 `Map`도 배웠다. 키와 값을 짝으로 저장하고, 같은 키에 다시 넣으면 덮어쓴다. 마지막에 `remove()`가 됐는지 확인하는 줄이 있는데 출력이 이상했다.

```java
map2.remove("three");
System.out.println("map2 = + map2");   // map2 = + map2
```

따옴표를 잘못 닫아서 변수가 아니라 글자가 그대로 나왔다. [커밋 메시지에 `git add .`을 넣었던 것]({% post_url 2026-08-28-sourcetree-vs-git-commands %})과 똑같은 실수다. 따옴표 안에 있으면 뭐든 그냥 글자다. 고치니 `{one=java, two=javascript}`로 제대로 지워진 게 보였다.

자바 문법은 여기까지다. 돌아보면 컴파일러가 막아 준 것, 예외가 멈춰 준 것, 아무도 안 알려 준 것 세 종류의 실수를 다 했다. 그리고 지금까지 만든 책과 몬스터는 프로그램을 끄면 전부 사라진다. 사라지지 않게 하려면 [데이터베이스]({% post_url 2026-10-12-sql-select-where %})가 필요했다.

## 더 학습하면 좋은 개념

- **스택 트레이스 읽기**: 예외 메시지 아래의 `at ...` 목록이다. 몇 번째 줄에서 터졌는지 바로 찾을 수 있다.
- **예외 전환과 `cause`**: `throw new RuntimeException(e)`처럼 원래 예외를 담아 다시 던지는 방법이다. 원인을 잃어버리지 않게 해 준다.
- **스프링의 `@ExceptionHandler`**: 흩어진 `catch`를 한곳에 모은다. 웹에서 에러 화면을 만들 때 쓴다.

## 참고 자료

- [Oracle Java Tutorials - 예외](https://docs.oracle.com/javase/tutorial/essential/exceptions/index.html)
- [Oracle Java Tutorials - try-with-resources](https://docs.oracle.com/javase/tutorial/essential/exceptions/tryResourceClose.html)
- [Oracle Java Tutorials - 예외 클래스 만들기](https://docs.oracle.com/javase/tutorial/essential/exceptions/creating.html)
- [Java 21 API - Map](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Map.html)
- [Java 21 API - FileWriter](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/io/FileWriter.html)
