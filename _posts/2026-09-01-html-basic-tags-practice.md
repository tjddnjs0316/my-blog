---
layout: post
title: "HTML 태그로 자기소개서 만들어보기"
date: 2026-09-01 21:00:00 +0900
categories: [Frontend]
tags: [html, table, jekyll, github-pages]
mermaid: true
---

Git 다음은 HTML이었다. 글자, 목록, 표, 영역, 이미지, 미디어, 하이퍼링크, 폼까지 태그를 종류별로 배웠다. 강사님께서 이 중에서도 **하이퍼링크**와 **폼**이 정말 중요하다고 강조하셨다 ⭐⭐

배운 태그로 간단한 자기소개서를 만들어 봤다. 만드는 것보다 이 블로그에 올리는 게 더 어려웠다.

## 이력서처럼 만들고 싶었다

왼쪽에 증명사진, 오른쪽에 이름과 생년월일이 있는 그 이력서 표를 만들고 싶었다. 처음에는 표와 사진을 따로 만들고 `display: flex`로 나란히 놓았는데, 사진이 표 밖에 있으니 영 느낌이 안 났다. 사진이 표 안의 한 칸이어야 했다.

문제는 사진 한 칸이 이름, 생년월일, 좋아하는 것 세 줄에 걸쳐 있다는 점이다. 이럴 때 쓰는 게 `rowspan="3"`이다. 아래로 세 줄을 합쳐 준다. 좌우명은 내용이 길어서 `colspan="2"`로 옆 두 칸을 합쳤다.

한 가지 규칙만 지키면 된다. 합쳐진 만큼 다음 줄의 `td`를 빼야 한다. 사진 칸이 둘째 줄과 셋째 줄까지 내려와 있으니 그 줄에는 `td`를 2개만 쓴다. 3개를 쓰면 표가 옆으로 삐져나온다.

```html
<p style="text-align: center; font-weight: bold; font-size: 1.15em;">자기소개</p>

<table style="border-collapse: collapse; width: 100%; max-width: 640px; margin: 0 auto; border: 3px double #888;">
  <tr>
    <td rowspan="3" style="width: 150px; border: 1px solid #888; text-align: center; vertical-align: middle;">
      <img src="/assets/img/id-photo.jpg" alt="증명사진" style="width: 100%; height: 150px; object-fit: cover;">
    </td>
    <td style="border: 1px solid #888; padding: 8px 12px; width: 110px;"><strong>이름</strong></td>
    <td style="border: 1px solid #888; padding: 8px 12px;">조성원</td>
  </tr>
  <tr>
    <td style="border: 1px solid #888; padding: 8px 12px;"><strong>생년월일</strong></td>
    <td style="border: 1px solid #888; padding: 8px 12px;">2002년 3월 16일</td>
  </tr>
  <tr>
    <td style="border: 1px solid #888; padding: 8px 12px;"><strong>좋아하는 것</strong></td>
    <td style="border: 1px solid #888; padding: 8px 12px;">운동</td>
  </tr>
  <tr>
    <td style="border: 1px solid #888; padding: 8px 12px;"><strong>인생 좌우명</strong></td>
    <td colspan="2" style="border: 1px solid #888; padding: 8px 12px;">항상 웃으면서 긍정적으로 살자!</td>
  </tr>
</table>
```

실제로 렌더링하면 이렇게 나온다.

<p style="text-align: center; font-weight: bold; font-size: 1.15em;">자기소개</p>

<table style="border-collapse: collapse; width: 100%; max-width: 640px; margin: 0 auto; border: 3px double #888;">
<tr>
<td rowspan="3" style="width: 150px; border: 1px solid #888; text-align: center; vertical-align: middle;" markdown="1">

![증명사진](/assets/img/id-photo.jpg){: style="width: 100%; height: 150px; object-fit: cover;" }

</td>
<td style="border: 1px solid #888; padding: 8px 12px; width: 110px;"><strong>이름</strong></td>
<td style="border: 1px solid #888; padding: 8px 12px;">조성원</td>
</tr>
<tr>
<td style="border: 1px solid #888; padding: 8px 12px;"><strong>생년월일</strong></td>
<td style="border: 1px solid #888; padding: 8px 12px;">2002년 3월 16일</td>
</tr>
<tr>
<td style="border: 1px solid #888; padding: 8px 12px;"><strong>좋아하는 것</strong></td>
<td style="border: 1px solid #888; padding: 8px 12px;">운동</td>
</tr>
<tr>
<td style="border: 1px solid #888; padding: 8px 12px;"><strong>인생 좌우명</strong></td>
<td colspan="2" style="border: 1px solid #888; padding: 8px 12px;">항상 웃으면서 긍정적으로 살자!</td>
</tr>
</table>

처음에는 속성 이름과 태그 이름을 외우는 게 헷갈리고 어렵게 느껴졌다. 여는 태그, 속성, 닫는 태그라는 기본 틀을 이해하고 나니 훨씬 수월해졌다.

## 내 컴퓨터에서는 됐는데

여기까지는 좋았다. 이 표를 9월 3일에 블로그에 올렸더니 GitHub Actions 빌드가 실패했다. 고쳐서 다시 올려도 또 실패했다. 커밋 기록에 헤맨 과정이 그대로 남아 있다.

| 시각 | 내가 한 일 | 빌드 |
|---|---|---|
| 16:27 | 사진 경로에 `baseurl`을 붙여서 추가 | 실패 |
| 16:37 | 설명 문장만 수정 | 실패 |
| 16:45 | HTML 태그가 문제인 줄 알고 마크다운 문법으로 바꿈 | 또 실패 |
| 16:52 | 사진과 표를 통째로 지움 | 성공 |
| 16:58 | 사진을 다시 넣고 `baseurl`만 뺌 | 성공 |

16:45의 짐작은 틀렸다. `<img>` 태그를 마크다운으로 바꿔도 똑같이 실패했으니 문법 문제가 아니었다. 돌아보면 이 30분 중에 제일 잘한 건 16:52다. 의심 가는 걸 전부 지워서 되는 상태로 돌아간 다음 하나씩 다시 넣었다. 그러자 범인이 나왔다.

{% raw %}
```markdown
실패: ![증명사진]({{ site.baseurl }}/assets/img/id-photo.jpg)
성공: ![증명사진](/assets/img/id-photo.jpg)
```
{% endraw %}

내 블로그 주소는 `/my-blog`로 시작한다. 지금 쓰는 Chirpy 테마는 이미지 경로 앞에 이걸 자동으로 붙여 주는데, 내가 또 붙이니 두 번 겹친 것이다.

```mermaid
flowchart LR
    A["내가 쓴 경로<br/>/my-blog/assets/..."] --> B["테마가 /my-blog를 또 붙임"]
    B --> C["/my-blog/my-blog/assets/..."]
    C --> D["그런 파일 없음 → 검사 실패"]
```

여기서 부끄러운 기록을 하나 더 찾았다. 이틀 전인 9월 1일에도 소개 페이지에 사진을 넣다가 똑같은 이유로 실패하고 고쳤다. 그때는 되니까 그냥 넘어갔고, 그래서 이틀 만에 또 당했다. 고친 것과 왜 고쳐졌는지 아는 것은 다르다. 그래서 이번에는 이유까지 적어 둔다.

그래도 이 실패는 빨간 글씨로 알려 주기라도 했다. [다음 날의 HTML과 CSS]({% post_url 2026-09-02-html-form-css-selector %})는 틀려도 아무 말이 없었다.

## 더 학습하면 좋은 개념

- **시맨틱 태그(Semantic HTML)**: `<header>`, `<nav>`, `<section>`처럼 의미를 가진 태그다. 영역 태그의 다음 단계이고, 접근성과 검색에 유리하다.
- **표 접근성(`<th scope="">`, `<caption>`)**: 화면을 읽어 주는 프로그램이 표를 이해하도록 돕는다. 이번 표는 전부 `td`로 만들어서 고칠 부분이 있다.
- **상대 경로와 절대 경로**: 이번 빌드 실패의 핵심이다. 경로가 어디를 기준으로 계산되는지 알면 이미지가 깨질 일이 줄어든다.

## 참고 자료

- [MDN - td 요소 (colspan, rowspan)](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/td)
- [MDN - img 요소](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/img)
- [MDN - 시맨틱(Semantics)](https://developer.mozilla.org/en-US/docs/Glossary/Semantics)
- [Chirpy 테마 저장소](https://github.com/cotes2020/jekyll-theme-chirpy)
