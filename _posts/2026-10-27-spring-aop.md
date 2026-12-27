---
layout: post
title: "핵심 코드는 그대로 두고 로그 남기기 (AOP)"
date: 2026-10-27 21:00:00 +0900
categories: [Backend]
tags: [java, spring, aop, aspect, logging]
mermaid: true
---

회원 관리 프로그램에 가입, 조회, 비밀번호 변경, 탈퇴가 있다. 네 메서드가 전부 이렇게 생겼다.

```java
long startTime = System.currentTimeMillis();
try {
    System.out.println("[로그] 회원 조회 시작: " + email);
    // ----- 핵심 비즈니스 로직 -----
    System.out.println("[로그] 회원 조회 성공: " + email);
    return member;
} catch (Exception e) {
    System.out.println("[로그] 회원 조회 실패: " + e.getMessage());
    throw e;
} finally {
    System.out.println("[성능] 회원 조회 처리 시간: " + ...);
}
```

회원을 조회하는 코드인데 정작 조회하는 부분은 주석 한 줄 자리다. 로그와 시간을 출력하는 줄만 세어 보니 16줄이었다. 문구 하나를 바꾸려면 네 군데를 고쳐야 한다. 서블릿에서 [걸린 시간을 필터로 쟀듯이]({% post_url 2026-10-23-servlet-cookie-session-filter %}), 이번에는 메서드 앞뒤에 끼어드는 방법을 배웠다. AOP다.

## 서비스에서 로그가 사라졌다

공통으로 할 일을 따로 클래스로 빼고, 어디에 끼울지만 적는다.

```java
@Before("execution(* com.wanted.aop.section02.MemberService.*(..))")
public void logBefore(JoinPoint joinPoint) {
    String methodName = joinPoint.getSignature().getName();
    // ...
}
```

`execution(...)`은 "`MemberService`의 모든 메서드"라는 뜻이다. `MemberService`는 215줄에서 119줄이 됐고 로그 출력은 한 줄도 안 남았다. 없는 회원을 조회해 보면 그래도 로그는 다 나온다.

```
[Before 로그] getMember 메서드 실행 시작 됨, 매개변수 : user@example.com ,
[AfterThrowing 로그] getMember 메소드 실행 중 예외 발생 : 존재하지 않는 회원입니다: user@example.com
[After 로그] getMember 메서드 실행 완료!
[Around 성능 측정] getMember 메서드 실행 시간 : 1(ms)
```

예외가 났는데 "실행 완료!"라고 나오는 게 헷갈렸다. `@After`는 성공했다는 뜻이 아니라 `finally`처럼 어쨌든 끝났다는 뜻이다. 성공했을 때만 하고 싶으면 `@AfterReturning`을 쓴다.

## 내가 만든 클래스가 아니었다

고치지도 않은 코드에 어떻게 끼어들까? 컨테이너에서 꺼낸 객체의 클래스 이름을 찍어 봤다.

```
com.wanted.aop.section02.MemberService$$SpringCGLIB$$0
```

이름 뒤에 뭐가 붙어 있다. 스프링이 `MemberService`를 감싼 대리인을 만들어서 진짜인 척 건네준 것이다. [전날]({% post_url 2026-10-26-spring-ioc-di %}) `new`를 스프링에 맡긴 덕분에 이런 바꿔치기가 가능하다.

```mermaid
sequenceDiagram
    participant M as main
    participant P as 프록시
    participant S as MemberService
    M->>P: getMember()
    P->>P: 시간 재기 시작, Before 로그
    P->>S: 진짜 getMember()
    S-->>P: 결과 또는 예외
    P->>P: After 로그, 걸린 시간 출력
    P-->>M: 결과 또는 예외
```

그래서 같은 클래스 안에서 `this`로 부르면 대리인을 안 거치고, 로그도 안 남는다.

## 시간을 쟀을 뿐인데 예외가 바뀌었다

코드가 깔끔해져서 기분 좋게 AOP 전과 후의 출력을 나란히 놓았는데, 다른 줄이 있었다. 없는 회원을 조회하면 전에는 `IllegalArgumentException`이 잡혔는데 이제는 `RuntimeException`이 잡힌다.

```java
try {
    return joinPoint.proceed();
} catch (Throwable e) {
    throw new RuntimeException(e);
}
```

시간을 재는 `@Around`가 예외를 잡아서 다른 예외로 포장하고 있었다. `IllegalArgumentException`만 골라 처리하던 코드가 있었다면 전부 무용지물이 된다. 핵심 코드는 한 글자도 안 고쳤는데 동작이 바뀐 것이다. 잡지 말고 그대로 내보내야 한다.

```java
public Object performance(ProceedingJoinPoint joinPoint) throws Throwable {
    long startTime = System.currentTimeMillis();
    try {
        return joinPoint.proceed();
    } finally {
        // 걸린 시간 출력
    }
}
```

## 비밀번호 변경 로그에 비밀번호가

더 놀란 건 이쪽이다.

```
[Before 로그] updatePassword 메서드 실행 시작 됨, 매개변수 : user@example.com , pass0123 , pass0234 ,
[Before 로그] registerMember ... MemberDTO(email=user@example.com, password=pass0123, ...)
```

옛 비밀번호와 새 비밀번호가 사이좋게 찍혀 있다. AOP를 쓰기 전에는 이메일만 골라 남겼는데, 매개변수를 전부 출력하게 바꾸면서 같이 나온 것이다. 한 번에 모든 메서드에 적용된다는 장점이 실수에도 그대로 적용됐다.

10월 1일의 [`toString()`]({% post_url 2026-10-01-java-string-array-class %})이 찍던 비밀번호, 설정 파일을 읽고 찍던 비밀번호에 이어 세 번째다. 이쯤 되면 우연이 아니라 버릇이다. 출력문을 쓸 때 편한 대로 통째로 찍는 버릇.

두 군데를 고쳤다. (예시 코드)

```java
// 값 대신 개수만 남긴다
System.out.println("[Before 로그] " + methodName + " 매개변수 : " + args.length + "개");

// DTO를 출력할 때 비밀번호는 뺀다
@ToString.Exclude
private String password;
```

반환값을 찍는 `@AfterReturning`에서도 새고 있었는데 `@ToString.Exclude`로 같이 막혔다. 이 정도로 데었으니 다음에는 안 그럴 것 같지만, 11월에 [로그인을 만들 때]({% post_url 2026-11-06-spring-security-session %}) 한 번 더 나온다.

지금까지의 스프링은 `main`에서 실행했다. 다음은 웹이다. 주소마다 클래스를 만들던 서블릿이 [어떻게 짧아지는지]({% post_url 2026-10-28-spring-mvc-request-mapping %}) 볼 차례다.

## 더 학습하면 좋은 개념

- **`@Transactional`**: 스프링의 트랜잭션도 AOP로 동작한다. 같은 클래스 안에서 부르면 적용되지 않는 이유까지 이어진다.
- **커스텀 애너테이션 포인트컷**: 패키지 이름 대신 `@LogTime` 같은 표시를 붙인 메서드만 고를 수 있다.
- **로깅 라이브러리(SLF4J, Logback)**: `System.out.println` 대신 쓰는 도구다. 중요도별로 나누고 파일로 저장할 수 있다.

## 참고 자료

- [Spring - AOP](https://docs.spring.io/spring-framework/reference/core/aop.html)
- [Spring - AOP 용어](https://docs.spring.io/spring-framework/reference/core/aop/introduction-defn.html)
- [Spring - Advice 선언하기](https://docs.spring.io/spring-framework/reference/core/aop/ataspectj/advice.html)
- [Spring - 프록시 동작 방식](https://docs.spring.io/spring-framework/reference/core/aop/proxying.html)
- [OWASP - 로깅할 때 빼야 할 정보](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html)
