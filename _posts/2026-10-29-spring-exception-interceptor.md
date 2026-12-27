---
layout: post
title: "에러 페이지도 내 손으로 (예외 처리, 인터셉터)"
date: 2026-10-29 21:00:00 +0900
categories: [Backend]
tags: [java, spring, exception-handler, interceptor, redirect]
mermaid: true
---

"많이 놀라셨죠? 죄송합니다."

이제 에러가 나면 이런 화면이 나온다. 기본 에러 페이지에 비하면 훨씬 사람 같다. 예외마다 보여줄 화면을 정하면 된다.

```java
@ExceptionHandler(NullPointerException.class)
public String nullHandler(Model model, NullPointerException e) {
    model.addAttribute("key", e.getMessage());
    return "error/nullPointer";
}
```

이 메서드는 자기 컨트롤러에서 난 에러만 처리한다. 전체에 적용하려면 `@ControllerAdvice`를 붙인 클래스로 뺀다. 둘 다 있으면 어디가 먼저인지 궁금해서 양쪽에서 에러를 내 봤는데, 자기 컨트롤러에 있는 쪽이 먼저였고 없을 때만 전역으로 갔다.

화면은 만족스러웠다. 그런데 [전날 상태 코드를 하나씩 보던 버릇]({% post_url 2026-10-28-spring-mvc-request-mapping %})대로 숫자를 확인하니 전부 200이었다.

## 죄송하다면서 성공이라니

```
/global-nullpointer   많이 놀라셨죠?          200
/global-default       Default 예외 페이지!     200
/nothing-here         Default 예외 페이지!     200
```

핸들러가 화면 이름을 돌려주면 스프링은 잘 처리됐다고 보고 200을 보낸다. 사람은 화면을 보고 에러인 줄 알지만 검색 로봇이나 자바스크립트는 숫자만 본다. 심지어 없는 주소까지 200이다. `Exception.class`가 뭐든 다 받다 보니, 원래 404가 될 예외까지 데려왔다.

메인 화면의 "전역 - 사용자 정의의 예외" 버튼도 그래서 멀쩡해 보였다. 누르면 예외 페이지가 나오니까 잘 되는 줄 알았는데, 실은 연결된 메서드가 없는 버튼이었다. 예외 페이지를 보려고 누른 버튼에서 진짜 에러가 난 것이라 티가 안 났다 ㅋㅋ

숫자를 직접 정하고, 없는 주소는 따로 받았다. (예시 코드)

```java
@ResponseStatus(HttpStatus.NOT_FOUND)
@ExceptionHandler(NoResourceFoundException.class)
public String notFound(Model model) {
    model.addAttribute("message", "요청하신 페이지를 찾을 수 없습니다.");
    return "error/default";
}

@ResponseStatus(HttpStatus.INTERNAL_SERVER_ERROR)
@ExceptionHandler(Exception.class)
public String defaultException(Model model, Exception e) { ... }
```

화면에 `e.getMessage()`가 그대로 나오는 것도 배울 때만 좋다. 변수 이름이나 내부 경로가 보일 수 있으니 진짜 서비스라면 콘솔에만 남겨야 한다.

## 필터 다음에 인터셉터

컨트롤러 앞뒤에 끼어드는 인터셉터로는 걸린 시간을 쟀다. 2초를 멈추는 메서드라 2017ms가 나왔다.

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant I as TimerInterceptor
    participant C as 컨트롤러
    B->>I: /stopwatch
    I->>I: preHandle (시작 시간 저장)
    I->>C: 핸들러 메서드 (2초 정지)
    C-->>I: 화면 이름
    I->>I: postHandle (걸린 시간 계산)
    I-->>B: 2017
```

시간 재는 코드만 세 번째다. [필터]({% post_url 2026-10-23-servlet-cookie-session-filter %})는 톰캣이 관리하고 서블릿 앞에 서 있다. [AOP]({% post_url 2026-10-27-spring-aop %})는 메서드 하나하나를 감싼다. 인터셉터는 스프링 안에서 컨트롤러 바로 앞뒤에 있고, 화면에 값을 더해 줄 수 있다. 같은 일을 세 군데에서 해 보니 위치 차이가 외워졌다.

## 화면은 멀쩡한데 콘솔이 빨갛다

메인 화면을 열 때마다 콘솔에 이게 찍혔다.

```
java.lang.NullPointerException: Cannot invoke "ModelAndView.addObject(String, Object)"
because "modelAndView" is null
```

인터셉터가 `/*`에 걸려 있어서 `index.html` 같은 파일 요청에도 동작한다. 파일은 컨트롤러가 화면을 고르지 않으니 `modelAndView`가 없다. 파일은 이미 브라우저로 간 뒤라 화면에는 티가 안 난다.

`/css/**`와 `/js/**`는 이미 빼 놨는데 `index.html`이 빠져 있었다. 제외할 목록을 계속 늘리느니 확인하는 줄을 넣었다.

```java
if (modelAndView != null) {
    modelAndView.addObject("interval", endTime - startTime);
}
```

그리고 `postHandle()`은 컨트롤러에서 예외가 나면 실행되지 않는다. 필터에서 `finally`가 필요했던 것과 같은 이유로, 실패한 요청까지 재려면 `afterCompletion()`을 써야 한다.

## 첫 번째만 404

redirect하면 담아 둔 값이 사라진다. 다음 요청까지만 값을 들고 가 주는 게 플래시 속성이다.

```java
rttr.addFlashAttribute("flashMessage", "리다이랙트 된 페이지에서도 유지되는 값!");
return "redirect:/";
```

잘 되는데, 쿠키를 지운 상태에서 처음 누를 때만 404가 났다. 두 번째부터는 된다. 이동한 주소를 자세히 보니 꼬리가 붙어 있었다.

```
/;jsessionid=8CCEEBD1F4411F69694CCDE4A040AC76
```

플래시 속성은 세션에 저장된다. 서버는 이 브라우저가 쿠키를 받아 주는지 아직 모르니까 번호표를 주소에도 붙여 보낸 것이다. 그 주소와 맞는 메서드가 없어서 404다. 번호는 쿠키로만 주고받도록 하니 처음부터 200이 나왔다.

```yaml
server:
  servlet:
    session:
      tracking-modes: cookie
```

"처음 한 번만 안 된다"는 말을 들으면 이제 쿠키부터 의심할 것 같다.

다음은 화면을 채우는 타임리프와 [파일 업로드]({% post_url 2026-10-30-spring-file-upload-thymeleaf %})다. 글자만 받던 폼이 파일까지 받는다.

## 더 학습하면 좋은 개념

- **`ProblemDetail`**: 에러 내용을 정해진 JSON 모양으로 돌려주는 방법이다. 화면이 아니라 API를 만들 때 쓴다.
- **비동기 요청과 인터셉터**: 응답이 나중에 완성되는 요청에서는 부르는 순서가 달라진다. 시간을 잴 때 함께 알아야 한다.
- **HTTP 상태 코드**: 4xx는 요청이, 5xx는 서버가 잘못됐다는 약속이다. 에러 처리를 나누는 기준이 된다.

## 참고 자료

- [Spring - @ExceptionHandler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)
- [Spring - @ControllerAdvice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)
- [Spring - 인터셉터](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/handlermapping-interceptor.html)
- [Spring - 플래시 속성](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/flash-attributes.html)
- [Spring Boot - 서블릿 웹 애플리케이션](https://docs.spring.io/spring-boot/reference/web/servlet.html)
