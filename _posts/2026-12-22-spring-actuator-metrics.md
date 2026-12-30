---
layout: post
title: "서버야, 지금 괜찮니? (Actuator, 메트릭)"
date: 2026-12-22 21:00:00 +0900
categories: [서버 운영, 스프링]
tags: [java, spring, actuator, micrometer, metrics]
mermaid: true
---

지금까지 서버가 괜찮은지 알아보는 방법은 하나였다. 주소를 쳐 보고 화면이 나오면 괜찮은 거다. 그런데 화면이 나온다고 정말 괜찮은 걸까? 결제 시스템이 전부 거절하고 있어도 강좌 목록은 잘만 나온다.

Actuator를 넣으면 서버에게 직접 물어볼 수 있다.

```
GET :8081/actuator/health
{"status":"UP", "components":{"db":{"status":"UP"}, "paymentGateway":{"status":"UP"}, ...}}
```

DB, 디스크, 그리고 우리가 끼워 넣은 결제 시스템까지 하나씩 대답한다. 결제 시스템을 거절 모드로 바꾸고 다시 물었다.

```
503
"paymentGateway":{"status":"DOWN","details":{"message":"외부 결제 시스템 거부"}}
"status":"DOWN"
```

하나가 `DOWN`이면 전체가 `DOWN`이고 응답도 503이 된다. 숫자만 보는 프로그램도 알아듣는다.

포트가 8080이 아니라 8081인 건 일부러다. 손님이 쓰는 문과 직원이 쓰는 문을 나눈 것이다. 8080으로 `/actuator/health`를 부르면 404다. 환경 설정을 보여 주는 `env`나 메모리를 통째로 내려받는 `heapdump`도 열지 않아서 404가 나온다. 비밀번호를 여러 번 흘려 본 사람으로서 이건 열어 놓고 싶지 않다.

## 아무것도 안 했는데 숫자가 60개

`/actuator/metrics`에는 이름이 60개 넘게 나온다. 메모리, 스레드, 요청 수. 코드를 한 줄도 안 썼는데 다 세고 있었다. 강좌 목록을 세 번 부르고 물어보면 정확히 3이라고 한다.

정원이 2명인 강좌에 세 번째로 신청해 봤다. "정원이 가득 찼습니다"와 함께 500이 왔고, 500을 세는 숫자도 하나 올라갔다.

이게 마음에 걸렸다. 정원이 찬 건 서버가 고장 난 게 아니라 제대로 거절한 것이다. 이런 게 500으로 쌓이면 진짜 고장이 났을 때 숫자를 봐도 모른다. [어제]({% post_url 2026-12-21-spring-cache %}) 없는 강좌를 찾았을 때 나온 500도 같은 문제였다.

```java
HttpStatus status = switch (e) {
    case IllegalStateException rejected -> HttpStatus.CONFLICT;     // 정원 초과
    case NoSuchElementException notFound -> HttpStatus.NOT_FOUND;   // 없는 강좌
    default -> HttpStatus.INTERNAL_SERVER_ERROR;                    // 진짜 서버 오류
};
```

이제 정원 초과는 409, 없는 수강은 404다. 10월에는 상태 코드를 브라우저 때문에 맞췄는데, 이번에는 나중에 숫자를 볼 나를 위해 맞춘 셈이다.

## 시간 재기, 이번에는 셋 다

시간 재는 코드는 10월에 세 번 짰다. [필터]({% post_url 2026-10-23-servlet-cookie-session-filter %}), [AOP]({% post_url 2026-10-27-spring-aop %}), [인터셉터]({% post_url 2026-10-29-spring-exception-interceptor %}). 그때는 콘솔에 찍고 끝이었다. 이번에는 콘솔 대신 `MeterRegistry`라는 저장소에 넣는다. 그리고 재는 자리가 왜 달라야 하는지 처음으로 이유가 생겼다.

| 어디서 | 무엇을 |
|---|---|
| 인터셉터 | 모든 API 요청의 수와 시간 |
| AOP | 서비스 메서드, 외부 시스템을 부르는 메서드 |
| `@RestControllerAdvice` | 어떤 오류가 몇 번 났는지 |
| 결제 서비스 안 | 결제가 완료됐는지 실패했는지 |

결제를 한 번 하고 각자에게 물어봤다. 인터셉터는 결제 요청과 결과 조회, 두 번을 봤다. AOP는 `start`와 `finish`를 봤다. `finish`는 3초 뒤 [다른 스레드]({% post_url 2026-12-18-spring-async-retry %})에서 실행된 일이라 웹 요청만 보는 인터셉터에는 안 보인다. 외부 시스템을 부르는 시간은 3.002초로 따로 찍혔다.

인터셉터는 `postHandle`이 아니라 `afterCompletion`에서 시간을 멈춘다. 10월에 예외가 나면 `postHandle`이 안 불린다고 적어 놨던 그 이유다. 실패한 요청이 빠지면 숫자가 실제보다 좋아 보인다.

AOP 코드도 그때 고친 모양 그대로다. 예외를 포장하지 않고 다시 던지고, 시간은 `finally`에서 남긴다. 한 번 데어 본 자리라 눈에 바로 들어왔다.

## 성공한 요청, 실패한 결제

결제 시스템을 거절 모드로 두고 한 번 더 결제했다. 응답은 202, 접수 성공이다. 3초 뒤 결제는 실패했다. 숫자들을 다시 봤다.

```
lms.api.errors                      2   (아까 그대로)
lms.payment.results result:failed   1
```

오류를 세는 쪽은 아무것도 모른다. API 입장에서는 접수를 잘 받았으니 실패가 아니다. 결제가 실패했다는 건 결제 코드만 안다. 그래서 이 숫자는 자동으로 못 세고, 결제 서비스 안에서 한 줄로 직접 센다.

```java
meterRegistry.counter("lms.payment.results", "result", approved ? "completed" : "failed")
        .increment();
```

```mermaid
flowchart LR
    A[결제 요청] --> B["202 접수 (API는 성공)"]
    B --> C["3초 뒤 다른 스레드"]
    C --> D{결제 결과}
    D -->|승인| E["completed +1"]
    D -->|거절| F["failed +1"]
```

이걸 안 셌으면 오류 0건인 화면을 보면서 "오늘도 평화롭네" 했을 것이다. 손님은 아무도 결제를 못 하고 있는데.

## 서버를 안 끄고 로그 켜기

마지막으로 신기했던 것 하나. 결제 쪽 로그를 `DEBUG`로 바꾸는 요청을 보냈더니, 서버를 다시 켜지도 않았는데 안 보이던 줄이 나왔다.

```
[결제 시스템] 승인 응답 - paymentId=195, approved=true
```

문제가 생긴 순간에 서버를 껐다 켜면 그 상황도 같이 사라진다. 켜 놓은 채로 자세히 볼 수 있다는 게 생각보다 크다. 다 보고 나면 다시 꺼야 한다.

이제 서버는 물어보면 대답한다. 하지만 물어본 그 순간의 숫자만 알려 준다. 5분 전에 어땠는지는 모른다. 그래서 [계속 물어보고 적어 두는 프로그램]({% post_url 2026-12-23-prometheus-grafana-k6 %})이 필요하다.

## 더 학습하면 좋은 개념

- **카디널리티**: 태그에 결제 번호를 넣으면 번호마다 숫자가 하나씩 생긴다. `/payments/1` 대신 `/payments/{paymentId}`로 묶는 이유다.
- **liveness와 readiness**: 살아 있는지와 손님을 받을 수 있는지는 다르다. 결제 시스템이 멈췄다고 서버를 재시작하면 안 되는 이유와 이어진다.
- **Micrometer**: 숫자를 모으는 코드와 보내는 곳을 나눠 준다. 모니터링 도구를 바꿔도 코드는 그대로다.

## 참고 자료

- [Spring Boot - Actuator 엔드포인트](https://docs.spring.io/spring-boot/reference/actuator/endpoints.html)
- [Spring Boot - 메트릭](https://docs.spring.io/spring-boot/reference/actuator/metrics.html)
- [Micrometer - Timer](https://docs.micrometer.io/micrometer/reference/concepts/timers.html)
