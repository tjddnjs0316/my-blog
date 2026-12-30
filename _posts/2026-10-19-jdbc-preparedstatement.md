---
layout: post
title: "작은따옴표 몇 개로 메뉴 36개가 다 나왔다 (PreparedStatement)"
date: 2026-10-19 21:00:00 +0900
categories: [데이터베이스, 보안]
tags: [java, jdbc, preparedstatement, sql-injection]
mermaid: true
---

[지난번]({% post_url 2026-10-15-jdbc-connection-resultset %})에 만든 프로그램은 메뉴 이름을 입력하면 정보를 보여준다. SQL은 입력한 글자를 사이에 끼워서 만든다.

```java
rset = stmt.executeQuery(
    "SELECT * FROM TBL_MENU WHERE MENU_NAME = '" + menuName + "'");
```

10월 19일에 이 방식 대신 `PreparedStatement`를 쓰라고 배웠다. 왜 바꿔야 하는지 눈으로 보고 싶어서, 연습용 데이터베이스를 따로 만들고 이상한 이름을 넣어 봤다.

`생마늘샐러드`는 잘 나온다. `엄마's 김밥`은 SQL 문법 에러로 프로그램이 죽었다. 그리고 `' OR '1'='1`을 넣으니 **메뉴 36개가 전부** 나왔다.

## 데이터베이스는 뭐라고 들었을까?

MySQL에 남은 기록을 찾아보니 이런 문장을 받았다.

```sql
SELECT * FROM TBL_MENU WHERE MENU_NAME = '' OR '1'='1'
```

내가 입력한 첫 번째 작은따옴표가 이름을 닫아 버렸다. 그 뒤는 이름이 아니라 조건이 됐고, `'1'='1'`은 언제나 참이니 모든 행이 걸린다. 이게 로그인 쿼리였으면 비밀번호를 몰라도 들어갈 수 있다. SQL 인젝션이라는 공격이다.

그동안의 따옴표 실수는 코드여야 할 것이 글자가 되는 쪽이었다. 이번에는 반대로 글자여야 할 것이 코드가 됐다. 내가 틀린 것도 아니고 입력하는 사람이 마음대로 바꿀 수 있으니 훨씬 무섭다. 나쁜 마음이 없는 `엄마's 김밥` 손님도 프로그램을 멈추게 한다.

## 자리만 비워 두기

```java
PreparedStatement pstmt = con.prepareStatement(
        "SELECT MENU_CODE, MENU_PRICE, ORDERABLE_STATUS FROM TBL_MENU WHERE MENU_NAME = ?");
pstmt.setString(1, menuName);
ResultSet rset = pstmt.executeQuery();
```

값이 들어갈 자리에 `?`를 두고 `setString()`으로 채운다. 배열도 `limit`도 0부터라고 겨우 익혔는데 여기는 1부터다 ㅋㅋ

같은 입력을 다시 넣으니 `엄마's 김밥`은 에러 없이 0개, `' OR '1'='1`도 0개가 나왔다. 데이터베이스가 받은 문장은 이렇게 달라졌다.

```sql
... WHERE MENU_NAME = ''' OR ''1''=''1'
```

드라이버가 작은따옴표를 두 번씩 써서 글자로 바꿔 줬다. 입력 전체가 "그런 이름의 메뉴"를 찾는 값이 된 것이다. 그런 메뉴는 없으니 0개가 맞다.

```mermaid
flowchart LR
    I["입력: ' OR '1'='1"] --> A[Statement]
    I --> B[PreparedStatement]
    A --> C[SQL의 일부가 됨] --> D[36개 조회]
    B --> E[값으로만 취급] --> F[0개]
```

## 주석에 적은 "빠르다"는 정말일까?

실습 파일에는 "최초에 컴파일해 둔 SQL을 재사용해서 빠르다"고 적혀 있다. [싱글톤 때]({% post_url 2026-10-06-java-singleton-inheritance %}) 외운 문장이 반만 맞았던 적이 있어서 이것도 확인해 봤다. 같은 쿼리를 3번 실행하고 MySQL 기록을 봤더니, 기본 설정에서는 그냥 완성된 문장이 `Query`로 3번 들어왔다. 미리 준비하는 과정이 없다.

`useServerPrepStmts=true`를 켜야 `Prepare`와 `Execute`가 따로 기록된다. 켜더라도 `prepareStatement()`를 매번 새로 부르면 `Prepare`도 3번이다. 적어도 내 코드에서는 빨라질 이유가 없었다. 쓰는 이유는 속도보다 안전이라고 고쳐 적었다.

그 안전도 값 자리에서만 통한다. 정렬할 열 이름을 `ORDER BY ? DESC`로 받아 봤더니 열이 아니라 `'MENU_PRICE'`라는 글자로 정렬해서 순서가 엉망이었다. [백틱 대신 작은따옴표를 쓴 것]({% post_url 2026-10-12-sql-select-where %})과 같은 결과다. 열 이름은 자바에서 허용할 목록을 정해 두고 그중에서 고르게 해야 한다.

## 이번에는 숫자를 확인했다

넣고 고치고 지울 때는 `executeUpdate()`를 쓴다. 바뀐 행의 수를 돌려준다. [3000원이 사라진 이체]({% post_url 2026-10-13-sql-join-transaction %})에서 봤어야 했던 바로 그 숫자다.

```java
int result = pstmt.executeUpdate();
if (result > 0) {
    System.out.println("메뉴 가격 수정 성공!!");
} else {
    System.out.println("메뉴 가격 변경 실패!! 메뉴 이름을 다시 확인해주세요");
}
```

없는 메뉴를 고치면 에러는 없지만 0이 나오고, 이번에는 코드가 실패라고 말해 준다.

## 한 파일에 다 넣지 않기

마지막에는 식당 프로그램을 만들면서 코드를 네 층으로 나눴다. 화면은 `View`, 연결해 주는 것은 `Controller`, 규칙은 `Service`, SQL은 `DAO`가 맡는다.

```mermaid
sequenceDiagram
    participant V as View
    participant C as Controller
    participant S as Service
    participant D as DAO
    participant DB as MySQL
    V->>C: 메뉴 전체 조회
    C->>S: findAllMenus()
    S->>D: 연결을 만들어 전달
    D->>DB: SELECT
    DB-->>D: ResultSet
    D-->>S: MenuDTO 목록
    S-->>C: 목록
    C-->>V: 목록 출력
```

처음 보면 메뉴 하나 보자고 왜 네 군데를 거치나 싶다. 특히 연결을 SQL 쓰는 `DAO`가 아니라 `Service`가 만드는 게 이상했는데, 이체를 떠올리니 이해가 됐다. 빼기와 더하기가 같은 연결을 써야 한 트랜잭션으로 묶인다. 두 `DAO` 메서드가 각자 연결을 만들면 묶을 수가 없다.

나눠 놓으니 빠진 것도 보였다. 가격 수정 기능이 `DAO`와 `Service`까지만 있고 `Controller`와 `View`에는 없다. 만들어 놓고 부르지 않은 메서드가 또 하나 있었던 셈이다.

이 `View`는 아직 까만 콘솔 창이다. 다음은 드디어 [브라우저에서 들어오는 요청]({% post_url 2026-10-21-servlet-lifecycle-request %})을 자바가 받는다.

## 더 학습하면 좋은 개념

- **배치 처리(`addBatch`)**: 같은 SQL을 값만 바꿔 여러 번 실행할 때 모아서 보낸다. `PreparedStatement`를 재사용하는 좋은 예다.
- **최소 권한 원칙**: 프로그램이 쓰는 계정에 필요한 권한만 주는 것이다. 인젝션이 일어나도 피해를 줄일 수 있다.
- **MyBatis**: SQL을 자바 코드 밖으로 빼서 관리하는 도구다. 이날 `menu-query.xml`로 직접 해 본 것을 제대로 만든 형태다.

## 참고 자료

- [Oracle Java Tutorials - PreparedStatement 사용하기](https://docs.oracle.com/javase/tutorial/jdbc/basics/prepared.html)
- [Java 21 API - PreparedStatement](https://docs.oracle.com/en/java/javase/21/docs/api/java.sql/java/sql/PreparedStatement.html)
- [MySQL Connector/J - PreparedStatement 설정](https://dev.mysql.com/doc/connector-j/en/connector-j-connp-props-prepared-statements.html)
- [OWASP - SQL 인젝션 방어](https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html)
- [Oracle Java Tutorials - 트랜잭션](https://docs.oracle.com/javase/tutorial/jdbc/basics/transactions.html)
