---
layout: post
title: "폴더를 만들었더니 주소가 생겼다 (Next.js)"
date: 2026-12-01 21:00:00 +0900
categories: [Frontend]
tags: [nextjs, app-router, routing, typescript]
mermaid: true
---

`about`이라는 폴더를 만들고 그 안에 `page.tsx`를 넣었다. 브라우저에 `/routing/about`을 치니 페이지가 나온다. 어디에 등록한 적도 없는데.

일주일 전 리액트에서는 [`<Route>`를 하나씩 적어서]({% post_url 2026-11-24-react-component %}) 주소와 화면을 이어 줬다. Next.js는 폴더가 곧 주소다. 서블릿 때는 주소마다 클래스를 만들었고, 스프링에서는 메서드에 주소를 적었고, 이제는 폴더만 만든다. 주소 하나 만드는 일이 점점 짧아진다.

## 폴더 이름에도 뜻이 있다

```mermaid
flowchart TD
    A["app/"] --> B["(01_routing)/ : 주소에 안 나옴"]
    A --> P["_components/ : 주소가 안 됨"]
    B --> C["routing/page.tsx : /routing"]
    C --> D["about/page.tsx : /routing/about"]
    C --> E["posts/page.tsx : /routing/posts"]
    E --> F["[id]/page.tsx : /routing/posts/1, 2, ..."]
    C --> G["search/page.tsx : /routing/search"]
```

정말 그런지 주소를 하나씩 쳐 봤다. `/_components`는 404, 없는 주소인 `/routing/abc`는 준비된 404 화면이 나온다. 리액트에서 없는 주소를 하얀 화면으로 만났던 걸 생각하면 친절하다.

글 목록인 `/routing/posts`도 잘 나왔다. 제목을 눌렀다. 404다. 다른 글도 404다. 전부 404다.

## 주석은 맞는데 코드가 틀렸다

`[id]` 폴더의 `page.tsx`다. 주소에 있는 번호를 꺼내서 글을 찾는다.

```tsx
type Props = {
    params : Promise< {id : string} >
}

export default async function PostDetailPage({params} : Props) {

    // 구조분해 할당으로 params 내부에 id 값을 변수이자 값으로 사용
    const id = await params;

    const post = getPost(Number(id));
    if(!post) notFound();
```

내가 적은 주석에는 "구조분해 할당으로"라고 되어 있다. 그런데 구조분해를 안 했다. 중괄호가 없다. 그래서 `id`에는 `'1'`이 아니라 `{ id: '1' }`이라는 객체가 통째로 들어 있다. 객체를 숫자로 바꾸면 `NaN`이고, `NaN`번 글은 없으니 언제나 404다.

```tsx
const {id} = await params;
```

중괄호 두 개를 넣으니 1번과 3번은 200, 없는 100번과 `abc`는 404가 나온다.

[전날]({% post_url 2026-11-30-typescript-basic %}) TypeScript가 `stytle`까지 잡아 주는 걸 봤으니 이건 왜 안 잡았는지 궁금했다. `Number()`는 뭐든 받는다. 객체를 넣어도 타입으로는 틀린 게 아니다. `getPost(id)`라고 바로 넘겼다면 숫자 자리에 객체가 왔다고 막아 줬을 것이다. 도구가 좋아져도 [25살에게 학생 할인을 해 주던]({% post_url 2026-09-29-java-condition-loop %}) 종류의 실수는 여전히 눌러 봐야 안다.

더 웃긴 건 같은 날 만든 검색 페이지다. 거기서는 `const {keyword = ''} = await searchParams;`라고 중괄호를 잘 썼다. 할 줄 아는데 한 군데만 빠뜨린 것이다. 그리고 404라는 숫자가 너무 그럴듯했다. "없는 글입니다"라는 화면을 내가 만들어 뒀으니, 고장이 아니라 정상 동작처럼 보인다.

## Next는 있고 next는 없다

검색은 입력한 글자가 주소에 붙는다. `/routing/search?keyword=Next`를 복사해서 보내면 받은 사람도 같은 결과를 본다. `Next`로 찾으니 1건이 나왔다. `next`로는 0건이다.

```tsx
const result = posts.filter(post =>
    post.title.toLowerCase().includes(keyword.trim().toLowerCase())
);
```

양쪽을 소문자로 바꾸고 공백도 지웠다. 이제 `next`로도 1건이 나온다.

탭 메뉴는 `TODO`로 비어 있어서 `Link` 네 개로 채웠다. 리액트에서 했던 것처럼 브라우저에 표시를 남기고 `<a>`와 비교해 봤다. `Link`는 표시가 남아 있고 탭도 그대로인데, `<a>`는 전체를 새로 받아서 표시가 사라진다. 이름만 `NavLink`에서 `Link`로 바뀌었지 하는 일은 같다.

## 마지막에 빌드를 돌렸더니

여기까지 확인하고 `next build`를 돌렸더니 실패했다. 이번에 만든 페이지가 아니라 수업용으로 들어 있던 다른 페이지다.

```tsx
const [users, setUsers] = useState([]);
```

빈 배열만 보고는 뭐가 들어올지 알 수 없으니, TypeScript가 "아무것도 못 넣는 배열"로 봤다. 거기에 회원을 넣으려니 `TS2345`다. `useState<User[]>([])`라고 적어 주니 통과했다. 개발 서버는 타입이 틀려도 페이지를 띄워 준다. 빌드를 안 해 봤으면 배포할 때 알았을 것이다.

빌드가 끝나면 페이지마다 표시가 붙는다. `about` 같은 페이지는 `○`로 미리 만들어 두고, `posts/[id]`와 `search`는 `ƒ`로 요청이 올 때마다 만든다. 번호와 검색어는 주소를 봐야 아니까 그렇다.

8월 28일에 `git status`도 안 보고 커밋하던 데서 시작해, 석 달 뒤에는 만들고 나면 주소를 하나씩 쳐 보고, 빈칸을 넣어 보고, 린트와 빌드까지 돌려 본다. 실수는 여전히 한다. 중괄호를 빼먹은 게 바로 이날이다. 대신 이제는 어디를 봐야 하는지 안다.

여기까지가 화면이다. 12월에는 [다시 서버로]({% post_url 2026-12-15-rest-api %}) 돌아간다.

## 더 학습하면 좋은 개념

- **서버 컴포넌트와 클라이언트 컴포넌트**: `page.tsx`는 기본으로 서버에서 실행된다. `useState`를 쓰려면 왜 `'use client'`가 필요한지 알 수 있다.
- **`generateStaticParams`**: `[id]` 페이지도 번호를 미리 알려 주면 빌드할 때 만들어 둘 수 있다.
- **`loading.tsx`와 `error.tsx`**: 기다리는 화면과 실패한 화면도 파일로 만든다. 포켓몬 도감에서 직접 만들던 것이다.

## 참고 자료

- [Next.js - 레이아웃과 페이지](https://nextjs.org/docs/app/getting-started/layouts-and-pages)
- [Next.js - 프로젝트 구조](https://nextjs.org/docs/app/getting-started/project-structure)
- [Next.js - 동적 라우트](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes)
- [Next.js - notFound](https://nextjs.org/docs/app/api-reference/functions/not-found)
- [Next.js - Link](https://nextjs.org/docs/app/api-reference/components/link)
- [Next.js - 서버 컴포넌트와 클라이언트 컴포넌트](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js - generateStaticParams](https://nextjs.org/docs/app/api-reference/functions/generate-static-params)
