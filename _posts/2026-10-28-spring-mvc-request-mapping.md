---
layout: post
title: "주소를 치면 어떤 메서드가 실행될까? (Spring MVC)"
date: 2026-10-28 21:00:00 +0900
categories: [Backend]
tags: [java, spring, mvc, controller, request-mapping]
mermaid: true
---

[서블릿]({% post_url 2026-10-21-servlet-lifecycle-request %})은 주소 하나에 클래스 하나였다. 스프링 MVC는 `DispatcherServlet`이 요청을 전부 받아서 맞는 메서드에 나눠 준다. 덕분에 메뉴에 관한 주소를 클래스 하나에 모을 수 있다.

```mermaid
flowchart LR
    B[브라우저] --> D[DispatcherServlet]
    D -->|주소와 방식 확인| H[핸들러 메서드]
    H -->|뷰 이름| V[ViewResolver]
    V --> T[templates 폴더의 HTML]
    T --> B
```

내가 직접 나눠 주지 않으니, 정말 생각한 메서드로 가는지는 눌러 봐야 안다. 수업 프로젝트를 띄워 놓고 버튼과 주소를 하나씩 다 확인했다.

## 삭제를 보냈는데 등록 화면

```java
@RequestMapping("/menu/regist")
public String registMenu(Model model) { ... }

@RequestMapping(value = "/menu/regist", method = RequestMethod.POST)
public String postRegistMenu(Model model) { ... }
```

`DELETE`로 요청했더니 "GET 방식의 메뉴 등록" 화면이 나왔다. `PUT`도 마찬가지다. 방식을 안 적은 `@RequestMapping`은 아무 방식이나 다 받는다. `POST`만 더 자세히 적힌 쪽으로 갔다.

`@GetMapping`과 `@PostMapping`으로 만든 `/menu/modify`에 `DELETE`를 보내면 `405`가 나온다. 이쪽이 맞다. 안 되는 건 안 된다고 해 줘야 한다.

## 버튼 여섯 개, 메서드 두 개

주문 화면에는 버튼이 여섯 개 있는데 되는 건 두 개다. 나머지는 세 개가 `404`, 하나가 `405`였다. 서블릿에서 정리해 둔 게 그대로 통했다. `404`를 낸 수정과 삭제는 주소가 아예 없고, `405`를 낸 `POST /order/regist`는 주소는 있는데 `POST`를 받는 메서드가 없다.

상세 버튼에는 "3번 주문"이라고 적혀 있는데 누르면 2번이 열린다 ㅋㅋ 글자와 주소를 따로 적으니 이런 일이 생긴다. `/order/detail/abc`처럼 숫자 자리에 글자를 넣으면 `400`이다. 서블릿에서는 500을 400으로 바꾸려고 `if`를 넣었는데, 스프링은 타입만 적어 두면 알아서 해 준다.

물론 스프링이라고 다 해 주는 건 아니다. 값을 직접 꺼내는 `WebRequest`로 받는 등록 화면에서 가격을 비우니 예전과 똑같은 에러가 나왔다.

```
java.lang.NumberFormatException: For input string: ""
```

`@RequestParam int price`로 받으면 스프링이 바꿔 주고, 안 되면 `400`을 돌려준다. 값이 여러 개면 `@ModelAttribute`로 DTO에 한 번에 담는다.

## 이름 때문에 500

메뉴 검색은 값을 제대로 넣어도 500이 났다.

```java
@PostMapping("search")
public String searchMenu(@ModelAttribute("menu") MenuDTO menu) {
    return "request/searchResult";
}
```

```html
<h3 th:text="${menuDTO.getName()}"></h3>
```

```
Method call: Attempted to call method getName() on null context object
```

컨트롤러는 `menu`라는 이름으로 담았는데 화면은 `menuDTO`를 찾는다. 이름을 안 적으면 클래스 이름을 따라 `menuDTO`가 되니, 처음에는 맞았다가 나중에 이름을 붙이면서 어긋난 것 같다. 화면을 `${menu.name}`으로 고치니 결과가 나왔다.

수정 화면의 두 번째 폼도 이름 문제였다. 입력칸이 `modifyName2`인데 메서드는 `modifyName`을 기다린다.

```
Required request parameter 'modifyName' for method parameter type String is not present
```

9월에 [라디오 버튼의 `name`]({% post_url 2026-09-02-html-form-css-selector %})이 하나는 `gender`, 하나는 `gender1`이라 둘 다 선택되던 일이 자꾸 생각난다. HTML과 자바가 이름으로 약속하는 자리는 컴파일러가 봐 주지 않는다. 이 뒤로 화면에서 값이 안 넘어오면 양쪽 이름부터 복사해서 맞춰 본다.

## 화면 이름은 어디서 붙을까?

메서드가 `"mappingResult"`라는 글자를 돌려주면 `templates/mappingResult.html`이 열린다. 앞뒤를 스프링이 붙여 준다. 반환 타입이 `void`면 요청 주소가 그대로 파일 경로가 된다. `out.print("<h1>...")`를 이어 붙이던 게 일주일 전이다.

이번에 돌아다니면서 `404`, `405`, `400`, `500`을 골고루 만났는데 화면은 다 못생긴 기본 에러 페이지였다. 다음 날은 [이 화면을 직접 만들었다]({% post_url 2026-10-29-spring-exception-interceptor %}).

## 더 학습하면 좋은 개념

- **`@RequestBody`**: 폼이 아니라 JSON으로 온 값을 받는다. 수업 화면에 버튼만 있고 아직 메서드가 없던 기능이다.
- **REST 주소 설계**: `/menu/regist` 대신 `POST /menus`처럼 방식으로 동작을 나타내는 방법이다.
- **Bean Validation**: 값이 비었는지, 범위를 벗어났는지 DTO에 적어 두고 검사한다.

## 참고 자료

- [Spring - DispatcherServlet](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet.html)
- [Spring - 요청 매핑](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)
- [Spring - @RequestParam](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestparam.html)
- [Spring - @ModelAttribute](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/modelattrib-method-args.html)
