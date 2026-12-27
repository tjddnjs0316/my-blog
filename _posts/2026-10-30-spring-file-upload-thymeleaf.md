---
layout: post
title: "내가 올린 파일은 어디로 갔을까? (파일 업로드, 타임리프)"
date: 2026-10-30 21:00:00 +0900
categories: [Backend]
tags: [java, spring, file-upload, thymeleaf, xss]
---

프로젝트의 `uploads` 폴더를 열어 보니 이미지가 5개 있었다. 이름은 전부 외계어다. 열어 보니 낯익은 그림들인데 뭔가 겹치는 것 같아서, 파일 내용으로 해시값을 구해 봤다. 다섯 개 중에 서로 다른 그림은 두 개뿐이었다. 하나를 세 번, 하나를 두 번 올렸다. 그날 업로드가 되는지 보려고 몇 번이나 눌렀는지가 폴더에 그대로 남아 있다.

## 이름을 새로 짓는 이유

```java
String savedName = UUID.randomUUID().toString() + ext;
```

원래 이름으로 저장하면 두 사람이 `사진.png`를 올렸을 때 나중 것이 앞의 것을 덮어쓴다. 그래서 겹치지 않는 이름을 새로 지어 준다. 대신 같은 그림을 또 올려도 알아채지 못하고 쌓인다.

폴더가 여기 있는 것도 우연에 가깝다. 설정에는 `./uploads`라고 적혀 있는데, 점은 "프로그램을 실행한 곳"이라는 뜻이다. 다른 폴더에서 실행해 보니 거기에 `uploads`가 새로 생겼고, 전에 올린 이미지는 404가 됐다. 사라진 게 아니라 다른 폴더를 보고 있는 것이다. 배포할 때는 절대 경로를 넣어야 한다.

저장했다고 바로 볼 수 있는 것도 아니어서 주소와 폴더를 이어 줘야 한다.

```java
registry.addResourceHandler("/uploads/**")
        .addResourceLocations("file:" + uploadDir + "/");
```

[이 블로그에 사진 하나 올리려고]({% post_url 2026-09-01-html-basic-tags-practice %}) 경로와 씨름했던 게 생각난다. 파일이 있는 것과 주소로 열리는 것은 그때도 지금도 별개다.

## 파일을 안 고르고 눌러 봤다

이제 빈칸으로 제출해 보는 건 습관이 됐다. 역시 500이다.

```java
String ext = originName.substring(originName.lastIndexOf(".")).toLowerCase();
```

이름에 점이 없으면 `lastIndexOf()`가 `-1`을 주고, `substring(-1)`은 예외다. 확장자 없는 파일도 똑같이 터진다.

```
java.lang.StringIndexOutOfBoundsException: Range [-1, 5) out of bounds for length 5
```

그런데 파일을 여러 개 올리는 화면에서는 500 대신 "멀티 파일 업로드 실패!"라고 얌전하게 나왔다. 한쪽은 `IOException`만, 다른 쪽은 `Exception`을 잡고 있었다. [예외를 배울 때]({% post_url 2026-10-08-java-exception-file %}) 나눴던 종류가 여기서 갈렸다. 문자열을 잘못 자른 건 파일 입출력 예외가 아니니까 그냥 빠져나간 것이다.

## 하나라도 실패하면 전부 없던 일로

여러 개를 올리다가 세 번째에서 실패하면 앞의 두 개는 남는다. 수업 코드는 이때 이미 저장한 파일을 지운다.

```java
for (FileDTO file : files) {
    new File(new File(uploadDir).getAbsoluteFile(), file.getSavedName()).delete();
}
```

정상 파일 뒤에 확장자 없는 파일을 붙여 올려 봤다. 올리기 전에 5개, 실패한 뒤에도 5개였다. [이체의 롤백]({% post_url 2026-10-13-sql-join-transaction %})을 파일로 한 셈인데, 데이터베이스는 `rollback` 한마디면 되지만 파일은 하나하나 직접 치워야 한다.

## 이미지 대신 HTML을 올렸더니

`<script>`가 들어 있는 HTML 파일을 올려 봤다. "성공"이 나왔고, 주소로 열리기까지 한다. 다른 사람이 그 주소를 누르면 내가 쓴 스크립트가 그 사람 브라우저에서 돈다. 허용할 확장자를 정해 두면서 점이 없는 문제도 같이 고쳤다. (예시 코드)

```java
int dot = originName.lastIndexOf(".");
String ext = dot == -1 ? "" : originName.substring(dot).toLowerCase();

if (!Set.of(".png", ".jpg", ".jpeg", ".gif").contains(ext)) {
    throw new IOException("이미지 파일만 올릴 수 있습니다.");
}
```

이제 빈 파일도, 확장자 없는 파일도, `x.html`도 "이미지 파일만 올릴 수 있습니다."로 돌아간다. `a.PNG`는 통과한다. 물론 이름만 `.png`로 바꾸면 속일 수 있어서 이건 첫 번째 문턱 정도다. OWASP는 내용과 크기도 확인하라고 한다.

## 타임리프에는 u 하나 차이

같은 날 배운 타임리프는 HTML의 빈칸을 자바 값으로 채운다. `th:if`로 보일지 말지 정하고, `th:each`로 목록만큼 반복하고, `@{...}`로 주소를 만든다. 서블릿에서 문자열로 이어 붙이던 일이 이렇게 됐다.

태그가 섞인 글자를 두 가지 방법으로 출력하고 결과를 비교했다.

```html
<!-- th:text -->
<li>hello!&lt;h3&gt;Thymeleaf&lt;/h3&gt;</li>

<!-- th:utext -->
<li>hello!<h3>Thymeleaf</h3></li>
```

[아이디에 `<b>`를 넣어서]({% post_url 2026-10-22-servlet-forward-redirect %}) 굵은 글씨를 만들었던 구멍을 `th:text`는 기본으로 막아 준다. `u` 하나를 더 붙이면 그 구멍이 다시 열린다. 사용자가 쓴 글에는 `th:text`를 쓴다.

웹에서 들어온 것을 의심하는 일은 이제 좀 익숙해졌다. SQL, 아이디, 쿠키, 파일까지 다 한 번씩 이상한 걸 넣어 봤으니까. 다음 주에는 다시 데이터베이스로 간다. 이번에는 [SQL을 안 쓰고]({% post_url 2026-11-02-jpa-persistence-context %}) 저장한다고 한다.

## 더 학습하면 좋은 개념

- **오브젝트 스토리지(S3)**: 파일을 서버 밖에 두는 방법이다. 서버가 여러 대여도 같은 파일을 볼 수 있다. 수업 화면에도 이날의 방식은 나중에 권장하지 않는다고 적혀 있다.
- **MIME 타입 검사**: 이름이 아니라 파일 내용으로 종류를 확인한다. 확장자 검사의 빈틈을 채운다.
- **타임리프 레이아웃**: 머리말과 꼬리말을 조각으로 나눠 모든 페이지에서 함께 쓴다.

## 참고 자료

- [Spring - 멀티파트 폼](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/multipart-forms.html)
- [Spring - 정적 리소스](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-config/static-resources.html)
- [Thymeleaf 3.1 튜토리얼](https://www.thymeleaf.org/doc/tutorials/3.1/usingthymeleaf.html)
- [OWASP - 파일 업로드](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
