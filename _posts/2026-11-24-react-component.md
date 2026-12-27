---
layout: post
title: "화면을 레고처럼 조립하기 (컴포넌트)"
date: 2026-11-24 21:00:00 +0900
categories: [Frontend]
tags: [react, component, vite, react-router, css-modules]
mermaid: true
---

이름 카드, 나이 카드, 이메일 카드를 따로 만들고 `UserInfo`가 셋을 묶는다. 묶었으니 검은 테두리로 둘러 줬다. 그런데 화면에 테두리가 없다.

```jsx
function UserInfo() {
    return(
        <div stytle={ {width : 300 , border : '1px solid black'} }>
            <NameCard/>
            <AgeCard/>
            <EmailCard/>
        </div>
    );
}
```

정답을 알고 보면 바로 보이는데 모르고 보면 정말 안 보인다. `style`이 아니라 `stytle`이다.

## 아무도 말해 주지 않았다

에러도 없고 경고도 없고, 프로젝트에 있는 린트를 돌려도 조용했다. 리액트는 모르는 속성이 오면 직접 만든 속성인가 보다 하고 HTML에 그대로 넘긴다. 개발자 도구에서 실제 HTML을 보니 이렇게 되어 있었다.

```html
<div stytle="[object Object]">
```

고치니 테두리가 생겼고 너비도 475px에서 302px로 줄었다. 300에 테두리 두 줄이다.

`gender1`, [`menuDTO`]({% post_url 2026-10-28-spring-mvc-request-mapping %}), 그리고 `stytle`. 이름 하나 틀려서 조용히 안 되는 일이 HTML, 스프링, 리액트에서 한 번씩 나왔다. 그래도 찾는 방법은 나아졌다. 9월에 [F12를 여는 습관]({% post_url 2026-09-02-html-form-css-selector %})을 들여 둔 덕분에, 코드를 노려보는 대신 요소 탭을 열면 `[object Object]`가 바로 눈에 띈다.

이 오타를 실행하기 전에 잡아 주는 도구가 있는지는 다음 주에 알게 된다.

## 조각의 자리

```mermaid
flowchart TD
    A[App] --> B[Layout]
    B --> C[Navbar]
    B --> D["Outlet (주소에 따라 바뀌는 자리)"]
    D --> E[Main]
    D --> F[Hello]
    D --> G[UserInfo]
    G --> H[NameCard]
    G --> I[AgeCard]
    G --> J[EmailCard]
```

[전날]({% post_url 2026-11-23-react-jsx %})은 파일 하나에 다 적었는데 이번에는 조각마다 파일을 나눴다. 이름이 이상하면 `NameCard`만 보면 된다. 세 카드가 같은 회원 정보를 쓰니 정보는 `user.js`에 따로 뒀다.

```jsx
// NameCard.jsx
import {user} from "./user";

export default function NameCard() {
    return <h1 style={ {color : 'red'} }>{user.name}</h1>
}
```

`{user}`에는 중괄호가 있고 `import NameCard`에는 없어서 헷갈렸다. `export default`로 내보낸 것은 파일에 하나뿐이라 중괄호 없이 가져오고, 이름도 마음대로 붙일 수 있다. 마음대로 붙이면 나중에 못 찾을 테니 파일 이름과 맞췄다.

## 주소마다 갈아 끼우기

만든 컴포넌트를 `App`에 다 넣으면 한 화면에 전부 나온다. 주소마다 다른 조각을 보여주려고 react-router-dom을 썼다.

```jsx
<BrowserRouter>
  <Routes>
    <Route path="/" element={<Layout/>}>
      <Route index element = {<Main/>}/>
      <Route path="vite/intro" element = {<Hello/>}/>
      <Route path="vite/module" element = {<UserInfo/>}/>
    </Route>
  </Routes>
</BrowserRouter>
```

`@GetMapping`으로 [주소와 메서드를 이어 주던 것]({% post_url 2026-10-28-spring-mvc-request-mapping %})과 비슷한데, 이번에는 서버가 아니라 브라우저 안에서 한다. `Layout`의 `<Outlet/>` 자리에 주소에 맞는 조각이 들어가고 메뉴바는 그대로 있다.

메뉴에는 `<a>` 대신 `NavLink`를 쓴다. 뭐가 다른지 보려고 브라우저에 표시를 하나 남겨 두고 이동해 봤다. `NavLink`를 누르면 표시가 남아 있고, 주소를 직접 쳐서 이동하면 사라진다. 페이지를 새로 받아 오느냐, 조각만 바꾸느냐의 차이다.

없는 주소 `/vite/none`으로 가면 메뉴바까지 사라진 하얀 화면이 나온다. 콘솔에만 `No routes matched location "/vite/none"`이라고 적혀 있다. 스프링에서 [빈 화면에 200을 주던 핸들러]({% post_url 2026-11-04-jpa-menu-project %})와 똑같은 하얀 화면이다. 다음 날 받은 프로젝트에는 이걸 받아 주는 줄이 들어 있었다.

```jsx
<Route path="*" element={<Error404/>}/>
```

## 이름이 안 겹치는 CSS

메뉴바의 스타일은 CSS Module로 썼다.

```jsx
import styles from './Navbar.module.css';

<nav className={styles.nav}>
```

실제 화면의 클래스 이름은 `_nav_masue_1`이다. 파일마다 다른 글자를 붙여 주니 다른 사람이 `.nav`를 또 만들어도 안 겹친다. [클래스 이름을 하나하나 짓던 때]({% post_url 2026-09-03-css-flex-grid-tailwind %})에는 다른 파일에 같은 이름이 있는지 내가 기억해야 했다.

레고라고 했지만 아직은 조각이 하나씩만 있다. `NameCard`는 언제나 조성원만 보여준다. [같은 조각으로 다른 사람도 보여주려면]({% post_url 2026-11-25-react-props-state %}) 값을 밖에서 넣어 줘야 한다.

## 더 학습하면 좋은 개념

- **코드 스플리팅**: 주소마다 필요한 코드만 나눠서 받는다. 화면이 많아졌을 때 첫 로딩을 줄인다.
- **디자인 시스템**: 버튼, 카드 같은 조각의 모양과 규칙을 정해 두고 함께 쓴다.
- **에러 바운더리**: 조각 하나에서 에러가 나도 화면 전체가 사라지지 않게 막아 준다.

## 참고 자료

- [React - 첫 번째 컴포넌트](https://ko.react.dev/learn/your-first-component)
- [React - 컴포넌트 import 및 export 하기](https://ko.react.dev/learn/importing-and-exporting-components)
- [React - 공통 컴포넌트와 속성](https://ko.react.dev/reference/react-dom/components/common)
- [React Router - 라우팅](https://reactrouter.com/start/declarative/routing)
- [React Router - NavLink](https://reactrouter.com/api/components/NavLink)
- [Vite - 기능 (CSS Modules)](https://vite.dev/guide/features)
