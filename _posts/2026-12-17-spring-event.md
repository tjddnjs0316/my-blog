---
layout: post
title: "결제는 됐는데 알림 때문에 취소된다고? (Spring Event)"
date: 2026-12-17 21:00:00 +0900
categories: [스프링, 데이터베이스]
tags: [java, spring, event, transaction]
mermaid: true
---

강의 하나를 결제하면 세 가지 일이 일어난다. 결제를 저장하고, 수강을 승인하고, "결제가 완료되었습니다"라는 알림을 보낸다. 순서대로 부르면 되니까 어려울 게 없어 보였다.

```java
@Transactional
public Payment pay(Long enrollmentId, int amount) {
    Payment payment = paymentRepository.save(new Payment(enrollmentId, amount));

    enrollmentService.approve(enrollmentId);
    notificationSender.send(amount + "원 결제가 완료되었습니다.");
    return payment;
}
```

수업 코드에는 알림 시스템을 일부러 고장 내는 스위치가 있다. 켜고 다시 결제해 봤다. 500이 나왔다. 알림이 안 갔으니 거기까지는 그럴 수 있다. 그런데 DB를 보니 결제도 없고, 수강도 신청 상태 그대로다.

10월에 [3000원을 옮기면서]({% post_url 2026-10-13-sql-join-transaction %}) 트랜잭션은 전부 되거나 전부 안 되는 거라고 배웠다. 배운 대로 됐다. 문제는 알림까지 그 "전부"에 들어가 있었다는 것이다. 문자 한 통 못 보냈다고 결제를 취소하는 가게는 없다.

## 누가 듣는지 모르고 말하기

결제 서비스가 수강과 알림을 둘 다 알고 있는 것도 걸린다. 나중에 포인트 적립이 생기면 또 결제 코드를 고쳐야 한다. 그래서 결제는 "결제가 끝났다"고 말만 하고, 듣는 쪽이 알아서 움직이게 바꿨다.

```java
// 말하는 쪽
eventPublisher.publishEvent(
        new PaymentCompletedEvent(payment.getPaymentId(), enrollmentId, amount)
);

// 듣는 쪽
@EventListener
@Order(1)
public void approve(PaymentCompletedEvent event) {
    enrollmentService.approve(event.enrollmentId());
}
```

11월에 [버튼에 클릭을 걸어 두던 것]({% post_url 2026-11-18-dom-event %})과 비슷하다. 버튼은 누가 듣고 있는지 모른다. 15만 원 이상일 때만 관리자에게도 알리는 리스너를 하나 더 붙였는데, 결제 코드는 한 글자도 안 건드렸다.

코드가 깔끔해졌으니 이제 해결됐겠지 하고 다시 알림을 고장 냈다. 또 500이다. 결제도 또 없다.

로그를 보면 이유가 보인다.

```
[io-18151-exec-1] EnrollmentService : 수강 승인됨, 트랜잭션=...PaymentService.pay
[io-18151-exec-1] NotificationSender : [알림] 150000원 결제가 정상 완료 되었습니다!
[io-18151-exec-1] PaymentService : 결제하기 메서드 끝 (아직 커밋 전)
```

스레드도 같고 트랜잭션 이름도 `PaymentService.pay`다. 이벤트로 바꿔도 결국 같은 자리에서 차례로 실행된다. 코드에서 서로 모르게 됐을 뿐 운명은 그대로 묶여 있었다. "이벤트"라는 말만 듣고 따로 돌아갈 줄 알았다.

## 도장 찍은 다음에 말하기

그럼 결제가 확실히 저장된 다음에 알리면 된다. 리스너의 애너테이션 하나가 바뀐다.

```java
@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
@Transactional(propagation = Propagation.REQUIRES_NEW)
public void approve(PaymentCompletedEvent event) {
    enrollmentService.approve(event.enrollmentId());
}
```

```mermaid
sequenceDiagram
    participant P as 결제
    participant DB as DB
    participant E as 수강 리스너
    participant N as 알림 리스너
    P->>DB: 결제 저장
    P->>P: 이벤트 발행 (아직 아무도 안 움직임)
    P->>DB: 커밋
    DB-->>E: 커밋된 뒤 실행
    E->>DB: 새 트랜잭션으로 수강 승인
    DB-->>N: 커밋된 뒤 실행
    N--xN: 알림 실패
    Note over P,DB: 결제와 수강 승인은 그대로 남는다
```

알림을 고장 낸 채로 결제하니 이번에는 200이다. 결제도 있고 수강도 승인됐다. 알림 실패는 콘솔에만 남는다.

결제 목록을 보면 번호가 1, 3, 5다. 2번과 4번은 취소된 결제가 번호만 쓰고 간 자리다. 실패가 구멍으로 남아 있는 게 조금 신기했다.

## 승인됐다고 했잖아

위 코드에서 `REQUIRES_NEW`가 왜 필요한지 궁금했다. [11월에]({% post_url 2026-11-03-jpa-entity-mapping %}) 실험했을 때는 안쪽이 실패해도 바깥을 지키려고 쓰는 옵션이었다. 여기서는 이미 커밋이 끝났는데 뭘 지킨다는 걸까? 수업 주석에도 먼저 빼고 확인해 보라고 되어 있어서 그 줄을 지우고 실행했다.

```
[수강] 수강 승인됨 - enrollmentId=4
[알림] 100000 원 결제 완료!
```

200이 왔고 로그에도 승인됐다고 나온다. DB를 열었다.

```
enrollment_id  status
4              APPLIED
```

승인이 안 됐다. 에러도 없다. SQL 로그를 다시 보니 `select`만 있고 `update`가 없었다. 커밋은 이미 끝났는데 스프링은 아직 그 트랜잭션을 다 치우지 않은 상태고, 뒤늦게 온 변경은 거기에 얹혔다가 저장되지 못하고 사라진다. `REQUIRES_NEW`는 새 트랜잭션을 열어서 따로 커밋하라는 뜻이었다.

조용한 실패는 여러 번 만났지만 이번이 제일 고약하다. 로그가 거짓말을 한다. 정확히는 "바꾸라고 했다"를 찍은 건데 나는 "바뀌었다"로 읽었다. 돈이 걸린 화면이면 로그 말고 DB까지 봐야 한다.

그럼 그냥 `@Transactional`만 붙이면 어떨까? 이건 서버가 아예 안 켜진다.

```
@TransactionalEventListener method must not be annotated with @Transactional
unless when declared as REQUIRES_NEW or NOT_SUPPORTED
```

조용히 틀리는 것보다 이쪽이 훨씬 고맙다.

아직 남은 게 하나 있다. 리스너는 여전히 같은 스레드에서 돈다. 알림이 3초 걸리면 손님도 3초를 기다린다. [떡볶이가 끓는 동안 주문을 받던 이야기]({% post_url 2026-11-20-javascript-async %})를 이번에는 [서버에서]({% post_url 2026-12-18-spring-async-retry %}) 할 차례다.

## 더 학습하면 좋은 개념

- **아웃박스 패턴**: 커밋 직후에 서버가 꺼지면 이벤트는 사라진다. 보낼 말을 DB에 같이 저장해 두는 방법이다.
- **메시지 큐(Kafka, RabbitMQ)**: 스프링 이벤트는 서버 한 대 안에서만 들린다. 다른 서버에 알리려면 필요하다.
- **트랜잭션 동기화**: 커밋 전후에 끼어드는 원리다. `AFTER_COMMIT`에서 저장이 왜 사라졌는지 더 정확히 알 수 있다.

## 참고 자료

- [Spring - 이벤트 발행과 구독](https://docs.spring.io/spring-framework/reference/core/beans/context-introduction.html)
- [Spring - 트랜잭션에 묶인 이벤트](https://docs.spring.io/spring-framework/reference/data-access/transaction/event.html)
- [Spring - 트랜잭션 전파](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)
