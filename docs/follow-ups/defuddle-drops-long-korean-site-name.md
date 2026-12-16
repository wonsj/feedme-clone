# 7음절 이상 한글 사이트 이름이 변환 결과에서 저자 이름으로 바뀜

**Symptom**: 페이지의 `og:site_name`이 한글 7음절 이상(예: "하늘의 개발 노트")이면 변환 결과의 사이트 이름이 그 값 대신 저자 이름(예: "김하늘")이나 도메인으로 나옵니다. 결과 머리의 "사이트 이름 · 도메인" 자리에 사이트 이름이 아닌 값이 보입니다.

**Observed evidence**: 2026-12-16, `defuddle@0.19.13` + `linkedom@0.18.15`. `lib/convert/extract.test.ts`의 픽스처에 `<meta property="og:site_name" content="하늘의 개발 노트">`와 `<meta name="author" content="김하늘">`를 넣고 `extractContent`를 실행하자 `site`가 `"김하늘"`로 나왔습니다. 사이트 이름을 "하늘 노트"(4음절)로 줄이면 그대로 나옵니다.

**Suspected cause**: `node_modules/defuddle/dist/metadata.js`의 `getSiteName`이 `countWords(candidate) > 6`인 후보를 "사이트 이름이 아니라 페이지 제목"으로 보고 버립니다. `dist/utils.js`의 `countWords`는 한글 음절(U+AC00–U+D7AF)을 한 글자마다 한 단어로 세므로, 띄어쓰기와 상관없이 7음절부터 버려지고 `site`가 저자 이름 → 도메인 순으로 대체됩니다(확인된 코드 경로이며, 의도된 동작인지는 확인하지 않았습니다).

**What was tried**: 우회하지 않았습니다. 앱은 defuddle이 준 `site`를 그대로 보여 주고, 테스트 픽스처만 짧은 사이트 이름으로 바꿨습니다.

**Proposed next step**: defuddle 저장소에 CJK 사이트 이름이 길이 검사에서 잘린다는 이슈를 재현 HTML과 함께 올립니다. 앱에서 `og:site_name`을 직접 읽어 보정할지는 `docs/decisions/content-extraction.md`(defuddle만 쓰고 다른 추출기와 섞지 않음)에 걸리는지 사용자가 정해야 합니다.
