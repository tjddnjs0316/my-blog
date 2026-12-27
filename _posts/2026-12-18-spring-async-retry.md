---
layout: post
title: "3초짜리 결제를 기다리지 않는 방법 (비동기, 재시도)"
date: 2026-12-18 21:00:00 +0900
categories: [Backend]
tags: [java, spring, async, retry, scheduler]
mermaid: true
---

외부 결제 시스템은 답을 주는 데 3초가 걸린다. 그동안 손님 화면은 멈춰 있다. 자바스크립트에서는 떡볶이를 타이머에 맡기고 다음 주문을 받았다. 스프링에서는 메서드 위에 `@Async`를 붙인다.

2초 걸리는 알림으로 먼저 재 봤다.

| 방법 | 응답까지 |
|---|---|
| 그냥 호출 | 2018ms |
| `@Async` | 0ms |
| 이메일과 문자를 동시에 (`CompletableFuture`) | 2006ms |
| 같은 클래스 안에서 두 번 호출 | 4011ms |

마지막 줄이 이상하다. 부르는 메서드에 분명히 `@Async`가 붙어 있는데 4초를 꼬박 기다렸다. 콘솔을 보니 `async-1`이 아니라 요청을 받은 스레드가 직접 일하고 있었다. [AOP에서]({% post_url 2026-10-27-spring-aop %}) `this`로 부르면 대리인을 안 거친다고 적어 놓은 게 이거다. 두 달 전 글이 여기서 도움이 될 줄은 몰랐다.

0ms라는 숫자도 공짜는 아니다. 맡긴 일이 실패해도 부른 쪽은 모른다. 일부러 예외를 낸 요청에도 "요청 성공"이 돌아왔고 에러는 콘솔에만 남았다. 일하는 스레드도 정해져 있다. 2개로 시작해 줄이 10개 차면 4개까지 늘어나는 설정인데, 20건을 한꺼번에 맡기니 14건만 받고 6건은 거절했다.

## 접수됐습니다

결제에 적용하면 이렇게 된다. 결제를 `REQUESTED`로 저장하고 바로 202를 준다. 끝났다는 뜻이 아니라 접수했다는 뜻이다. 3초 뒤에 답이 오면 다른 스레드가 `COMPLETED`나 `FAILED`로 바꾼다.

```java
Payment payment = paymentService.start(enrollmentId, amount);

paymentGateway.approve(payment.getPaymentId(), payment.getAmount())
        .thenAccept(approved -> paymentService.finish(payment.getPaymentId(), approved));

return payment;
```

`thenAccept`는 자바스크립트의 `then`과 거의 같은 자리에 있다. 응답은 0.01초 만에 왔고, 3초 뒤에 다시 조회하니 `COMPLETED`였다.

## 대답이 없는 건 실패가 아니다

외부 시스템은 가끔 대답을 안 한다. 이때 제일 헷갈린 게 "응답이 없다"와 "거절당했다"의 차이였다. 카드 한도 초과는 몇 번을 다시 해도 거절이다. 응답이 없는 건 결과를 모르는 것이다. 돈은 이미 나갔을 수도 있다.

그래서 응답이 없을 때만 다시 시도한다.

```java
@Async
@Retryable(includes = GatewayTimeoutException.class, maxRetries = 3, delay = 500, multiplier = 2)
public CompletableFuture<Boolean> approve(Long paymentId, int amount) {
```

두 번 연속 응답이 없게 해 놓고 결제했다.

```
16:54:55.964 승인 요청 - paymentId=3
16:54:56.970 결제 처리 (paymentId 당 한 번만 실행된다.) - 승인=true
16:54:56.970 응답 시간 초과
16:54:57.484 승인 요청 - paymentId=3
16:54:58.500 응답 시간 초과
16:54:59.514 승인 요청 - paymentId=3
16:55:00.527 결제 완료됨 - paymentId=3
```

요청은 세 번 갔는데 "결제 처리"는 한 번이다. 결제 시스템이 `paymentId`를 보고 이미 처리한 결제면 처음 결과를 돌려준다. 이게 없으면 재시도할 때마다 돈이 빠져나간다. 다시 하기 전에 다시 해도 되는 일인지부터 봐야 한다.

재시도 세 번을 다 써도 답이 없으면 `REQUESTED`로 남겨 둔다. 5초마다 도는 스케줄러가 15초 넘게 멈춰 있는 결제를 찾아서 결과를 물어보고 마무리한다. 열 번 연속 실패하게 해 두고 기다렸더니 스케줄러가 `COMPLETED`로 바꿔 놓았다.

```mermaid
flowchart TD
    A[결제하기] --> B["REQUESTED 저장, 202 응답"]
    B --> C{결제 시스템 응답}
    C -->|승인 또는 거절| D["COMPLETED / FAILED"]
    C -->|응답 없음| E{재시도 3번 남았나?}
    E -->|남음| C
    E -->|다 씀| F[REQUESTED로 남김]
    F --> G[스케줄러가 15초 뒤 확인]
    G --> D
```

## 서버를 진짜로 꺼 봤다

수업 파일 맨 아래에 실습이 하나 적혀 있다. 결제하고 1초 안에 서버를 끄면 어떻게 될까? 적힌 정답은 "20초쯤 뒤 `FAILED`로 정리된다"였다.

결제를 보내고 0.4초 만에 서버를 강제로 껐다가 다시 켰다. 1분을 기다려도 `REQUESTED`다. 콘솔에는 5초마다 같은 말이 찍히고 있었다.

```
java.lang.NullPointerException: Cannot invoke "java.lang.Boolean.booleanValue()"
because "approved" is null
```

스케줄러가 물어본 결과를 받아 넘기는 부분이다.

```java
Boolean approved = paymentGateway.findResult(payment.getPaymentId());
// 결제 시스템 기록이 없다 == 요청이 도착하지 않았다 == 돈이 빠져나가지 않았다 => 실패이다.
payment.finish(approved);
```

주석은 완벽하다. 기록이 없으면 실패라고 이유까지 적혀 있다. 그런데 코드에는 그 말이 없다. 기록이 없으면 `null`이 오는데, `finish(boolean)`에 `null`을 넣으면 참도 거짓도 아니라서 터진다. [구조분해를 한다고 적어 놓고 중괄호를 빼먹었던]({% post_url 2026-12-01-nextjs-routing %}) 그날과 똑같다. 주석은 맞는데 코드가 틀렸다.

```java
payment.finish(Boolean.TRUE.equals(approved));
```

`true`일 때만 승인이고 `null`이면 실패다. 고쳐서 다시 켜니 스케줄러가 멈춰 있던 결제를 바로 `FAILED`로 바꿨다. `==`와 `equals`로 고생하던 게 10월이었는데, 이번에는 `equals`가 `null`까지 받아 줘서 살았다.

만약 서버를 안 꺼 봤으면 몰랐을 것이다. 평소에는 결제 시스템에 항상 기록이 있으니 이 줄이 `null`을 받을 일이 없다. 사고가 났을 때를 위해 만든 코드가 사고가 났을 때만 고장 나 있었다.

기다리지 않는 법은 배웠다. 다음은 [아예 안 물어보는 법]({% post_url 2026-12-21-spring-cache %})이다.

## 더 학습하면 좋은 개념

- **서킷 브레이커**: 계속 실패하는 시스템에는 한동안 요청을 아예 안 보낸다. 재시도가 오히려 장애를 키우는 걸 막는다.
- **ShedLock**: 서버가 여러 대면 스케줄러도 여러 번 돈다. 한 대만 실행하게 하는 도구다.
- **가상 스레드**: 자바 21부터 쓸 수 있는 가벼운 스레드다. 기다리는 일이 많은 작업에서 스레드 개수 걱정을 줄여 준다.

## 참고 자료

- [Spring - 비동기 실행과 스케줄링](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)
- [Spring - 재시도(Resilience)](https://docs.spring.io/spring-framework/reference/core/resilience.html)
- [Spring Boot - 스레드 풀 설정](https://docs.spring.io/spring-boot/reference/features/task-execution-and-scheduling.html)
- [Java 21 - CompletableFuture](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/CompletableFuture.html)
