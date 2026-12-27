---
layout: post
title: "자바 클래스가 테이블이 되기까지 (엔티티 매핑)"
date: 2026-11-03 21:00:00 +0900
categories: [Backend]
tags: [java, jpa, entity, transactional, hibernate]
mermaid: true
---

회원을 한 명 등록했다. 프로그램을 껐다가 켰다. 회원이 없다.

껐다 켜도 남아 있으라고 [데이터베이스를 배운 건데]({% post_url 2026-10-12-sql-select-where %}) 자바 배열에 담던 시절로 돌아간 것 같았다. 답은 콘솔 첫 줄에 있었다.

```
drop table if exists tbl_member
```

켜자마자 테이블을 지우고 있었다.

## 테이블을 JPA가 만든다

[전날]({% post_url 2026-11-02-jpa-persistence-context %})은 있는 테이블에 클래스를 맞췄고, 이날은 반대로 클래스를 먼저 만들었다.

```java
@Column(name = "member_id", nullable = false, unique = true, columnDefinition = "varchar(10)")
private String memberId;

@Column(name = "phone", unique = true)
private String phone;
```

실행하면 JPA가 이걸 읽고 테이블을 만든다. (일부만 옮겼다)

```sql
create table tbl_member (
    member_no integer not null auto_increment,
    member_id varchar(10) not null,
    phone varchar(255),
    member_role enum ('ROLE_ADMIN','ROLE_MEMBER'),
    ...
    primary key (member_no)
)
```

편한데, 설정이 `ddl-auto: create`면 켤 때마다 지우고 다시 만든다. 그래서 회원이 사라졌다. `update`로 바꾸고 두 번 켜 보니 그대로 남아 있었다. `update`는 없는 것만 더해 주고, `validate`는 맞는지 검사만 한다. 연습할 때는 `create`도 괜찮지만 진짜 서비스 DB에 이대로 연결했다고 생각하면 아찔하다.

## 순서로 저장하면 관리자가 강등된다

권한은 정해진 값만 쓰도록 `enum`으로 만들었다.

```java
public enum MemberRole {
    ROLE_MEMBER, ROLE_ADMIN;
}
```

저장하는 방법이 두 가지라 둘 다 해 봤다. `EnumType.STRING`은 `ROLE_ADMIN`, `EnumType.ORDINAL`은 `1`이 들어갔다. 숫자는 적은 순서다. 나중에 누가 맨 앞에 `ROLE_GUEST`를 끼워 넣으면 1번은 `ROLE_MEMBER`가 되고, 관리자들은 하루아침에 일반 회원이 된다. 데이터는 하나도 안 바뀌었는데 말이다. 이름으로 저장하는 쪽이 맞다.

## 주석에 남아 있던 숙제

수업 코드에는 블로그에 정리할 주제가 주석으로 적혀 있었다. "Checked 예외와 Unchecked 예외의 `@Transactional` 동작 방식", 그리고 "`@Transactional`의 전파". 미뤄 둔 숙제를 이제야 한다.

`@Transactional`은 메서드가 잘 끝나면 커밋하고 예외가 나면 롤백한다. 그렇게 알고 있었으니 회원을 저장한 직후 예외를 던지면 당연히 없어질 줄 알았다. (예시 코드)

| 던진 예외 | 저장한 회원 |
|---|---|
| `IllegalStateException` (언체크) | 되돌려짐 |
| `Exception` (체크) | **남아 있음** |
| `Exception` + `rollbackFor = Exception.class` | 되돌려짐 |

체크 예외는 안 되돌린다. 실패했다고 예외까지 났는데 회원은 저장돼 있다. 스프링이 기본으로 `RuntimeException`과 `Error`만 롤백하기 때문이다. [10월에 체크 예외와 언체크 예외를 나눌 때]({% post_url 2026-10-08-java-exception-file %})는 처리를 강제하느냐 정도의 차이로 알았는데, 데이터가 남느냐 마느냐가 여기에 걸려 있었다.

두 번째 숙제는 트랜잭션 안에서 다른 트랜잭션을 부르는 경우다. 바깥에서 회원을 저장하고, 안쪽에서 예외를 던지고, 바깥에서 그 예외를 잡았다. 잡았으니 회원은 남아야 할 것 같다. (예시 코드)

```mermaid
flowchart TD
    A[바깥 트랜잭션 시작] --> B{안쪽 전파 설정}
    B -->|REQUIRED| C[같은 트랜잭션에 참여]
    C --> D[안쪽 실패 → 전체 롤백]
    B -->|REQUIRES_NEW| E[새 트랜잭션 시작]
    E --> F[안쪽만 롤백, 바깥은 커밋]
```

기본값인 `REQUIRED`에서는 `UnexpectedRollbackException`이 나고 회원도 없어졌다. 둘이 트랜잭션 하나를 같이 쓰는데, 안쪽이 실패하면서 "이건 롤백할 것"이라고 표시해 버린다. 바깥에서 예외를 잡아도 그 표시는 안 지워진다. `REQUIRES_NEW`로 하면 따로 노니까 바깥은 저장된다. 실패해도 본래 일에 영향이 없어야 하는 로그 저장 같은 곳에 어울린다.

`UnexpectedRollbackException`이라는 이름이 딱 내 심정이었다. 정말 예상 못 했다.

## 필요한 것만 내보내기

`Service`는 엔티티를 DTO로 바꿔서 돌려준다. 그런데 조회 결과에 `memberPwd=pass01`이 또 있다. 필요한 값만 내보내려고 DTO로 바꾸는 건데 비밀번호까지 챙겨 담았다. 조회용 DTO는 따로 만들어야겠다.

없는 번호로 조회하면 `NullPointerException`으로 끝난다. `find()`는 못 찾으면 `null`을 주니 바꾸기 전에 확인해야 한다. 열 글자가 넘는 아이디도 자바에서는 통과하고 DB까지 가서야 `Data too long`으로 막혔다.

이제 재료는 다 모였다. 다음 날부터는 이걸 다 합쳐서 [메뉴판 하나를 제대로 만들었다]({% post_url 2026-11-04-jpa-menu-project %}).

## 더 학습하면 좋은 개념

- **DB 마이그레이션 도구(Flyway, Liquibase)**: 테이블 변경을 파일로 남기고 순서대로 적용한다. `ddl-auto` 대신 운영에서 쓴다.
- **커넥션 풀**: `REQUIRES_NEW`는 연결을 하나 더 쓴다. 많이 쓰면 왜 연결이 모자라는지 이해하는 데 필요하다.
- **읽기 전용 트랜잭션**: `readOnly = true`를 붙이면 변경 감지에 드는 일을 줄일 수 있다.

## 참고 자료

- [Jakarta Persistence 3.2 명세](https://jakarta.ee/specifications/persistence/3.2/jakarta-persistence-spec-3.2)
- [Spring Boot - 데이터베이스 초기화](https://docs.spring.io/spring-boot/how-to/data-initialization.html)
- [Spring - 선언적 트랜잭션 롤백](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)
- [Spring - 트랜잭션 전파](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/tx-propagation.html)
