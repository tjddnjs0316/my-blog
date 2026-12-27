---
layout: post
title: "두 번째부터는 DB에 안 물어본다 (Cache)"
date: 2026-12-21 21:00:00 +0900
categories: [Backend]
tags: [java, spring, cache, caffeine, ttl]
mermaid: true
---

강좌 목록을 한 번 부르니 1.28초가 걸렸다. 바로 다시 부르니 0.005초다. 코드를 고친 것도 아니고 컴퓨터가 빨라진 것도 아니다. 두 번째에는 DB에 안 갔다.

수업 코드는 차이가 보이도록 DB 조회에 일부러 1초를 넣어 뒀다. 처음 한 번과 두 번째를 비교해 주는 주소도 있어서 불러 봤다.

```
캐시 미스 1008.546 ms -> 캐시 적중 0.123 ms : 99.99% 감소 (8186배 빠름)
```

8186배라니 광고 문구 같다. 1초는 일부러 넣은 값이니 숫자는 믿지 말고, DB에 가는 것과 안 가는 것의 차이로만 봤다.

## 11월에도 본 적이 있다

같은 걸 두 번 물으면 한 번만 가는 일은 [JPA의 1차 캐시]({% post_url 2026-11-02-jpa-persistence-context %})에서도 봤다. 그쪽은 트랜잭션 하나가 끝나면 같이 사라진다. 이번 캐시는 서버 안에 계속 남아서 다른 사람이 물어봐도 같은 답을 준다. 내가 한 번 기다리면 다음 사람은 안 기다린다.

쓰는 법은 메서드 위에 한 줄이다.

```java
@Cacheable(value = "course", key = "#courseId")
public CourseDTO findCourse(Long courseId) {
```

```mermaid
flowchart LR
    A[강좌 2번 주세요] --> B{캐시에 있나?}
    B -->|있다| C[바로 준다]
    B -->|없다| D[DB에서 찾는다]
    D --> E[캐시에 넣는다]
    E --> C
```

이것도 대리인이 앞에서 가로채는 방식이다. 로그, 트랜잭션, 비동기에 이어 네 번째다. 스프링이 메서드 위에 뭔가를 붙이라고 하면 이제는 대리인부터 떠올린다.

## 99,000원인데 150,000원

빨라진 대신 새 문제가 생긴다. 스프링 강좌 가격은 15만 원이다. DB에서 직접 9만 9천 원으로 바꾸고 다시 조회했다.

```
{"courseId":2,"title":"스프링 핵심 원리","price":150000, ...}
```

옛날 가격이다. 캐시는 DB가 바뀐 줄 모른다. 할인을 시작했는데 손님은 정가를 보고 있다.

그래서 유통기한을 정해 둔다. 주석에는 "10초 뒤에는 DB를 다시 본다"고 되어 있었다. 1초마다 새로 고치면서 기다렸다. 10초가 지났는데 그대로다. 20초도 그대로다. 29초가 되어서야 99,000원이 나왔다.

코드를 열었다.

```java
.expireAfterWrite(Duration.ofSeconds(30))   // TTL : 저장하고 10초가 지나면 만료 (cause=EXPIRED)
```

한 줄 안에서 코드는 30초, 주석은 10초라고 한다. 옆에 있는 테스트용 파일에도 전부 10초로 적혀 있었다. 숫자를 바꾸면서 주석은 안 바꾼 것 같다. [지난 글]({% post_url 2026-12-18-spring-async-retry %})에서는 주석이 맞고 코드가 틀렸는데 이번에는 누가 맞는지도 알 수 없다. 숫자를 10으로 맞추고 다시 재니 11초 만에 새 가격이 나왔다.

시간을 안 재 봤으면 "10초쯤이겠지" 하고 넘어갔을 것이다. 가격이 30초 늦게 바뀌는 것과 10초 늦게 바뀌는 건 가게 입장에서는 다른 이야기다.

## 바꾼 사람이 캐시도 치운다

기다리지 않으려면 가격을 바꾸는 쪽에서 캐시도 손대면 된다.

```java
@Caching(
        put = @CachePut(value = "course", key = "#courseId"),
        evict = @CacheEvict(value = "availableCourses", allEntries = true)
)
public CourseDTO changePrice(Long courseId, int price) {
```

강좌 하나짜리는 새 값으로 갈아 끼우고, 목록은 통째로 버린다. 가격을 12만 원으로 바꾸자 콘솔에 이렇게 나왔다.

```
[강좌] 강좌 수정됨 - courseId=2, price=120000
[캐시 삭제] key=2, cause=REPLACED
[캐시 삭제] key=SimpleKey [], cause=EXPLICIT
```

상세는 0.004초 만에 새 가격이 나왔고, 목록은 버렸으니 다시 1초가 걸렸지만 역시 새 가격이었다. 유통기한이 다 되면 `EXPIRED`, 갈아 끼우면 `REPLACED`, 직접 버리면 `EXPLICIT`이다. 왜 사라졌는지 이유가 남으니 따라가기 편하다.

물론 이건 우리 코드로 바꿨을 때만 된다. 누가 DB를 직접 고치면 캐시는 여전히 모른다. 유통기한은 그럴 때를 위한 보험이다.

## 없는 강좌는 매번 1초

마지막으로 없는 번호인 99번을 두 번 불러 봤다. 둘 다 1초가 걸렸고 둘 다 500이다.

없는 강좌는 저장할 값이 없으니 캐시에 안 남는다. 누가 없는 번호만 계속 부르면 캐시가 있어도 매번 DB까지 간다. 그리고 500은 틀린 숫자다. 서버가 잘못한 게 아니라 없는 걸 찾은 것이니 404여야 한다. [10월부터]({% post_url 2026-10-29-spring-exception-interceptor %}) 상태 코드만 보면 이게 눈에 걸린다. 이 문제는 다음 수업에서 제대로 고친다.

이번 달에는 시간을 재는 일이 부쩍 많았다. 1초마다 새로 고치고, 콘솔에서 시각을 빼 보고. 손으로 재는 데도 한계가 있으니, 다음에는 [서버가 자기 상태를 직접 말하게]({% post_url 2026-12-22-spring-actuator-metrics %}) 한다.

## 더 학습하면 좋은 개념

- **Redis**: 캐시를 서버 밖에 둔다. 서버가 두 대면 지금 방식은 각자 다른 값을 들고 있을 수 있다.
- **캐시 스탬피드**: 유통기한이 끝나는 순간 여러 요청이 한꺼번에 DB로 몰리는 현상이다. 인기 있는 데이터일수록 문제가 된다.
- **HTTP 캐시(`Cache-Control`, `ETag`)**: 브라우저에도 캐시가 있다. 서버까지 오지 않아도 되는 요청을 줄일 수 있다.

## 참고 자료

- [Spring - 캐시 애너테이션](https://docs.spring.io/spring-framework/reference/integration/cache/annotations.html)
- [Spring Boot - 캐싱](https://docs.spring.io/spring-boot/reference/io/caching.html)
- [Caffeine - 만료와 삭제](https://github.com/ben-manes/caffeine/wiki/Eviction)
