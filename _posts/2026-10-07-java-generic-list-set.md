---
layout: post
title: "가격순으로 정렬한다더니 홍길동전이 먼저 나왔다 (제네릭과 컬렉션)"
date: 2026-10-07 21:00:00 +0900
categories: [Java]
tags: [java, generic, collection, list, set]
mermaid: true
---

카레이싱의 요구사항 일곱 개는 [하나하나 눌러서 확인했다]({% post_url 2026-10-07-java-encapsulation %}). 같은 날 오후의 책 목록은 그러지 않았다. 파일 맨 위에 요구사항이 세 줄 적혀 있는데, 마지막 줄이 "가격 오름차순으로 정렬을 해본다"다. 그리고 출력은 이렇다.

```
1번째 책 : BookDTO{no=1, title='홍길동전', author='허균', price=50000}
2번째 책 : BookDTO{no=2, title='목민심서', author='정약용', price=45000}
...
```

제일 싼 책은 20000원짜리 마법천자문이다. 코드를 찾아보니 정렬하는 줄이 아예 없었다. 요구사항을 적어 두고 하나를 빼먹은 것이다.

## 책은 뭘 기준으로 줄을 세우지?

문자열 목록은 `Collections.sort(strings)` 한 줄로 정렬됐다. 책도 똑같이 해 보니 컴파일 에러가 났다.

```
error: no suitable method found for sort(List<BookDTO>)
```

글자는 가나다순이라는 기준이 있지만 책은 번호순인지 가격순인지 자바가 알 수 없다. 기준을 알려 주면 된다.

```java
bookList.sort(Comparator.comparingInt(BookDTO::getPrice));
```

"책에서 가격을 꺼내 그 숫자로 비교하라"는 뜻이다. 마법천자문 20000, 삼국지 30000, 목민심서 45000, 홍길동전 50000, 삼국유사 58000 순서로 나왔다.

고치고 나니 숨어 있던 문제가 하나 더 보였다. 출력문이 `book.getNo() + "번째 책"`이라서 맨 위에 "4번째 책"이 나온다. 순서가 아니라 책 번호를 찍고 있었는데, 정렬하기 전에는 둘이 같아서 몰랐다.

## 아무거나 담기는 상자의 문제

수업 순서로는 제네릭이 먼저였다. 타입을 정하지 않은 `List`에는 글자도 숫자도 다 들어간다.

```java
List list = new ArrayList();
list.add("apple");
list.add(1);
list.add(123.123);
list.add(true);
```

편해 보이는데 꺼낼 때 터진다. 전부 글자라고 생각하고 꺼내니 `apple` 다음에 멈췄다.

```
apple
ClassCastException: class java.lang.Integer cannot be cast to class java.lang.String
```

넣을 때는 아무 말이 없다가 실행하는 도중에 문제가 생긴다. `List<String>`처럼 담을 타입을 정하면 넣는 순간 컴파일러가 막아 준다. [컴파일러가 봐 주는 범위]({% post_url 2026-09-29-java-condition-loop %})를 내가 넓혀 주는 셈이다.

연습은 토끼 농장으로 했다.

```java
public class RabbitFarm<T extends Rabbit> {
    private T animal;
    public void setAnimal(T animal) { this.animal = animal; }
    public T getAnimal() { return animal; }
}
```

`T extends Rabbit`은 토끼이거나 토끼를 물려받은 것만 받는다는 뜻이다. `RabbitFarm<Bunny>`에 그냥 `Rabbit`을 넣으려 하면 막힌다. 버니는 토끼지만 모든 토끼가 버니는 아니니까. `RabbitFarm<Snake>`는 농장을 짓는 것부터 막힌다.

## 같은 책을 두 번 넣으면?

`Set`은 중복을 막아 준다. `"jpa"`를 두 번 넣어도 하나만 남는다. 순서는 넣은 것과 다르게 나왔다.

```
hset = [spring, java, servlet, jpa, db]
```

그럼 똑같은 책을 두 번 넣으면? 제목도 가격도 같은 책인데 2권이 됐다. `new`로 따로 만든 객체라서 자바는 다른 책으로 본다. [`"java"`와 `"java"`가 달랐던 일]({% post_url 2026-10-01-java-string-array-class %})이 여기서 다시 나왔다. 같은 책으로 보게 하려면 `BookDTO`에 `equals()`와 `hashCode()`를 만들어야 한다. 그날은 만들지 않았고, 이 숙제는 한 달 뒤 로그인 기능까지 따라간다.

## 보너스 번호가 어느 거지?

중복을 막으면서 정렬까지 해 주는 `TreeSet`으로 로또 추첨기를 만들었다.

```java
Set<Integer> lotto = new TreeSet<>();
while (lotto.size() < 7) {
    lotto.add((int) (Math.random() * 45) + 1);
}
```

```
lotto = [17, 23, 27, 31, 33, 34, 38]
```

7개가 예쁘게 나오는데, 로또는 6개와 마지막에 뽑은 보너스 1개다. 뽑자마자 정렬되니 어느 게 보너스인지 알 수가 없다 ㅋㅋ 넣은 순서를 기억하는 `LinkedHashSet`으로 뽑고 나중에 6개만 정렬하니 해결됐다. (예시 코드로 확인한 결과)

```
추첨 순서 [16, 29, 38, 34, 45, 5, 15]
당첨 번호 [5, 16, 29, 34, 38, 45] 보너스 15
```

```mermaid
flowchart TD
    A{중복을 막아야 하나?} -->|No| B[ArrayList]
    A -->|Yes| C{순서가 필요한가?}
    C -->|필요 없음| D[HashSet]
    C -->|넣은 순서| E[LinkedHashSet]
    C -->|정렬된 순서| F[TreeSet]
```

책 목록도 로또도 프로그램은 잘 돌아갔다. 하려던 일을 다 했는지는 요구사항을 한 줄씩 다시 읽어야 보인다. 다음 날 수업은 반대로, 잘 돌아가다가 [중간에 멈추는 프로그램]({% post_url 2026-10-08-java-exception-file %})이었다.

## 더 학습하면 좋은 개념

- **`Comparable`과 `Comparator`**: 클래스에 기본 정렬 기준을 넣을지, 그때그때 기준을 줄지의 차이다.
- **`ArrayList`와 `LinkedList`**: 같은 `List`라도 속이 다르다. 어떤 작업이 빠른지 알면 골라 쓸 수 있다.
- **Stream**: 목록을 거르고 정렬하고 바꾸는 과정을 이어서 쓴다. "3만 원 이하만 가격순으로"가 짧아진다.

## 참고 자료

- [Oracle Java Tutorials - 제네릭 타입 범위 제한](https://docs.oracle.com/javase/tutorial/java/generics/bounded.html)
- [Oracle Java Tutorials - 객체 정렬](https://docs.oracle.com/javase/tutorial/collections/interfaces/order.html)
- [Java 21 API - Comparator](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Comparator.html)
- [Java 21 API - HashSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/HashSet.html)
- [Java 21 API - LinkedHashSet](https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/LinkedHashSet.html)
