---
layout: post
title: "이체는 성공했는데 3000원이 사라졌다 (JOIN과 트랜잭션)"
date: 2026-10-13 21:00:00 +0900
categories: [Database]
tags: [mysql, sql, join, transaction, index]
mermaid: true
---

홍길동 10000원, 김짱구 5000원. 홍길동이 3000원을 보냈고, 에러는 하나도 없었고, 두 사람의 돈을 합치니 12000원이 됐다. 3000원은 어디로 갔을까?

10월 13일 실습 파일에 있는 "비정상 이체"를 끝까지 실행해 본 결과다. 원래 데이터가 없어서 같은 구조의 작은 예시 테이블을 만들어 돌려 봤다.

## 99번 계좌로 보낸 돈

이체는 한 번의 일 같지만 데이터베이스에게는 빼기 한 번, 더하기 한 번이다. 파일에서는 돈을 없는 99번 계좌로 보낸다.

```sql
start transaction;
update accouts set balance = balance - 3000 where id = 1;   -- 1 row affected
update accouts set balance = balance + 3000 where id = 99;  -- 0 rows affected
```

없는 계좌니까 두 번째 줄에서 에러가 날 줄 알았는데 그냥 지나간다. 조건에 맞는 행이 없으니 0개를 고쳤고, 0개를 고치는 데 성공한 것이다. 여기서 어떻게 끝내느냐에 돈이 달려 있다.

| 마무리 | 홍길동 | 김짱구 | 합계 |
|---|---|---|---|
| `rollback` | 10000 | 5000 | 15000 |
| `commit` | 7000 | 5000 | **12000** |

`start transaction`으로 묶으면 안전할 줄 알았는데, 트랜잭션은 묶어 주기만 한다. 묶은 일이 맞게 됐는지는 `0 rows affected`를 보고 내가 판단해야 한다.

```mermaid
flowchart TD
    A[START TRANSACTION] --> B[보내는 계좌에서 빼기]
    B --> C{바뀐 행이 1개인가?}
    C -->|No| R[ROLLBACK]
    C -->|Yes| D[받는 계좌에 더하기]
    D --> E{바뀐 행이 1개인가?}
    E -->|No| R
    E -->|Yes| F[COMMIT]
```

커밋하기 전에 상태를 확인하라는 이야기를 [8월에 Git에서]({% post_url 2026-08-28-sourcetree-vs-git-commands %}) 먼저 만났는데, 여기 `commit`은 틀리면 돈이 없어진다.

## 피카츄가 여기도 있었다

잔액보다 많은 30000원을 빼 봤다. 잔액이 -23000원이 됐다. 체력이 -200이던 [피카츄]({% post_url 2026-10-07-java-encapsulation %})와 똑같다. 자바에서는 `private`와 `setHp()`로 막았고, 데이터베이스에서는 테이블에 `check (balance >= 0)`을 적어 두면 막아 준다.

이런 규칙을 제약 조건이라고 한다. 뭘 막아 주는지 하나씩 어겨 봤다. 있는 이메일로 가입하면 `Duplicate entry`, 이름 없이 가입하면 `Field 'name' doesn't have a default value`가 나온다. 없는 회원 번호로 강의를 등록하거나 강의가 있는 회원을 지우려 하면 외래 키가 막는다. 테이블을 지우는 것도 참조하는 쪽부터 지워야 한다.

안 막아 주는 것도 있다. `WHERE` 없이 `UPDATE`를 실행하니 회원 네 명의 이름이 전부 바뀌었다. 역시 에러는 없다. 고치기 전에 같은 `WHERE`로 `SELECT`부터 해 보면 몇 명이 바뀔지 미리 보인다.

## 나눠 둔 테이블 합치기

돈 이야기가 급해서 순서가 바뀌었는데, 이날의 첫 주제는 `JOIN`이었다. 강의 사이트 데이터베이스인데 강의 테이블에는 만든 사람의 이름 대신 번호만 있다.

```mermaid
erDiagram
    users ||--o{ courses : "만든다"
    users ||--o{ enrollments : "수강한다"
    courses ||--o{ enrollments : "등록된다"
    users ||--o{ user_auth_providers : "소셜 로그인"
```

이름까지 같이 보려면 번호가 같은 행끼리 붙인다.

```sql
select c.title as '과정 제목', u.name as '교육자 이름'
from courses as c
join users as u on c.author_id = u.user_id;
```

짝이 없는 사람은 어떻게 될까? 회원 네 명 중 홍길동과 이훈이만 소셜 로그인을 쓰는 데이터로 비교했다. `LEFT JOIN`은 왼쪽인 회원을 전부 보여주고 김짱구와 박철수 자리는 `NULL`로 채운다. `RIGHT JOIN`은 두 사람을 아예 빼 버린다. 이름 그대로 어느 쪽을 기준으로 할지의 차이다.

`NULL`로 채워진 행은 셀 때 말썽이 된다. 수강생이 없는 HTML 기초 강의를 `count(*)`로 세면 1명이 나온다. 빈 행도 한 줄이니까. `count(e.enrollment_id)`로 세야 0명이다. 다행히 실습 코드는 뒤쪽으로 되어 있었다.

두 결과를 위아래로 붙이는 `UNION`에서는 이런 에러가 났다.

```
ERROR 1222 (21000): The used SELECT statements have a different number of columns
```

위쪽 쿼리는 2개, 아래쪽은 3개를 뽑고 있었다. 바로 옆 주석에 "컬럼 갯수가 동일해야 한다"고 적어 놓고 `name`을 빠뜨렸다. 요구사항에 정렬을 적어 놓고 정렬을 안 한 [책 목록]({% post_url 2026-10-07-java-generic-list-set %})이 생각났다. 적는 것과 하는 것은 정말 다르다 ㅋㅋ

## 120명 중에 한 명 찾기

마지막은 인덱스다. 이름으로 회원을 찾을 때 인덱스가 없으면 처음부터 끝까지 읽는다. 그날 주석에 "120행에서 1행으로 줄었다"고 적혀 있어서 똑같이 120명을 넣고 `explain`으로 확인했다. 정말 읽을 것으로 예상한 행이 120개에서 1개로 줄었다.

그런데 `name like '%7'`처럼 앞이 정해지지 않은 검색은 인덱스가 있어도 120개를 다 본다. 전날의 `'%마늘%'`이 바로 이런 검색이다. 책 뒤의 찾아보기에서 "마지막 글자가 7인 단어"를 찾으려면 결국 다 넘겨 봐야 하는 것과 같다.

SQL은 지금까지 MySQL Workbench에 직접 쳐 넣었다. 회원이 가입할 때마다 내가 옆에서 `INSERT`를 쳐 줄 수는 없으니, 이제 [자바가 대신 실행하게]({% post_url 2026-10-15-jdbc-connection-resultset %}) 해야 한다.

## 더 학습하면 좋은 개념

- **격리 수준**: 두 사람이 동시에 이체하면 서로의 중간 상태가 보일 수 있는지를 정한다. 오늘은 혼자 실행해서 볼 수 없었던 문제다.
- **정규화**: 테이블을 왜 나누는지에 대한 기준이다. JOIN이 필요한 이유를 알 수 있다.
- **복합 인덱스**: 여러 열을 묶은 인덱스다. 열의 순서에 따라 쓸 수 있는 검색이 달라진다.

## 참고 자료

- [MySQL 공식 문서 - JOIN](https://dev.mysql.com/doc/refman/8.0/en/join.html)
- [MySQL 공식 문서 - 외래 키 제약 조건](https://dev.mysql.com/doc/refman/8.0/en/create-table-foreign-keys.html)
- [MySQL 공식 문서 - START TRANSACTION, COMMIT, ROLLBACK](https://dev.mysql.com/doc/refman/8.0/en/commit.html)
- [MySQL 공식 문서 - 인덱스 사용](https://dev.mysql.com/doc/refman/8.0/en/mysql-indexes.html)
- [MySQL 공식 문서 - EXPLAIN 결과 읽기](https://dev.mysql.com/doc/refman/8.0/en/explain-output.html)
