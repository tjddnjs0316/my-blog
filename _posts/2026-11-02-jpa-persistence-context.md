---
layout: post
title: "SQL을 안 썼는데 저장이 됐다 (JPA)"
date: 2026-11-02 21:00:00 +0900
categories: [Backend]
tags: [java, jpa, hibernate, persistence-context, orm]
mermaid: true
---

[JDBC]({% post_url 2026-10-15-jdbc-connection-resultset %})로 메뉴 하나를 꺼내려면 SQL을 쓰고, 실행하고, 열 이름을 하나하나 적어 가며 객체에 옮겨 담아야 했다. 그러다 판매 상태에 카테고리 번호를 넣기도 했다. JPA는 이렇게 끝난다.

```java
Menu foundMenu = manager.find(Menu.class, menuCode);
```

옮겨 담는 코드가 없으니 잘못 옮길 일도 없다. 너무 짧아서 뭘 숨기고 있는지 궁금했고, 다시 실행하면서 콘솔에 나오는 SQL을 같이 봤다.

## 두 번 꺼냈는데 하나

1번 메뉴를 두 번 조회했다. JDBC로 하면 `SELECT`가 2번 나가고 두 객체를 `==`로 비교하면 `false`다. JPA는 `SELECT`가 1번이고 `true`가 나온다. 한쪽의 이름을 바꾸면 다른 쪽도 바뀐다.

[`==`가 위치를 비교한다]({% post_url 2026-10-01-java-string-array-class %})는 걸 알고 보니 뜻이 분명하다. 같은 객체를 돌려준 것이다. JPA는 꺼낸 객체를 영속성 컨텍스트라는 곳에 보관해 뒀다가, 또 달라고 하면 DB에 안 가고 그걸 준다. 단, 같은 엔티티 매니저 안에서만 그렇다.

메뉴와 카테고리를 같이 볼 때도 JDBC로는 SQL을 두 번 실행해서 직접 이었다. JPA에서는 번호 대신 카테고리 객체를 필드로 둔다.

```java
@ManyToOne
@JoinColumn(name = "category_code")
private Category category;
```

2번 메뉴인 우럭스무디를 찾으니 `left join`이 들어간 SQL을 알아서 만들어 한 번에 가져왔다.

## 수정하는 메서드가 없다

`persist()`로 넣고, `find()`로 꺼내고, `remove()`로 지운다. 수정은 메서드가 없다. 그냥 값을 바꾸면 된다.

```java
Menu foundMenu = manager.find(Menu.class, menuCode);
transaction.begin();
foundMenu.setMenuName(menuName);
transaction.commit();
```

처음 꺼냈을 때의 모습을 기억해 뒀다가 커밋할 때 비교해서, 달라졌으면 `UPDATE`를 보낸다. 변경 감지라고 한다.

그럼 값을 바꾸기만 하면 무조건 저장될까? 메뉴 두 개의 가격을 똑같이 올리고 하나는 `detach()`로 관리 대상에서 빼 봤다. `UPDATE`는 한 번만 나갔다. JPA가 지켜보고 있는 객체만 저장된다.

```mermaid
stateDiagram-v2
    [*] --> 비영속: new
    [*] --> 영속: find
    비영속 --> 영속: persist
    영속 --> 준영속: detach, clear, close
    영속 --> 삭제: remove
```

빠진 객체를 `merge()`로 다시 넣으면 그 객체가 돌아오는 줄 알았는데 아니었다. 값만 관리되는 객체에 복사한다. 확인해 보니 넘긴 객체는 여전히 관리 밖이고, 돌려받은 객체만 안에 있었다. 이어서 고치려면 돌려받은 쪽을 써야 한다.

## 0번 메뉴는 없는데요

메뉴를 하나 등록했다.

```
등록 된 메뉴 : Menu(menuCode=0, menuName=테스트메뉴, menuPrice=1000, ...)
```

0번이라니 이상해서 DB를 열어 봤다. 0번은 없고 37번으로 들어가 있었다. 저장은 됐는데 자바와 DB가 서로 다른 번호를 말한다.

```java
@Id
@Column(name = "menu_code")
private int menuCode;
```

번호를 DB가 정한다는 표시가 없다. JPA는 `int`의 기본값인 0을 그대로 보냈고, MySQL은 자동 증가 열에 0이 오면 다음 번호를 붙인다. 저장은 MySQL이 눈치껏 해 줬지만 JPA는 그 사실을 전해 듣지 못했다. 한 줄이 필요했다.

```java
@Id
@GeneratedValue(strategy = GenerationType.IDENTITY)
@Column(name = "menu_code")
private int menuCode;
```

이제 등록하자마자 39번이라고 나오고 DB와 같다. 화면에 "등록 된 메뉴"가 나왔다고 넘어갔으면, 이 번호로 다음 작업을 할 때 0번을 찾다가 터졌을 것이다.

## 실패는 왜 조용할까?

없는 카테고리 99번으로 등록해 봤다. 프로그램은 아무 말 없이 다음으로 넘어갔다.

```java
} catch (Exception e) {
    transaction.rollback();
}
```

되돌리기는 했는데 실패했다고 말하지 않는다. 음수 체력을 [조용히 0으로 바꾸던 것]({% post_url 2026-10-07-java-encapsulation %})을 예외로 고쳐 놓고, 여기서는 나온 예외를 조용히 삼켰다. 다시 던지거나 최소한 메시지는 남겨야 한다.

SQL을 안 썼다고 했지만 사실 콘솔에는 SQL이 계속 나왔다. 내가 안 썼을 뿐 JPA가 쓰고 있다. 그래서 뭘 쓰는지 봐야 한다. 특히 다음 날에는 프로그램을 켜자마자 나오는 [첫 줄의 SQL]({% post_url 2026-11-03-jpa-entity-mapping %})을 봤어야 했다.

## 더 학습하면 좋은 개념

- **지연 로딩과 N+1 문제**: 연관된 객체를 언제 가져올지 정하는 방법이다. 목록을 조회할 때 SQL이 갑자기 늘어나는 원인이 된다.
- **JPQL**: 테이블이 아니라 엔티티를 대상으로 쓰는 질의문이다. `find()`로 어려운 검색에 쓴다.
- **Spring Data JPA**: 인터페이스만 만들면 기본적인 저장과 조회를 해 준다. 이날의 `EntityManager`를 감싼 도구다.

## 참고 자료

- [Jakarta Persistence 3.2 명세](https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2)
- [Spring - JPA](https://docs.spring.io/spring-framework/reference/data-access/orm/jpa.html)
- [Spring Boot - SQL 데이터베이스](https://docs.spring.io/spring-boot/reference/data/sql.html)
- [MySQL 8.0 - AUTO_INCREMENT 사용하기](https://dev.mysql.com/doc/refman/8.0/en/example-auto-increment.html)
