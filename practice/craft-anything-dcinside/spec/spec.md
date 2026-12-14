# 디시인사이드 인터넷-사이트 갤러리 목록 페이지 클론 스펙

> Craft Anything 워크플로 1단계(원본 심층 분석) 산출물.
> 대상: `https://gall.dcinside.com/board/lists/?id=internet_site` (PC 버전)
> 캡처: 2026-12-09, `original/snapshot.html` (4,137줄, 245,422 bytes)
> 스타일시트: `original/css/{reset,common,minor,contents}.css` (다운로드 성공 4/4)
> 디자인 토큰: `spec/design-tokens.json`

---

## 1. 개요

- `<title>`: **인터넷-사이트 갤러리 - 커뮤니티 포털 디시인사이드** (snapshot.html:94)
- `<html lang="ko" class="darkmode">` (snapshot.html:2)
- 메타 설명: "디지털/IT 카테고리로 분류된 인터넷-사이트 갤러리입니다. …" (snapshot.html:102)
- 레이아웃 루트: `<div id="top" class="dcwrap width1160 list_wrap">` (snapshot.html:819)
- 캡처 당시 페이지 상태: 1페이지, 총 127페이지, 페이지당 50개(`#list_num value="50"`, `total_page=127`), 일반 글 48행 + 설문/AD/공지 행.
- 클론 목표: **PC 고정 레이아웃(1160px)** 의 룩앤필과 배치를 정적으로 재현. 동작(검색, 페이징, 로그인, 레이어 팝업)은 범위 밖.

### 캡처 자산 요약
| 자산 | 상태 |
|---|---|
| `snapshot.html` | 있음 (인라인 `<style>` 블록 2개 포함) |
| reset.css / common.css / minor.css / contents.css | 다운로드 성공 |
| popup.css / research.css / og.css | 페이지가 링크하지만 이번 범위에서 제외(팝업·연구·OG 전용) |
| 다크 테마 CSS | **캡처되지 않음** (런타임 주입). §9 참고 |
| 이미지/아이콘 스프라이트 | 외부(nstatic.dcinside.com). 클론에서는 텍스트/로컬 대체 |

---

## 2. 섹션 인벤토리 (위 → 아래)

| # | 섹션 | 주요 선택자 | 판정 | 비고 |
|---|---|---|---|---|
| 1 | 스킵 내비게이션 | `.skip` | CLONE | 포커스 시에만 보이는 a11y 링크. 유지 권장 |
| 2 | 헤더: 로고 | `header.dcheader.typea .dclogo` | CLONE | 워드마크(외부 SVG) + "갤러리" 텍스트 |
| 3 | 헤더: 통합검색 | `#search_wrap.wrap_search` | CLONE | 입력+버튼만. 자동완성 레이어는 EXCLUDE |
| 4 | 헤더: 상단 링크/로그인/야간모드 | `.area_links`, `.darkmodebox` | CLONE | 링크 텍스트만, 로그인 이동 없음 |
| 5 | 헤더: 헤드라인 광고 | `#hdline_ban` | EXCLUDE | 광고 슬롯 |
| 6 | GNB + 어제 등록 카운터 | `.gnb_bar > nav.gnb` | CLONE | 갤러리/마이너갤/미니갤/인물갤/갤로그/이벤트/디시콘/광고문의 + 3개 카운터 |
| 7 | 최근 방문 갤러리 바 | `.visit_bookmark > .newvisit_history` | CLONE | 캡처 시 목록은 JS 로딩 전 빈 상태(`ul` display:none). 빈 바로 재현 |
| 8 | 갤러리 타이틀 영역 | `.page_head` | CLONE | "인터넷-사이트 갤러리" + 갤러리 정보·설정·갤주소 복사·이용안내 버튼 |
| 9 | 상단 이슈 박스(개념글) | `.issue_wrap > .issuebox.gallery_box > #gall_top_recom.concept_wrap` | CLONE | 텍스트 리스트 좌, 이미지+설명 우, 1/3 페이징 |
| 10 | 리스트 상단 광고 | `.banner_box` (`pc_list_top`) | EXCLUDE | 광고 |
| 11 | 리스트 툴바 | `.list_array_option` | CLONE | 전체글/개념글/공지 탭, 50개 선택, 글쓰기 텍스트 버튼 |
| 12 | 게시판형 리스트 테이블 | `table.gall_list` | CLONE | 헤더 행 + 공지 행 + 일반 글 행(48). **AD 행은 EXCLUDE**, 설문 행은 CLONE |
| 13 | 리스트 내 플로팅/날개 광고 | `#ad_floating`, `.dcads_wing` | EXCLUDE | `pc_list_icon`, `pc_wing` |
| 14 | 하단 버튼 | `.list_bottom_btnbox` | CLONE | 전체글/개념글 + 글쓰기 |
| 15 | 페이징 | `.bottom_paging_wrap` | CLONE | 1~16 + 다음/끝 아이콘(스프라이트 → 텍스트 대체) |
| 16 | 페이지 이동 버튼/레이어 | `.bottom_movebox`, `.move_page_lyr` | 버튼 CLONE / 레이어 EXCLUDE | 레이어는 동작 요소 |
| 17 | 갤러리 내 검색 폼 | `form[name=frmSearch]` | CLONE | 셀렉트 + 입력 + 버튼 |
| 18 | 우측 로그인 박스 | `#login_box.login_box` | CLONE(정적 껍데기) | "로그인해 주세요." + 즐겨찾기·스크랩·알림 행. 로그인 레이어는 EXCLUDE |
| 19 | 우측 배너 광고 | `.rightbanner1` | EXCLUDE | 광고(300×250+) |
| 20 | 우측 실시간 베스트 박스 | `.content_box.r_timebest` | CLONE | 박스 프레임/제목/페이징. 썸네일 이미지는 로컬 placeholder |
| 21 | 우측 디시미디어/이슈 박스 | `.content_box.r_dcmedia` | CLONE | 동일하게 프레임+텍스트. 이미지 placeholder |
| 22 | 우측 개념글 박스 | `.content_box.r_recommend` | CLONE | 목록 텍스트 |
| 23 | 푸터 | `footer.dcfoot` | CLONE | 카테고리 6열, 야간모드/맨위로, 정책 링크, 카피라이트 |
| 24 | 플로팅 알림/각종 레이어/설정 팝업 | `.pop_wrap`, `#alarmList`, `#user_block` 등 | EXCLUDE | 팝업·레이어 |
| 25 | 흐르는 이미지(개죽이) | `#gaejukimg` + `#styleGaejuki` | EXCLUDE | 장식 애니메이션/광고성 |
| 26 | 추적/광고 스크립트 | gtag(G-8LH47K4LPZ, G-NJF9PXZD5K, G-M2T5NMSZ9V, G-0RC4M83FVQ), 네이버 wcs, NetInsight, 카카오 ba.min.js, glad SDK | EXCLUDE | 추적·광고 |
| 27 | 모바일 대체 링크 | `<link rel="alternate" media="max-width:640px">` | EXCLUDE | PC 버전만 클론 |

---

## 3. DOM 아웃라인 (메인 목록 페이지)

```
body
├─ div.skip                                  (a11y 바로가기 링크 4개)
├─ div#top.dcwrap.width1160.list_wrap
│  ├─ header.dcheader.typea
│  │  └─ div.dchead
│  │     ├─ h1.dclogo
│  │     │  ├─ a.logo_img          (워드마크 162×22, 외부 SVG)
│  │     │  └─ a.logo_img2         ("갤러리")
│  │     ├─ div#search_wrap.wrap_search
│  │     │  ├─ form#searchform.sch_smit > fieldset
│  │     │  │  └─ div.top_search.clear
│  │     │  │     ├─ div.inner_search > input.in_keyword#preSWord
│  │     │  │     └─ button#searchSubmit.sp_img.bnt_search
│  │     │  └─ div.auto_wordwrap        (자동완성 레이어: EXCLUDE)
│  │     ├─ div#hdline_ban              (광고: EXCLUDE)
│  │     └─ div.area_links.clear
│  │        ├─ ul.fl.clear
│  │        │  └─ li > a               (마이너갤·미니갤·인물갤·갤로그·이벤트·디시콘·로그인)
│  │        └─ div.fl.darkmodebox > a.darkonoff  ("야간모드")
│  ├─ div.gnb_bar
│  │  └─ nav.gnb.clear
│  │     ├─ ul.gnb_list.clear
│  │     │  └─ li > a.link_gnb(.on)    (갤러리·마이너갤·미니갤·인물갤·갤로그·이벤트·디시콘·광고문의)
│  │     └─ div.gall_exposure
│  │        ├─ div.posts   (어제 804,832개 게시글 등록)
│  │        ├─ div.reply   (어제 2,552,876개 댓글 등록)
│  │        └─ div.gall    (총 갤러리 수 99,404개)
│  ├─ div.visit_bookmark#visit_history
│  │  └─ div.newvisit_history.vst
│  │     ├─ button.btn_open > em.icon_listmore
│  │     └─ div.newvisit_box > ul.newvisit_list.vst_listbox
│  └─ main#container.listwrap.clear
│     ├─ section.left_content
│     │  ├─ header
│     │  │  └─ div.page_head.clear
│     │  │     ├─ div.fl.clear > h2 > a  ("인터넷-사이트 갤러리")
│     │  │     └─ div.fr.gall_issuebox
│     │  │        └─ div.bundle > button (갤러리 정보 / 설정 / 갤주소 복사 / 이용안내)
│     │  ├─ div.issue_wrap
│     │  │  └─ div.issuebox.gallery_box
│     │  │     └─ div#gall_top_recom.concept_wrap
│     │  │        ├─ div.pageing_box (1/3 + prev/next)
│     │  │        ├─ ul.concept_txtlist > li > a + span.writer
│     │  │        └─ div.concept_img > a.concept_imgbox > img + div.concept_txtbox
│     │  ├─ div.banner_box                       (광고: EXCLUDE)
│     │  └─ article
│     │     ├─ form[name=frm] (hidden inputs: gallery_id, page, list_num, …)
│     │     ├─ div.list_array_option.clear
│     │     │  ├─ div.array_tab.left_box > button(.on)  (전체글·개념글·공지)
│     │     │  └─ div.right_box > div.output_array.clear
│     │     │     ├─ div.select_box.array_num > select + div.select_area + ul#listSizeLayer.option_box
│     │     │     └─ div.switch_btnbox > a.btn_write.txt   ("글쓰기")
│     │     ├─ div.gall_listwrap.list
│     │     │  ├─ table.gall_list
│     │     │  │  ├─ caption "갤러리 리스트"
│     │     │  │  ├─ colgroup (7% / auto / 18% / 6% / 6% / 6%)
│     │     │  │  ├─ thead > tr > th ×6 (번호·제목·글쓴이·작성일·조회·추천)
│     │     │  │  └─ tbody.listwrap2
│     │     │  │     └─ tr.ub-content(.us-post)
│     │     │  │        ├─ td.gall_num
│     │     │  │        ├─ td.gall_tit.ub-word > a + a.reply_numbox > span.reply_num
│     │     │  │        ├─ td.gall_writer.ub-writer > div.addbox (span.nickname + span.ip / a.writer_nikcon)
│     │     │  │        ├─ td.gall_date
│     │     │  │        ├─ td.gall_count
│     │     │  │        └─ td.gall_recommend
│     │     │  ├─ div#ad_floating.ban_floating      (광고: EXCLUDE)
│     │     │  └─ div.dcads_wing                     (광고: EXCLUDE)
│     │     ├─ div.list_bottom_btnbox
│     │     │  ├─ div.fl > button.list_bottom.btn_blue / btn_white
│     │     │  └─ div.fr > button#btn_write.btn_blue.write
│     │     ├─ div.bottom_paging_wrap
│     │     │  ├─ div.bottom_paging_box.iconpaging (em 1 + a 2..16 + 다음/끝)
│     │     │  └─ div.bottom_movebox > button.btn_grey_roundbg.btn_schmove
│     │     └─ form[name=frmSearch]
│     │        └─ div.buttom_search_wrap.clear
│     │           ├─ div.select_box.bottom_array.fl (검색 종류)
│     │           └─ div.bottom_search.fl.clear
│     │              ├─ div.inner_search > input.in_keyword
│     │              └─ button.sp_img.bnt_search
│     └─ section.right_content
│        ├─ div#login_box.login_box
│        │  ├─ div.user_info.newarea > a > strong ("로그인해 주세요.")
│        │  └─ div.user_option > span ×3 (즐겨찾기·스크랩·알림)
│        ├─ div.rightbanner1                        (광고: EXCLUDE)
│        ├─ article > div.content_box.r_timebest    (실시간 베스트)
│        ├─ article > div.content_box.r_dcmedia     (디시미디어/이슈)
│        └─ article > div.content_box.r_recommend   (개념글)
├─ footer.dcfoot
│  ├─ div.dc_all > div.all_box
│  │  ├─ div.all_list
│  │  │  └─ dl ×6  (dt: 게임·연예/방송·스포츠·교육/금융/IT·여행/음식/생물·취미/생활 + dd 링크 5개씩)
│  │  └─ div.all_bottom > span.bottom_menu > a ×2 (야간모드·맨위로)
│  ├─ div.info_policy > a ×6 (회사소개·제휴안내·광고안내·이용약관·개인정보처리방침·청소년보호정책)
│  └─ div.copyright ("Copyright ⓒ 1999 - 2026 dcinside. All rights reserved.")
└─ (플로팅 알림 레이어, 각종 pop_wrap, 개죽이 애니메이션, GTM/네이버/광고 스크립트 … EXCLUDE)
```

---

## 4. 컴포넌트 스펙

값은 모두 `original/css/*.css` 와 `snapshot.html` 에서 실제로 읽은 규칙이며, 출처를 `파일:줄`로 표기한다.

### 4.1 페이지 골격
- 고정폭 1160px: `.width1160 .dchead, .gnb, #container, .info_policy, .copyright { width:1160px }` (common.css:166)
- 리스트 페이지 최소 폭 1515px: `.list_wrap,.view_wrap{min-width:1515px}` (common.css:163) — 좌우 날개 광고(160px×2) 때문. 클론에서 날개 광고를 제외하면 1160px로 낮춰도 무방.
- 배경: `html/body`는 리셋상 배경 없음, `.left_content`·`.dcfoot`·`.content_box`는 `#fff` (common.css:181, 2065 / contents.css:815)
- 기본 글꼴/크기: `body,button,input,select,table,textarea{font-size:12px;font-family:-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","맑은 고딕",arial,Dotum,돋움,sans-serif}` (reset.css:23)
- 기본 링크: `a{color:#333;text-decoration:none}` / hover·active만 밑줄 (reset.css:28-29)
- 레이아웃: `.left_content` 840px float left, `.right_content` 300px float right, 간격 20px (common.css:182,185)

### 4.2 헤더 (`header.dcheader.typea`)
- `.dchead{position:relative;height:105px;width:1160px;margin:0 auto}` (common.css:168)
- 로고 `.dclogo{position:absolute;left:0;top:40px;margin-top:10px;display:flex}` (common.css:198)
  - `.logo_img` 162×22 워드마크(SVG, 외부) — 클론에서는 텍스트 로고로 대체 가능
  - `.logo_img2{margin:4px 0 0 8px;font-family:Pretendard;font-size:18px;letter-spacing:-0.025em;color:#3b4890}` (common.css:203)
  - 다크모드에서 워드마크는 `filter:invert(1)` (common.css:204)
- 통합검색 `.wrap_search` (typea): `top:37px; left:50%; margin-left:-182px` (common.css:250)
  - `.top_search` 364×46, 배경 `#3b4890` (common.css:247, 235)
  - `.inner_search` 315px, 흰 배경, `margin:4px 0 0 4px` (common.css:248, 236)
  - `.in_keyword` 297×38, 14px bold `#333`, placeholder `#999` (common.css:249, 237)
  - 검색 버튼 `.bnt_search` 45×44 (스프라이트 아이콘 → 클론에서는 돋보기 글리프/인라인 SVG 대체)
- 상단 링크 `.area_links{position:absolute;top:9px;right:0}` (common.css:207)
  - 링크 11px `#555`, 구분자 `|` 10px `#ccc` (common.css:211,217)
  - 로그인 버튼 `.btn_top_loginout`: 배경 `#3b4890`, 테두리 `#29367c`, 흰 글자 11px, 높이 16px (common.css:219)
  - 야간모드 토글 `.darkonoff{color:#555;font-size:11px}` (common.css:518)

### 4.3 GNB
- `.gnb_bar{background:#3b4890;border-width:1px 0;border-color:#3b4890;min-width:1160px}` (common.css:366-367)
- `.gnb{width:1160px;height:44px;margin:0 auto}` (common.css:170), `.gnb_list{float:left;width:840px}` (common.css:368)
- 메뉴 `a{color:#fff;font-size:14px;font-weight:bold;line-height:44px;letter-spacing:0.025em;text-shadow:0 -1px #1f2552}` (common.css:372)
- 활성 메뉴 `.on{color:#ffed44}` (common.css:373)
- 우측 카운터 `.gall_exposure{float:right;width:306px;height:44px;line-height:44px;font-size:14px;color:#fff;text-align:center}` (common.css:448)
  - 숫자 색: 게시글 `#ffff99`, 댓글 `#86e1f0`, 갤러리 수 `#ffbbee` (common.css:452-454), bold

### 4.4 최근 방문 바
- `.visit_bookmark{width:1160px;margin:0 auto}` (common.css:707)
- `.newvisit_history{height:38px;line-height:38px;padding:0 66px 0 12px;margin:0 0 10px;background:#f3f3f3;color:#444;box-sizing:border-box}` (common.css:737, 710)
- 테두리는 `::before` 오버레이 `1px solid #d5d5d5` (common.css:741)
- 캡처 상태: 방문 목록 `ul`이 `display:none`(JS 로딩 전) → 클론에서는 빈 바로 재현하고 `더보기` 버튼만 표시.

### 4.5 갤러리 타이틀 영역
- `.page_head{height:37px;padding-top:4px;margin-bottom:3px}` (common.css:525)
- 제목 `h2{font-size:24px;font-family:'Nanum Gothic',sans-serif;letter-spacing:-1px;color:#29367c;margin:2px 8px 0 3px;max-width:420px;말줄임}` (common.css:527-529)
- 우측 버튼 `.gall_issuebox{padding-top:12px}` (common.css:555), `button{color:#333}`, 각 버튼 앞 `|` 구분자 `#ccc` (common.css:556-559)

### 4.6 상단 이슈 박스 (개념글)
- `.issue_wrap{border-top:2px solid #29367c;position:relative}` (common.css:632)
- `.listwrap .issuebox{width:840px;background:#fff;display:block;margin-bottom:15px}` (common.css:641-642)
- 2열: `.concept_txtlist` 50% 좌측, `.concept_img` 50% 우측 (common.css:654)
- 텍스트 목록 `li{line-height:22px}`, 제목 `a{width:307px;말줄임}`, 작성자 `.writer{float:right}` (common.css:659-663)
- 이미지 영역: `.concept_imgbox{width:154px;height:102px;border:1px solid #3b4890}`, `.concept_txtbox{width:248px;margin-left:13px}` (common.css:669-672)
- 페이징 `.pageing_box{position:absolute;right:12px;top:14px}`, `.page_num{font-size:11px;font-family:tahoma;color:#3b4890}` (common.css:943, 947)

### 4.7 리스트 툴바
- `.list_array_option{display:table;width:840px;height:32px;margin:15px 0 5px}` (contents.css:192)
- 탭 버튼 `.array_tab button{width:82px;height:32px;border:1px solid #ccc;border-radius:2px;font-size:14px;font-weight:bold;color:#333;background:#fff;margin-left:2px}` (contents.css:195-197)
  - 활성 `.on{border-color:#29367c;background:#3b4890;color:#fff;text-shadow:0 -1px #1d2761}` (contents.css:200-202)
  - hover `border-color:#3b4890` (contents.css:199)
- 개수 선택 `.select_area{width:41px;height:19px;line-height:19px;border:1px solid #ccc;background:#fff;font-size:11px}` (common.css:1166)
- 글쓰기 텍스트 버튼 `.btn_write.txt{width:66px;padding:0 6px;border:1px solid #29367c;background:#fff;font-size:12px;font-weight:bold;color:#29367c;line-height:19px;text-align:center}` + 15×15 아이콘 (contents.css:265-272)

### 4.8 게시판형 리스트 테이블 (`table.gall_list`)
- 테이블: `width:100%; border-bottom:1px solid #29367c; font-family:…arial,굴림,Gulim,sans-serif` (contents.css:280)
- 헤더 `th{height:37px;border-width:2px 0 1px;border-style:solid;border-color:#29367c;text-align:center;color:#333}` (contents.css:281)
- 컬럼(좌→우): **번호 7% · 제목 auto · 글쓴이 18% · 작성일 6% · 조회 6% · 추천 6%** (snapshot.html:2151-2158). ※ 이 페이지에는 `gall_view`/`gall_upd` 클래스가 없고 `gall_count`(조회)·`gall_recommend`(추천)가 실제 클래스다.
- 셀 `td{padding:0 4px;border-top:1px solid #eee;text-align:center;color:#333}` (contents.css:283,290)
- 행 높이 `.list .gall_list td{height:25px}` (contents.css:291) → 실제 행 높이 약 26px
- hover `tbody tr:hover{background:#f3f3f3}` (contents.css:285)
- 숫자/날짜/조회/추천 `font-family:tahoma;font-size:11px` (contents.css:295)
- 제목 `.gall_tit{text-align:left;font-size:13px}`, `a{max-width:82%;말줄임}`, 방문한 글 `a:visited{color:#770088}` (contents.css:298-307)
- 작성자 `.gall_writer{font-size:13px}`, `.addbox` flex·max-width 150px, 닉네임 `max-width:62%`, IP `11px #999` (common.css:107, 2546-2551 / contents.css:309-311)
- 댓글 수 `.reply_num{font-size:12px;color:#999}` (contents.css:316)
- 말머리 아이콘 `.icon_img{15×15;margin-right:7px;vertical-align:-3px;background-image:url(...sp_post_type.svg)}` (contents.css:337) — 외부 스프라이트. 클론에서는 이모지/로컬 SVG로 대체.
- 공지 행: 별도 클래스 없음. `td.gall_num`="공지" + `icon_notice` 아이콘뿐이며 배경은 일반 행과 같다(캡처 CSS에 전용 규칙 없음). 설문 행은 `icon_n_survey` + 제목 `#fa6400`, 번호 셀 "설문". AD 행은 `icon_ad` + "AD".
- 날짜 표기: 당해연도 `MM.DD`, 이전 연도 `YY.MM.DD` (예: `11.05` vs `25.12.19`)

### 4.9 하단 버튼·페이징·검색
- `.list_bottom_btnbox{margin-top:12px}`, 버튼 간 3px (contents.css:184-186)
- 리스트용 버튼 크기 `.listwrap .btn_blue/.btn_white{width:82px;height:35px;line-height:31px}` (common.css:1019)
  - `.btn_blue{background:#3b4890;border-color:#29367c;color:#fff;text-shadow:0 -1px #1d2761}` (common.css:1023)
  - `.btn_white{background:#fff;border-color:#29367c;color:#29367c;margin-left:0}` (common.css:1031)
- 페이징 `.listwrap .bottom_paging_wrap{display:inline-block;width:100%;margin-top:5px;padding:0 121px;position:relative}` (contents.css:1685)
- `.bottom_paging_box{margin-top:18px;text-align:center;line-height:20px}` (common.css:900) — 리스트 좌측 영역에서는 `.listwrap .left_content .bottom_paging_wrap .bottom_paging_box{margin-top:3px}` (contents.css:1686)가 우선 적용된다.
  - `a, em, span{font-size:14px;font-weight:bold;margin-left:9px}` (common.css:904)
  - 현재 페이지 `em{text-decoration:underline;color:#d31900}` (common.css:909)
  - 아이콘 페이징 `.bottom_paging_box.iconpaging{font-size:0}` + `sp_pagingicon` 스프라이트(다음/끝) (common.css:922-932)
- 갤러리 내 검색 `.buttom_search_wrap{width:451px;margin:20px auto 0}` (common.css:259), 리스트에서는 `margin-top:18px` (contents.css:1693)
  - `.bottom_search{height:36px;border:1px solid #29367c;background:#3b4890}` (common.css:261)
  - 입력 `.bottom_search .in_keyword{width:260px;height:30px}` (common.css:263-265), 버튼 37×36 (common.css:262)

### 4.10 우측 컬럼 (`section.right_content`, 300px)
- 로그인 박스 `.login_box{border:1px solid #29367c;background:#fff;margin-bottom:15px}` (common.css:475)
  - `.user_info{height:43px;line-height:44px;font-size:14px;color:#29367c}` (common.css:476)
  - 링크 텍스트 "로그인해 주세요." (snapshot.html:3163)
  - `.user_option{height:36px;line-height:36px;background:#f3f3f3;text-align:center}`, `span a{font-size:12px;font-weight:bold}`, 구분자 `|` `#ccc` (common.css:479-483)
- 콘텐츠 박스 `.content_box{margin-top:15px;padding:0 13px 16px;border:1px solid #ccc;background:#fff}` (contents.css:815)
  - 헤더 `border-bottom:1px dashed #aaa` (contents.css:816), 제목 `.tit{height:44px;line-height:48px;font-size:14px}` (contents.css:817)
  - 박스 3종: `r_timebest`(실시간 베스트), `r_dcmedia`(디시미디어/이슈), `r_recommend`(개념글) (snapshot.html:3339, 3562, 3759)
  - 이미지 박스 `.img_box{height:182px;border:1px solid #ccc}` (contents.css:822-826) → 외부 썸네일은 placeholder로 대체
- 우측 배너 `.rightbanner1{width:300px;min-height:250px}` (common.css:2105) → 광고이므로 제외

### 4.11 푸터 (`footer.dcfoot`)
- `.dcfoot{padding-bottom:50px;background:#fff;clear:both}` (common.css:2065)
- `.dc_all{width:1158px;margin:20px auto 0;border:1px solid #ccc;border-width:2px 1px 1px;border-color:#29367c #ccc #29367c}` (common.css:172-173)
- `.dcfoot.type1 .all_list{min-height:108px;padding:21px 0 30px}`, `dl{width:170px;padding-left:20px;border-left:1px solid #f1f1f1}` (common.css:2075-2076)
- `dt{font-size:12px;font-weight:bold;text-decoration:underline;color:#333}`, `dd a{font-size:11px;color:#555}` (common.css:2078-2083)
- 정책 링크 `.info_policy{padding-top:28px;text-align:center}`, 링크 `#333`, 구분자 1×11px `#d7d7d7` (common.css:174, 2096-2099)
- 카피라이트 `{margin:10px auto 0;font-size:12px;font-family:tahoma;color:#333}` (common.css:186)

---

## 5. 콘텐츠 샘플

### 갤러리 정보
- 갤러리명: **인터넷-사이트 갤러리** (h2, snapshot.html:1071)
- 갤러리 ID: `internet_site`, 타입: `G` (일반 갤러리)
- 컬럼 헤더: **번호 | 제목 | 글쓴이 | 작성일 | 조회 | 추천** (snapshot.html:2161-2166)

### 특수 행 (캡처 원문)
| 번호 셀 | 제목 | 글쓴이 | 작성일 | 조회 | 추천 |
|---|---|---|---|---|---|
| 설문 | AI 가수가 판쳐도 절대 대체 못 할 것 같은 라이브 장인은? | 운영자 | 26/12/07 | - | - |
| 공지 | 인터넷-사이트 갤러리 이용 안내 [54] | 운영자 | 06.04.26 | 5993 | 1 |

(AD 행 "AI 전문가가 되어 볼까?" 는 광고이므로 클론에서 제외)

### 일반 글 12행 (snapshot.html의 `tr.us-post` 48행 중)
| 번호 | 제목 | 글쓴이 | 작성일 | 조회 | 추천 | 댓글 |
|---|---|---|---|---|---|---|
| 17420 | 좋아한다 | 인갤러 (175.204) | 11.05 | 27 | 0 | 1 |
| 17416 | 여기서 무슨 사이트인지 물어보는 것도 되나 | support1957 | 07.11 | 178 | 0 | - |
| 17380 | 인터넷 사이트 탭 복원 불가능해진 경우 어떻게 해결함? | 복원 (112.169) | 05.30 | 83 | 0 | - |
| 17366 | 컴 좀 도와주라.. | 팽도리 | 01.15 | 175 | 0 | 1 |
| 17363 | 디시인사이드에 이런기능있으면 합니다.. | tyler0818 | 25.12.26 | 166 | 1 | - |
| 17361 | 이거 사이트 정체가 머임? | 인갤러 (122.37) | 25.12.19 | 708 | 0 | 1 |
| 17355 | 그록은 프롬프트하면 왜 반복 언어만 내뱉냐? 진짜 무한 반복 답변 | 인갤러 (125.182) | 25.11.22 | 151 | 0 | 1 |
| 17354 | 그록은 왜 사이트 분석 웹 크롤링 정확도가 낮을까? | 인갤러 (125.182) | 25.11.22 | 147 | 0 | - |
| 17353 | 대체 왜이러는걸까요 | ㅇㅇ (176.132) | 25.11.14 | 437 | 0 | - |
| 17348 | 개인홈 관련 질문인데 아시는 분 계시려나요. | 인갤러 (218.234) | 25.11.03 | 472 | 0 | 1 |
| 17346 | 비트워든? | 또바기 | 25.10.08 | 164 | 0 | - |
| 17345 | 유튭에서 해외채널 만들라면 국가설정만 미국으로 하면 됨? | 인갤러 (1.234) | 25.08.27 | 157 | 1 | - |

- 작성자 표기 3종: 익명 `닉네임 (IP대역)`, 고정닉 `닉네임` + 갤로그 아이콘(`span.nickname.in`), 관리자 `운영자`.
- 말머리 아이콘 종류(관측): `icon_txt`(텍스트), `icon_pic`(이미지), `icon_notice`(공지), `icon_n_survey`(설문), `icon_ad`(광고).
- 우측 실시간 베스트/개념글 박스의 실제 제목 예시: "[단독] 경찰청, 'BBQ 바르셀로나 경기' 초대권 의혹 정식 수사 전환", "진짜 김도영이 한국 역사상 최고다." 등 (snapshot.html:3358, 3772)

---

## 6. 반응형 동작

- 이 페이지는 **PC 고정 레이아웃**이다. 실제 반응형 `@media` 규칙은 없고, `@media print`(common.css:2118)와 브라우저 핵(`-webkit-min-device-pixel-ratio`, `-ms-high-contrast`)만 존재한다.
- 모바일 대응은 CSS가 아니라 별도 링크로 처리한다:
  `<link rel="alternate" media="only screen and (max-width: 640px)" href="https://m.dcinside.com/board/internet_site">` (snapshot.html:99)
- 따라서 **클론은 PC 버전만** 재현한다. 최소 폭은 원본 기준 1515px(날개 광고 포함)이지만, 광고를 제외하는 클론에서는 1160px를 기준으로 삼아도 레이아웃이 유지된다.

---

## 7. 명시적 제외 목록 (EXCLUDE)

### 광고 슬롯
- `data-dcads-*` 요소 전체: `pc_list_top`(banner_box), `pc_list_icon`(ad_floating), `pc_list_boost`(글 행 앵커), `pc_wing`(좌/우 날개), `pc_low`(ad_bottom_list), `data-dcads-side="box"`(rightbanner1)
- `#hdline_ban` 헤드라인 배너
- `.rightbanner1` (글래드 SDK), 리스트 상·하단 배너
- AD 행(`td.gall_num`="AD") 및 쿠팡 링크

### 스크립트
- `<script>` 89개 전체 (jQuery·jquery.tmpl·common.js류·갤러리 스크립트 포함). 클론은 정적 HTML/CSS만.
- 광고 SDK: glad `gfp-core.js`, 카카오 `ba.min.js`, NetInsight, Google Ads/Analytics gtag 4종, 네이버 `wcslog.js`.

### iframe
- 스냅샷 내 `<iframe>` **0개**. 광고는 script/template로 삽입되므로 클론에서도 불필요.

### 추적 픽셀·전송 코드
- gtag 설정: `G-8LH47K4LPZ`, `G-NJF9PXZD5K`, `G-M2T5NMSZ9V`, `G-0RC4M83FVQ` (snapshot.html:4054-4127)
- 네이버 wcs: `wa=198212c4b0ee430` (snapshot.html:4129-4133)
- `addc.dcinside.com/NetInsight/...` (snapshot.html:855, 3792)

### 팝업·레이어·동작 요소
- 로그인/즐겨찾기/스크랩/알림 레이어: `#my_favorite`, `#visit_history_lyr`, `#alarmConf`, `#alarmList`, `#my_minor_pop`, `#person_transfer_pop`, `.alarm_layer`, `.rtbAlarmPopup`
- 갤러리 설정 레이어: `#autozzal_setting_pop`, `#autozzal_image_upload_form`, `#img_up_info_pop`, `#autozzal_all_lists_pop`, `#picker_lay`, `#gallery_info`, `#spoiler_set_lyr`, `#movie_set_lyr`, `#relation_popup`, `#user_block`, `#setting_list`, `#move_page_lyr`
- 흐르는 이미지 애니메이션 `#gaejukimg` / `#styleGaejuki` (snapshot.html:3950-4052)
- 검색 자동완성 레이어 `.auto_wordwrap`

---

## 8. 클론 범위 요약

**CLONE**: 헤더(로고·검색·상단링크), GNB+카운터, 최근 방문 바(빈 상태), 갤러리 타이틀, 개념글 이슈 박스, 리스트 툴바, 게시판 리스트(헤더/공지/설문/일반 글), 하단 버튼, 페이징, 페이지 이동 버튼, 갤러리 내 검색 폼, 우측 로그인 박스(정적), 우측 콘텐츠 박스 3종, 푸터.

**EXCLUDE**: 광고 슬롯·AD 행, 모든 스크립트/추적, 팝업·설정 레이어, 로그인 레이어, 개죽이 애니메이션, 모바일 분기.

---

## 9. 다크 모드 분석

### 표현 방식
1. `<html lang="ko" class="darkmode">` — 최상위 `html` 클래스로 상태를 표현 (snapshot.html:2). 토글은 `onclick="darkmode()"` (snapshot.html:881, 3879) 이며 함수 본체는 캡처되지 않은 외부 JS에 있다.
2. `.darkmode` 자손 선택자 오버라이드 — 캡처에서 확인된 것:
   - `.darkmode .listwrap .issuebox, .darkmode .dcfoot, .darkmode .left_content { background: transparent }` (snapshot.html:3955)
   - `.darkmode .sp_main.bnt_search { opacity: 1 }` (snapshot.html:3973)
   - `html.darkmode { background: transparent }` (snapshot.html:3974)
3. `html:has(#css-darkmode)` 패턴 — 다크 테마가 `#css-darkmode` 마커 요소를 주입한다는 전제의 규칙들 (snapshot.html:129-152 등). 이번 캡처에는 해당 마커가 없어 실제로는 매칭되지 않는다.
4. 표면 배경을 `transparent`로 바꿔 어두운 페이지 배경이 비치게 하는 전략 (snapshot.html:3953-3956): `content_box`, `wk_box`, `.listwrap .issuebox`, `.dcfoot`, `.left_content`, `.login_box`.

### 캡처에서 확인된 다크 토큰
| 토큰 | 값 | 출처 |
|---|---|---|
| 입력창 배경 | `#151515` | snapshot.html:139 |
| 테두리 | `#484848` | snapshot.html:129 |
| placeholder | `#777` | snapshot.html:136 |
| 페이지 배경 | `transparent` | snapshot.html:3974 |
| 다크 스프라이트 | `sp_circle_arrow_dark.png` | snapshot.html:152 |

### 한계
다크 테마의 본체 스타일시트는 런타임 주입이라 캡처에 없다. 따라서 텍스트 색, 리스트 행 배경, 링크 색 등 **라이트 토큰이 다크에서 어떤 값으로 바뀌는지는 이 캡처만으로 확정할 수 없다.** 클론 전략 권장: 라이트 테마를 기준으로 구현하고, `html.darkmode` 훅과 위 관측 토큰만 반영하며, 전체 다크 팔레트는 원본 재캡처 후 §design-tokens의 `darkMode` 그룹을 확장한다.

---

## 10. 검증 메모

- `design-tokens.json`은 `JSON.parse`로 파싱 검증 완료.
- 모든 색상 토큰은 `original/css/*.css` 또는 `snapshot.html`의 실제 규칙 줄을 source로 가진다.
- CSS 다운로드: 4개 모두 성공 (reset 1,264B / common 175,378B / minor 117,298B / contents 153,548B).
