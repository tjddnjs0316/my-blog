---
layout: post
title: "배운 걸 다 모아 메뉴판 만들기 (JPA 미니 프로젝트)"
date: 2026-11-04 21:00:00 +0900
categories: [스프링, 데이터베이스]
tags: [java, spring, jpa, validation, project]
mermaid: true
---

열무김치라떼와 붕어빵초밥을 파는 그 식당이 드디어 웹 서비스가 됐다. 11월 4일부터 이틀 동안 스프링 MVC와 JPA로 메뉴 관리 프로젝트를 했다. [10월 12일]({% post_url 2026-10-12-sql-select-where %})에는 쿼리로 꺼내 보던 메뉴를 이제 화면에서 등록하고, 고치고, 지운다.

이번에는 코드보다 문서가 먼저 있었다. 화면, 주소, 에러까지 적혀 있고 규칙에는 `POL-01`부터 `POL-11`까지 번호가 붙어 있다. 입력값만 보면 아는 규칙은 DTO, 저장된 상태를 봐야 아는 규칙은 Entity, 다른 데이터까지 찾아봐야 하는 규칙은 Policy가 맡는다.

```mermaid
flowchart LR
    B[브라우저] --> C[Controller]
    C -->|입력 규칙| S[Service]
    S --> P[Policy]
    S --> E[Entity]
    S --> R[Repository]
    R --> D[(MySQL)]
```

번호가 붙어 있으니 시험하기도 좋다. 다시 띄워서 1번부터 하나씩 어겨 봤다.

## POL-07. 판매중인 메뉴는 삭제할 수 없다

판매중인 12번 '날치알스크류바'에 삭제를 눌렀다. 삭제됐다.

```java
private static final String ON_SALE = "Y";

public void validateDeletable() {
    if (this.orderableStatus == ON_SALE) {
        throw new BusinessException(ErrorCode.ON_SALE_MENU_CANNOT_DELETE);
    }
}
```

검사는 있다. 그런데 `==`다.

[10월 1일]({% post_url 2026-10-01-java-string-array-class %})에 `"java"`와 `new String("java")`를 비교하며 `false`가 나오는 걸 봤다. 문자열은 `equals()`로 비교한다고 분명히 정리했다. 한 달 뒤에 내용이 같은 `"Y"` 두 개를 `==`로 비교하고 있다. DB에서 꺼낸 `"Y"`와 코드에 적은 `"Y"`는 다른 객체라 언제나 `false`고, 예외는 한 번도 난 적이 없다.

아는 것과 쓰는 것 사이가 이렇게 멀다. 예제에서는 `false`라고 화면에 찍히니까 바로 알았는데, 프로젝트에서는 그냥 메뉴가 하나 조용히 사라진다.

```java
if (ON_SALE.equals(this.orderableStatus)) {
```

이제 "판매중인 메뉴는 삭제할 수 없습니다. 먼저 판매중지해주세요."가 409와 함께 나온다. 상수를 앞에 두면 상태가 `null`이어도 안 터진다.

## POL-08. 메뉴 이름은 중복될 수 없다

`새메뉴`를 두 번 등록하니 두 번째는 막혔다. 좋다. 그럼 13번 메뉴의 이름을 `새메뉴`로 고치면? 통과했다. 같은 이름이 두 개가 됐다.

수정용 검사 메서드 `validateRename()`은 만들어져 있었다. 안은 비어 있고, 부르는 곳도 없었다. [만들고 안 부르는 것]({% post_url 2026-09-30-java-method-call %})까지 오랜만에 다시 만났다.

등록 때 쓴 `existsByMenuName()`을 그대로 쓰면 이름을 안 바꾸고 저장할 때 자기 자신과 중복이라고 나온다. 자기 번호는 빼야 한다.

```java
boolean existsByMenuNameAndMenuCodeNot(String menuName, int menuCode);
```

이름만 이렇게 지으면 Spring Data JPA가 읽고 SQL을 만들어 준다. 처음 보면 장난 같은데 정말 된다. 수정할 때는 빈 이름도 통과했는데, `@NotBlank`가 등록용 DTO에만 붙어 있어서였다. "등록, 수정"이라고 적힌 규칙은 두 군데를 다 눌러 봐야 한다.

## 비어 있는 것들

없는 주소를 여니 하얀 화면이 나왔다. 상태는 200이다.

```java
@ExceptionHandler(NoResourceFoundException.class)
public ModelAndView handleNoResource(NoResourceFoundException e) {
    // TODO 6
    return null;
}
```

채우려고 남겨 둔 자리다. 핸들러가 있으니 스프링은 처리됐다고 믿고 빈 화면을 보낸다. 차라리 핸들러가 없었으면 404라도 나왔을 텐데. 알 수 없는 에러를 받는 핸들러도 `return null`이라, 서버에 문제가 생겨도 하얀 화면에 200이 된다. [에러 화면이 200으로 나가던 것]({% post_url 2026-10-29-spring-exception-interceptor %})보다 한 단계 더 나쁘다. 상태 코드와 문구를 채워 넣었다.

```java
return errorPage(HttpStatus.NOT_FOUND, "요청하신 페이지를 찾을 수 없습니다.");
```

가격 검색에 `-1`을 넣었을 때는 준비한 문구 "가격은 0원 이상 입력!" 대신 `400 BAD_REQUEST "Validation failure"`가 나왔다. 핸들러가 `e.getMessage()`를 쓰고 있어서였다. 내가 적은 문구는 그 안의 개별 에러에 들어 있어서 `e.getAllErrors().get(0).getDefaultMessage()`로 꺼내야 했다.

전체 목록에는 `// TODO 2 숙제!`, 판매중지에는 `// TODO 8`이 남아 있었다. 판매중지가 없으면 POL-07을 고친 순간 판매중인 메뉴를 지울 방법이 아예 없어진다. 그래서 이번에 둘 다 채우고 12번 메뉴로 처음부터 끝까지 눌러 봤다.

1. 삭제하면 409, 먼저 판매중지하라고 한다.
2. 판매중지는 성공한다.
3. 한 번 더 판매중지하면 409, 이미 판매중지된 메뉴라고 한다.
4. 이제 삭제가 된다.

판매재개는 `Menu`의 규칙까지만 만들고 화면에는 아직 연결하지 못했다.

## 잘 이어진 것도 있다

이름을 수정하는 코드에는 `save()`가 없다.

```java
@Transactional
public void modifyMenuName(int menuCode, String menuName) {
    Menu foundMenu = menuRepository.findById(menuCode)
            .orElseThrow(() -> new BusinessException(ErrorCode.MENU_NOT_FOUND));
    menuNamePolicy.validateRename(menuCode, menuName);
    foundMenu.changeMenuName(menuName);
}
```

꺼내서 바꾸면 저장된다는 [변경 감지]({% post_url 2026-11-02-jpa-persistence-context %}) 덕분이다. `setMenuName()` 대신 `changeMenuName()`인 것은 피카츄 때 배운 대로 문을 하나만 열어 두려는 것이다. `BusinessException`은 `RuntimeException`이라 예외가 나면 알아서 롤백된다. 바로 전날 표로 만들었던 그 내용이다.

주문된 적 있는 메뉴는 못 지운다는 규칙도 있는데, 주문은 다른 팀이 만든다고 가정했다. 그래서 인터페이스만 정해 두고 1, 2, 3번 메뉴는 주문됐다고 답하는 가짜를 끼웠다.

```java
public interface MenuOrderHistoryChecker {
    boolean hasOrdered(int menuCode);
}
```

나중에 진짜가 생기면 바꿔 끼우면 된다. 카카오페이와 네이버페이를 [갈아 끼우던 예제]({% post_url 2026-10-26-spring-ioc-di %})가 이런 데에 쓰는 것이었다.

이틀짜리 메뉴판에 두 달 동안 배운 게 거의 다 들어 있다. 하던 실수도 같이 들어 있고. 다만 이 식당은 아직 아무나 들어와서 메뉴를 지울 수 있다. [로그인]({% post_url 2026-11-06-spring-security-session %})이 필요하다.

## 더 학습하면 좋은 개념

- **테스트 코드(JUnit, MockMvc)**: 이번에 손으로 보낸 요청을 자동으로 반복할 수 있다. `==` 같은 실수를 바로 잡아 준다.
- **유니크 제약조건**: 두 사람이 동시에 같은 이름을 등록하면 둘 다 검사를 통과할 수 있다. 마지막에는 DB가 막아야 한다.
- **`enum`으로 상태 나타내기**: `"Y"`, `"N"` 대신 `enum`을 쓰면 `==`로 비교해도 안전하다.

## 참고 자료

- [Spring Data JPA - 쿼리 메서드](https://docs.spring.io/spring-data/jpa/reference/jpa/query-methods.html)
- [Spring - 컨트롤러 입력값 검증](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)
- [Spring - @ExceptionHandler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)
- [Java 언어 명세 - 동등 연산자](https://docs.oracle.com/javase/specs/jls/se21/html/jls-15.html)
