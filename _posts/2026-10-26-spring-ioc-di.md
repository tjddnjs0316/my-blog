---
layout: post
title: "new를 안 썼는데 객체가 생겼다 (IoC, DI)"
date: 2026-10-26 21:00:00 +0900
categories: [Backend]
tags: [java, spring, ioc, di, bean]
mermaid: true
---

[몬스터를 만들 때도]({% post_url 2026-10-07-java-encapsulation %}), DB에 연결할 때도 늘 `new`부터 썼다. 스프링 첫날에 나온 코드에는 그 `new`가 없다.

```java
PaymentService payment = context.getBean("paymentService", PaymentService.class);
```

달라고 하면 준다. 누가 언제 만들었는지는 적혀 있지 않다. 뭐가 좋아서 이렇게 하는지 알려면 스프링 없이 만든 코드부터 봐야 했다.

## 네이버페이에서 카카오페이로

수업 예제는 결제 프로그램이다. 처음 버전에는 결제 방법을 바꾼 흔적이 남아 있다.

```java
public PaymentService() {
//  this.naverPayGateway = new NaverPayGateway();
    this.kakaoPayGateway = new KakaoPayGateway();
}
```

네이버페이를 카카오페이로 바꾸느라 필드, 생성자, 결제하는 줄까지 세 군데를 고쳤다. 게다가 카카오페이는 수량이 `int`, 네이버페이는 `double`이라 그냥 바꿔 끼울 수도 없었다. 그래서 먼저 모양을 맞췄다.

```java
public interface PaymentInterface {
    boolean processPay(String orderId, int amount);
}
```

`PaymentService`는 어떤 결제인지 모른 채로 밖에서 받기만 한다.

```java
private final PaymentInterface paymentInterface;

public PaymentService(PaymentInterface paymentInterface) {
    this.paymentInterface = paymentInterface;
}
```

`Animal` 변수에 [너구리도 코알라도 넣었던 것]({% post_url 2026-10-06-java-singleton-inheritance %})이 여기에 쓰인다. 그때는 신기한 문법 정도로 봤는데, 결제 방법을 갈아 끼우는 자리에 놓으니 왜 배웠는지 알겠다.

## new는 사라진 게 아니라 이사 갔다

그럼 카카오페이는 누가 넣어 줄까? 설정 클래스에 적어 두면 스프링이 한다.

```java
@Configuration
public class AppConfig {
    @Bean
    public KakaoPayGateway kakaoPayGateway() {
        return new KakaoPayGateway();
    }

    @Bean
    public PaymentService paymentService() {
        return new PaymentService(kakaoPayGateway());
    }
}
```

`new`가 여기 다 모여 있었다. 스프링이 관리하는 객체를 빈, 만들고 이어 주는 일을 스프링이 맡는 것을 제어의 역전(IoC)이라고 부른다.

```mermaid
flowchart LR
    C[AppConfig] --> I[IoC 컨테이너]
    I --> K[KakaoPayGateway]
    I --> P[PaymentService]
    K -->|주입| P
    M[main] -->|getBean| I
```

네이버페이로 돌아가고 싶으면 이제 `AppConfig` 한 줄만 고치면 된다.

## 두 번 달라고 하면 두 개를 줄까?

같은 빈을 두 번 꺼내서, 첫 번째로만 결제하고 두 번째에게 주문 번호를 물어봤다. 둘 다 `order-001`이라고 답했다. 하나를 같이 쓰고 있다. 퀴즈에서 헤맸던 싱글톤을 스프링은 기본으로 해 준다. `prototype`으로 바꾸면 따로 만들어서 두 번째는 `null`이다.

편하지만 서블릿에서 `serviceCount`가 계속 올라가던 것과 같은 주의점이 따라온다. 필드에 주문 번호를 넣어 두면 다른 사람에게 내 주문 번호가 보인다.

빈이 많아지면 `@Bean`을 하나씩 적는 대신 클래스에 `@Component`를 붙이고 `@ComponentScan`이 찾게 한다. 수업 주석에는 범위를 안 적으면 "같은 패키지까지만" 찾는다고 되어 있었는데, 하위 패키지에 클래스를 하나 넣어 보니 찾아냈다. (예시 코드) 아래쪽은 다 찾고, 위쪽이나 옆쪽을 못 찾는 것이다. 문서에도 그렇게 나온다. [주석을 실험으로 고친 것]({% post_url 2026-10-19-jdbc-preparedstatement %})이 이걸로 두 번째다.

## 예제가 중간에 멈췄다

넣어 주는 방법은 필드, setter, 생성자 세 가지다. 셋을 비교하는 예제를 돌렸더니 두 번째에서 죽었다.

```
BeanNotOfRequiredTypeException: Bean named 'setter' is expected to be of type
'...field.PaymentServiceField' but was actually of type '...setter.PaymentServiceSetter'
```

```java
PaymentServiceField pay2 = context.getBean("setter", PaymentServiceField.class);
```

앞의 예제를 복사하고 이름만 `setter`로 바꿨다. 타입은 그대로다. [판매 상태에 4가 들어갔던 것]({% post_url 2026-10-15-jdbc-connection-resultset %})도 윗줄을 복사하다 생긴 일이었다. 다행히 이번에는 예외 메시지에 답이 다 적혀 있어서 타입을 고치니 끝까지 돌아갔다.

세 방법 중에는 생성자 주입을 쓰라고 한다. 이유도 직접 볼 수 있었다. setter 방식 클래스를 `new`로 만들어 바로 결제하니 `NullPointerException`이 났다. 생성자 방식은 값을 안 넣으면 컴파일부터 안 된다. 필드 방식 예제에는 이런 줄도 있었다.

```java
paymentInterface = new NaverPayGateway();
```

스프링이 넣어 준 걸 버리고 다른 걸로 바꿔치기하는 코드인데 아무도 안 막는다. 생성자 방식에서는 필드가 `final`이라 이 줄을 아예 쓸 수 없다.

마지막으로 `PaymentInterface`를 구현한 빈을 두 개 등록해 봤다. (예시 코드) 스프링은 대충 하나 고르지 않고 `expected single matching bean but found 2`라며 시작을 거부했다. `@Primary`나 `@Qualifier`로 내가 정해 줘야 한다.

객체를 스프링이 갖고 있으면 할 수 있는 게 하나 더 있다. 진짜 객체 대신 [살짝 다른 걸 건네주는 것]({% post_url 2026-10-27-spring-aop %})이다.

## 더 학습하면 좋은 개념

- **빈 생명주기**: 빈이 만들어지고 사라질 때 할 일을 정할 수 있다. DB 연결처럼 정리가 필요한 자원에 쓴다.
- **개방-폐쇄 원칙(OCP)**: 확장에는 열려 있고 변경에는 닫혀 있어야 한다는 원칙이다. 이날 인터페이스를 쓴 이유다.
- **순환 참조**: 두 빈이 서로를 필요로 하면 시작할 때 실패한다. 설계를 다시 볼 신호가 된다.

## 참고 자료

- [Spring - IoC 컨테이너 소개](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
- [Spring - 의존성 주입](https://docs.spring.io/spring-framework/reference/core/beans/dependencies/factory-collaborators.html)
- [Spring - 빈 스코프](https://docs.spring.io/spring-framework/reference/core/beans/factory-scopes.html)
- [Spring - 클래스패스 스캔](https://docs.spring.io/spring-framework/reference/core/beans/classpath-scanning.html)
- [Spring - @Primary로 후보 정하기](https://docs.spring.io/spring-framework/reference/core/beans/annotation-config/autowired-primary.html)
