/* ============================================================
   OpenRouter Learning Workspace — app.js
   능동적 학습 워크스페이스 (학습 완료 체크, ToC, 메모, 검색)
   ============================================================ */

const BASE = '';
const PAGE_SIZE = 20;
const RECENT_LIMIT = 10;

let displayedCount = 0;

const LS_COMPLETED = 'workspace:completed';
const LS_MEMO = 'workspace:memo';
const LS_DARK = 'workspace:darkMode';
const LS_TAGS = 'workspace:tags';
const LS_RECENT = 'workspace:recent';
const LS_CHECKLIST = 'workspace:checklist';

const ROOTS = [
  { key: 'doc', label: '문서 가이드' },
  { key: 'study', label: '학습 문서' },
  { key: 'open_router', label: 'OpenRouter' }
];
const ROOT_LABELS = Object.fromEntries(ROOTS.map(r => [r.key, r.label]));
const DOCUMENT_DATA = {"total":196,"docs":[{"root":"doc","path":"todo/daily/2026-12-06_YouTube_비디오_분석_및_공부.md","title":"2026-12-06 — 유튜브 3편 심층 분석 + 실습 실행 + 스킬 설치","tags":[],"size":2827,"modifiedAt":"2026-12-06T05:14:37.207+00:00"},{"root":"doc","path":"todo/51_youtube.md","title":"유튜브 학습 인덱스","tags":[],"size":1420,"modifiedAt":"2026-12-06T05:13:53.717+00:00"},{"root":"doc","path":"todo/youtube/youtube_study_03_ai_education.md","title":"영상 3 심층 분석: 모던 웹 가이던스 — 구글 크롬 팀 무료 스킬 (가이드 209개)","tags":[],"size":4539,"modifiedAt":"2026-12-06T05:13:23.427+00:00"},{"root":"doc","path":"todo/youtube/youtube_study_02_claude_demo.md","title":"영상 2 심층 분석: 유료앱 구독 그만하세요 | 클로드 신기능 사용법","tags":[],"size":3562,"modifiedAt":"2026-12-06T05:12:44.207+00:00"},{"root":"doc","path":"todo/youtube/youtube_study_01_claude_animation.md","title":"영상 1 심층 분석: 클로드에게 애니메이션을 만들라고 했더니","tags":[],"size":3169,"modifiedAt":"2026-12-06T05:12:07.078+00:00"},{"root":"doc","path":"todo/daily/2026-12-05_Supabase_배포_및_화면검증.md","title":"2026-12-05 | Supabase 연동·Vercel 배포 및 실제 화면 검증 디버깅","tags":["AI"],"size":2111,"modifiedAt":"2026-12-05T17:53:39.919+00:00"},{"root":"doc","path":"todo/daily/2026-12-05_안드로이드앱_CI빌드_성공.md","title":"2026-12-05 일일 학습 기록 — 안드로이드 앱 CI 빌드 성공","tags":[],"size":1987,"modifiedAt":"2026-12-05T17:22:57.649+00:00"},{"root":"doc","path":"todo/study_summary_llm_news.md","title":"NVIDIA LLM News Collection Web Application - Work Summary","tags":[],"size":7080,"modifiedAt":"2026-12-05T17:15:36.743+00:00"},{"root":"doc","path":"08_supabase_documents_테이블_생성_SQL.md","title":"08_supabase_documents_테이블_생성_SQL","tags":[],"size":1063,"modifiedAt":"2026-12-05T16:39:10+00:00"},{"root":"doc","path":"report/ndvia/20261206-010130151-Opinion The Fake A.I. Freakout We Fall for Every Time.md","title":"Opinion | The Fake A.I. Freakout We Fall for Every Time","tags":[],"size":250,"modifiedAt":"2026-12-05T16:01:30.152+00:00"},{"root":"doc","path":"report/ndvia/20261206-010130149-Mistral Crash Dynamics (Crashtral) physics foundation model.md","title":"Mistral Crash Dynamics (Crashtral): physics foundation model","tags":[],"size":219,"modifiedAt":"2026-12-05T16:01:30.15+00:00"},{"root":"doc","path":"07_supabase_로그인_데이터저장_가이드.md","title":"Supabase 로그인 + 데이터 저장 연동 가이드","tags":[],"size":8189,"modifiedAt":"2026-12-05T15:59:38.005+00:00"},{"root":"doc","path":"report/ndvia/20261206-000015733-Intellectual Debt After Generative AI.md","title":"Intellectual Debt After Generative AI","tags":[],"size":215,"modifiedAt":"2026-12-05T15:00:15.735+00:00"},{"root":"doc","path":"report/ndvia/20261206-000015732-Opinion The Real Way A.I. Is Going to Ruin Our Lives.md","title":"Opinion | The Real Way A.I. Is Going to Ruin Our Lives","tags":[],"size":268,"modifiedAt":"2026-12-05T15:00:15.734+00:00"},{"root":"doc","path":"report/ndvia/20261206-000015732-MI6 Chief Urges AI Crisis Hotlines for ‘Unprecedented Danger’.md","title":"MI6 Chief Urges AI Crisis Hotlines for ‘Unprecedented Danger’","tags":[],"size":286,"modifiedAt":"2026-12-05T15:00:15.733+00:00"},{"root":"doc","path":"report/ndvia/20261206-000015730-AI is changing the labor market — even if it’s not killing jobs.md","title":"AI is changing the labor market — even if it’s not killing jobs","tags":[],"size":244,"modifiedAt":"2026-12-05T15:00:15.732+00:00"},{"root":"doc","path":"report/google-news/20261206-000002601-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T15:00:02.601+00:00"},{"root":"doc","path":"report/google-news/20261206-000002600-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T15:00:02.6+00:00"},{"root":"doc","path":"report/google-news/20261206-000002598-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T15:00:02.599+00:00"},{"root":"doc","path":"report/google-news/20261206-000002597-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T15:00:02.598+00:00"},{"root":"doc","path":"report/google-news/20261206-000002596-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T15:00:02.597+00:00"},{"root":"doc","path":"report/google-news/20261206-000002590-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T15:00:02.593+00:00"},{"root":"doc","path":"report/google-news/20261206-000002589-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T15:00:02.591+00:00"},{"root":"doc","path":"report/google-news/20261206-000002588-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T15:00:02.589+00:00"},{"root":"doc","path":"report/google-news/20261206-000002587-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T15:00:02.588+00:00"},{"root":"doc","path":"report/google-news/20261206-000002585-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T15:00:02.586+00:00"},{"root":"doc","path":"report/ndvia/20261205-220020388-A Zimbabwean writer won a prestigious literary award, then came the AI allegations.md","title":"A Zimbabwean writer won a prestigious literary award, then came the AI allegations","tags":[],"size":293,"modifiedAt":"2026-12-05T13:00:20.389+00:00"},{"root":"doc","path":"report/ndvia/20261205-220020386-China-linked hackers behind AI-powered breaches at US agencies, NYT reports.md","title":"China-linked hackers behind AI-powered breaches at US agencies, NYT reports","tags":[],"size":305,"modifiedAt":"2026-12-05T13:00:20.387+00:00"},{"root":"doc","path":"report/ndvia/20261205-200024936-I leaned on AI so heavily at work that I became deskilled. Here’s how I'm trying to reskill.md","title":"I leaned on AI so heavily at work that I became deskilled. Here’s how I'm trying to reskill.","tags":[],"size":302,"modifiedAt":"2026-12-05T11:00:24.937+00:00"},{"root":"doc","path":"report/ndvia/20261205-200024935-AI in oncology has entered the reasoning era.md","title":"AI in oncology has entered the reasoning era","tags":[],"size":202,"modifiedAt":"2026-12-05T11:00:24.936+00:00"},{"root":"doc","path":"report/ndvia/20261205-200024934-Keep AI under human control or risk extinction, Anthropic investor warns.md","title":"Keep AI under human control or risk extinction, Anthropic investor warns","tags":[],"size":224,"modifiedAt":"2026-12-05T11:00:24.935+00:00"},{"root":"doc","path":"report/ndvia/20261205-200024931-UK MI6 spy chief warns of AI peril, says conflict with Russia not 'inexorable'.md","title":"UK MI6 spy chief warns of AI peril, says conflict with Russia not 'inexorable'","tags":[],"size":304,"modifiedAt":"2026-12-05T11:00:24.934+00:00"},{"root":"doc","path":"todo/TEST_CASES_DEPLOY_COMPARE.md","title":"테스트 케이스: 배포 환경 간 UI/동작 비교 검토","tags":[],"size":1734,"modifiedAt":"2026-12-05T09:30:31.363+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928341-Show HN I built a tiny LLM to demystify how language models work.md","title":"Show HN: I built a tiny LLM to demystify how language models work","tags":[],"size":198,"modifiedAt":"2026-12-05T09:19:28.384+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928340-How I program with LLMs.md","title":"How I program with LLMs","tags":[],"size":167,"modifiedAt":"2026-12-05T09:19:28.342+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928340-2025 The Year in LLMs.md","title":"2025: The Year in LLMs","tags":[],"size":175,"modifiedAt":"2026-12-05T09:19:28.341+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928319-How LLMs work.md","title":"How LLMs work","tags":[],"size":157,"modifiedAt":"2026-12-05T09:19:28.34+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928318-The last six months in LLMs, illustrated by pelicans on bicycles.md","title":"The last six months in LLMs, illustrated by pelicans on bicycles","tags":[],"size":218,"modifiedAt":"2026-12-05T09:19:28.32+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928317-Building LLMs from the Ground Up A 3-Hour Coding Workshop.md","title":"Building LLMs from the Ground Up: A 3-Hour Coding Workshop","tags":[],"size":228,"modifiedAt":"2026-12-05T09:19:28.319+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928293-Things we learned about LLMs in 2024.md","title":"Things we learned about LLMs in 2024","tags":[],"size":185,"modifiedAt":"2026-12-05T09:19:28.296+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928292-LLM agents work for their parent companies, not for you.md","title":"LLM agents work for their parent companies, not for you","tags":[],"size":251,"modifiedAt":"2026-12-05T09:19:28.293+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928272-The Era of 1-bit LLMs ternary parameters for cost-effective computing.md","title":"The Era of 1-bit LLMs: ternary parameters for cost-effective computing","tags":[],"size":200,"modifiedAt":"2026-12-05T09:19:28.292+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928271-Llm.c – LLM training in simple, pure CCUDA.md","title":"Llm.c – LLM training in simple, pure C/CUDA","tags":[],"size":174,"modifiedAt":"2026-12-05T09:19:28.273+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928266-Llamafile lets you distribute and run LLMs with a single file.md","title":"Llamafile lets you distribute and run LLMs with a single file","tags":[],"size":200,"modifiedAt":"2026-12-05T09:19:28.271+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928265-Show HN Clippy – 90s UI for local LLMs.md","title":"Show HN: Clippy – 90s UI for local LLMs","tags":[],"size":177,"modifiedAt":"2026-12-05T09:19:28.266+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928260-LLMs are eroding my software engineering career and I don't know what to do.md","title":"LLMs are eroding my software engineering career and I don't know what to do","tags":[],"size":287,"modifiedAt":"2026-12-05T09:19:28.265+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928239-A small number of samples can poison LLMs of any size.md","title":"A small number of samples can poison LLMs of any size","tags":[],"size":206,"modifiedAt":"2026-12-05T09:19:28.241+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928238-DeepSeek-R1 Incentivizing Reasoning Capability in LLMs via RL.md","title":"DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via RL","tags":[],"size":192,"modifiedAt":"2026-12-05T09:19:28.24+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928209-LLMs reward expertise.md","title":"LLMs reward expertise","tags":[],"size":170,"modifiedAt":"2026-12-05T09:19:28.21+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928207-LLM Visualization.md","title":"LLM Visualization","tags":[],"size":139,"modifiedAt":"2026-12-05T09:19:28.208+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928206-Learning to Reason with LLMs.md","title":"Learning to Reason with LLMs","tags":[],"size":180,"modifiedAt":"2026-12-05T09:19:28.206+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928203-LLM Inevitabilism.md","title":"LLM Inevitabilism","tags":[],"size":161,"modifiedAt":"2026-12-05T09:19:28.206+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928202-WizardLM Empowering large pre-trained language models to follow complex instructions.md","title":"WizardLM: Empowering large pre-trained language models to follow complex instructions","tags":[],"size":1549,"modifiedAt":"2026-12-05T09:19:28.203+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928186-Demystifying Instruction Mixing for Fine-tuning Large Language Models.md","title":"Demystifying Instruction Mixing for Fine-tuning Large Language Models","tags":[],"size":880,"modifiedAt":"2026-12-05T09:19:28.187+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928185-Exploring Advanced Large Language Models with LLMsuite.md","title":"Exploring Advanced Large Language Models with LLMsuite","tags":[],"size":1164,"modifiedAt":"2026-12-05T09:19:28.186+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928168-PB-LLM Partially Binarized Large Language Models.md","title":"PB-LLM: Partially Binarized Large Language Models","tags":[],"size":1855,"modifiedAt":"2026-12-05T09:19:28.186+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928167-Learning From Failure Integrating Negative Examples when Fine-tuning Large Language Models as Agents.md","title":"Learning From Failure: Integrating Negative Examples when Fine-tuning Large Language Models as Agents","tags":[],"size":1814,"modifiedAt":"2026-12-05T09:19:28.169+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928136-AI stocks slide on OpenAI growth jitters. Plus, the latest on Salesforce.md","title":"AI stocks slide on OpenAI growth jitters. Plus, the latest on Salesforce","tags":[],"size":300,"modifiedAt":"2026-12-05T09:19:28.168+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928118-How we're protecting and rewarding artists as AI changes music.md","title":"How we're protecting and rewarding artists as AI changes music","tags":[],"size":249,"modifiedAt":"2026-12-05T09:19:28.12+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928105-China-linked hackers used AI to breach US agencies, NYT reports.md","title":"China-linked hackers used AI to breach US agencies, NYT reports","tags":[],"size":293,"modifiedAt":"2026-12-05T09:19:28.119+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928102-YouTube to Demonetize AI-Generated Music Across Platform, Introduce Tool to Detect Vocal Deepfakes.md","title":"YouTube to Demonetize AI-Generated Music Across Platform, Introduce Tool to Detect Vocal Deepfakes","tags":[],"size":282,"modifiedAt":"2026-12-05T09:19:28.105+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928076-Meet The Woman Behind Emma AI, Courtney Goffney. She’s Much Smarter Than Her Avatar.md","title":"Meet The Woman Behind Emma AI, Courtney Goffney. She’s Much Smarter Than Her Avatar.","tags":[],"size":326,"modifiedAt":"2026-12-05T09:19:28.102+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928075-UH Mānoa researchers use AI to measure the surface tension of droplets 100 times faster.md","title":"UH Mānoa researchers use AI to measure the surface tension of droplets 100 times faster","tags":[],"size":291,"modifiedAt":"2026-12-05T09:19:28.076+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928074-Aided by A.I., China Is Said to Have Hacked Several U.S. Agencies.md","title":"Aided by A.I., China Is Said to Have Hacked Several U.S. Agencies","tags":[],"size":263,"modifiedAt":"2026-12-05T09:19:28.075+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928073-First-ever fully AI movie hits theaters as Hollywood grapples with the technology's growing use.md","title":"First-ever fully AI movie hits theaters as Hollywood grapples with the technology's growing use","tags":[],"size":285,"modifiedAt":"2026-12-05T09:19:28.074+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928072-Anthropic investor calls for global AI regulations or risk extinction.md","title":"Anthropic investor calls for global AI regulations or risk extinction","tags":[],"size":221,"modifiedAt":"2026-12-05T09:19:28.074+00:00"},{"root":"doc","path":"report/ndvia/20261205-181928070-My open letter to Congress about AI Bill Gates.md","title":"My open letter to Congress about AI | Bill Gates","tags":[],"size":214,"modifiedAt":"2026-12-05T09:19:28.072+00:00"},{"root":"doc","path":"report/google-news/20261205-181516031-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:15:16.032+00:00"},{"root":"doc","path":"report/google-news/20261205-181516030-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:15:16.031+00:00"},{"root":"doc","path":"report/google-news/20261205-181516029-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:15:16.03+00:00"},{"root":"doc","path":"report/google-news/20261205-181516028-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:15:16.029+00:00"},{"root":"doc","path":"report/google-news/20261205-181516027-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:15:16.028+00:00"},{"root":"doc","path":"report/google-news/20261205-181516025-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:15:16.026+00:00"},{"root":"doc","path":"report/google-news/20261205-181516024-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:15:16.025+00:00"},{"root":"doc","path":"report/google-news/20261205-181516018-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:15:16.021+00:00"},{"root":"doc","path":"report/google-news/20261205-181516017-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:15:16.018+00:00"},{"root":"doc","path":"report/google-news/20261205-181516016-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:15:16.016+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045119-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:10:45.121+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045116-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:10:45.119+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045108-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:10:45.109+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045105-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:10:45.108+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045107-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:10:45.108+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045104-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:10:45.106+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045105-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:10:45.106+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045103-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:10:45.105+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045102-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:10:45.104+00:00"},{"root":"doc","path":"report/ndvia/20261205-181045101-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:10:45.103+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949364-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:09:49.366+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949357-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:09:49.359+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949356-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:09:49.358+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949354-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:09:49.357+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949351-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:09:49.355+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949350-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:09:49.352+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949349-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:09:49.351+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949350-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:09:49.351+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949348-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:09:49.349+00:00"},{"root":"doc","path":"report/ndvia/20261205-180949346-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:09:49.348+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730888-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:07:30.889+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730887-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:07:30.887+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730888-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:07:30.887+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730886-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:07:30.887+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730885-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:07:30.886+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730884-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:07:30.885+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730883-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:07:30.884+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730882-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:07:30.883+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730879-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:07:30.88+00:00"},{"root":"doc","path":"report/ndvia/20261205-180730878-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:07:30.879+00:00"},{"root":"doc","path":"report/google-news/20261205-180719438-Test Google News.md","title":"Test Google News","tags":[],"size":142,"modifiedAt":"2026-12-05T09:07:19.44+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618172-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:06:18.177+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618172-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:06:18.173+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618170-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:06:18.172+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618170-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:06:18.171+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618169-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:06:18.17+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618167-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:06:18.169+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618168-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:06:18.169+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618166-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:06:18.168+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618165-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:06:18.167+00:00"},{"root":"doc","path":"report/ndvia/20261205-180618164-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:06:18.166+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338473-LLM 추론 성능 엔지니어링 모범 사례.md","title":"LLM 추론 성능 엔지니어링: 모범 사례","tags":[],"size":878,"modifiedAt":"2026-12-05T09:03:38.474+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338471-LLM 기술 마스터하기 인퍼런스 최적화.md","title":"LLM 기술 마스터하기: 인퍼런스 최적화","tags":[],"size":957,"modifiedAt":"2026-12-05T09:03:38.472+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338468-Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해.md","title":"Evo 2와 함께 진화 전반에서 새로운 규모로 생명체의 생체 분자 언어 이해","tags":[],"size":1175,"modifiedAt":"2026-12-05T09:03:38.47+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338470-새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기.md","title":"새로운 NVIDIA Megatron-Core 기능으로 생성형 AI 모델을 더 효율적으로 훈련하기","tags":[],"size":1192,"modifiedAt":"2026-12-05T09:03:38.47+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338470-[AI 용어] LLM 라우터·LLM 오케스트레이션.md","title":"[AI 용어] LLM 라우터·LLM 오케스트레이션","tags":[],"size":821,"modifiedAt":"2026-12-05T09:03:38.47+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338467-Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련.md","title":"Tensor 병렬 처리 방식의 자율 주행 차량을 위한 인식 모델 훈련","tags":[],"size":1097,"modifiedAt":"2026-12-05T09:03:38.468+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338465-NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기.md","title":"NCCL Inspector로 AI 워크로드의 통신 성능 가시성 향상하기","tags":[],"size":1138,"modifiedAt":"2026-12-05T09:03:38.466+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338466-텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개.md","title":"텐센트, LLM에 '병렬 사고' 가르치는 강화 학습법 공개","tags":[],"size":780,"modifiedAt":"2026-12-05T09:03:38.466+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338464-Amazon EC2 G5G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기.md","title":"Amazon EC2 G5/G6 인스턴스에서 GPU Tensor Parallelism으로 비용 효과적으로 LLM 서빙하기","tags":[],"size":1147,"modifiedAt":"2026-12-05T09:03:38.464+00:00"},{"root":"doc","path":"report/ndvia/20261205-180338462-Qwen3.8-27B vLLM GPU 래더, 서빙 명령어, 솔직한 성능.md","title":"Qwen3.8-27B vLLM: GPU 래더, 서빙 명령어, 솔직한 성능","tags":[],"size":770,"modifiedAt":"2026-12-05T09:03:38.464+00:00"},{"root":"doc","path":"todo/weekly/2026-W49_주간리뷰.md","title":"2026-W49 주간 리뷰 (2026-12-05 기준)","tags":[],"size":5075,"modifiedAt":"2026-12-05T07:43:21.779+00:00"},{"root":"doc","path":"todo/daily/2026-12-05_전면웹개편_및_배포.md","title":"2026-12-05 일일 학습 기록 — 전면 웹 개편 및 Vercel 배포","tags":[],"size":2363,"modifiedAt":"2026-12-05T07:30:23.436+00:00"},{"root":"doc","path":"todo/06_기능_테스트_케이스_및_자동_검증_가이드.md","title":"🧪 기능 테스트 케이스 및 자동 검증 가이드 (v2)","tags":[],"size":5778,"modifiedAt":"2026-12-05T05:33:56.474+00:00"},{"root":"doc","path":"todo/05_기능_체크리스트_및_자동_검증_가이드.md","title":"기능 체크리스트 및 자동 검증 가이드","tags":[],"size":3042,"modifiedAt":"2026-12-05T05:33:09.563+00:00"},{"root":"doc","path":"todo/daily/2026-12-05_NVIDIA_LLM_웹서버_재구축.md","title":"일일 학습 기록 — 2026-12-05 (토요일)","tags":[],"size":2511,"modifiedAt":"2026-12-05T05:23:18.779+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115443-How Full-Stack NIM Optimizations Deliver 2.5x More Users on Nemotron 3 Ultra NVIDIA Technical Blog.md","title":"How Full-Stack NIM Optimizations Deliver 2.5x More Users on Nemotron 3 Ultra | NVIDIA Technical Blog","tags":[],"size":487,"modifiedAt":"2026-12-05T00:51:15.445+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115442-Fine-Tuning NVIDIA Nemotron to Know Local Rules, Not Just Local Languages NVIDIA Technical Blog.md","title":"Fine-Tuning NVIDIA Nemotron to Know Local Rules, Not Just Local Languages | NVIDIA Technical Blog","tags":[],"size":486,"modifiedAt":"2026-12-05T00:51:15.444+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115442-Benchmarking LLM Inference at Scale with AIPerf NVIDIA Technical Blog.md","title":"Benchmarking LLM Inference at Scale with AIPerf | NVIDIA Technical Blog","tags":[],"size":440,"modifiedAt":"2026-12-05T00:51:15.443+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115441-Simplifying Model Serving Across Multiple GPUs with NVIDIA TensorRT Multi-Device Integration in NVID.md","title":"Simplifying Model Serving Across Multiple GPUs with NVIDIA TensorRT Multi-Device Integration in NVIDIA Dynamo-Triton | NVIDIA Technical Blog","tags":[],"size":572,"modifiedAt":"2026-12-05T00:51:15.442+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115439-How to Optimize NVFP4 Attention on NVIDIA RTX Blackwell Through Register Recycling NVIDIA Technical.md","title":"How to Optimize NVFP4 Attention on NVIDIA RTX Blackwell Through Register Recycling | NVIDIA Technical Blog","tags":[],"size":504,"modifiedAt":"2026-12-05T00:51:15.441+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115440-When One GPU Isn’t Enough Serving GLM-5.3 Across Two NVIDIA DGX Stations with vLLM NVIDIA Technical.md","title":"When One GPU Isn’t Enough: Serving GLM-5.3 Across Two NVIDIA DGX Stations with vLLM | NVIDIA Technical Blog","tags":[],"size":503,"modifiedAt":"2026-12-05T00:51:15.441+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115438-Post-Training NVIDIA Nemotron to Increase Accuracy in Your Scientific Domain NVIDIA Technical Blog.md","title":"Post-Training NVIDIA Nemotron to Increase Accuracy in Your Scientific Domain | NVIDIA Technical Blog","tags":[],"size":494,"modifiedAt":"2026-12-05T00:51:15.44+00:00"},{"root":"doc","path":"report/ndvia/20261205-095115437-How NVIDIA NIM Tuning Delivers 2x Throughput for Open Models NVIDIA Technical Blog.md","title":"How NVIDIA NIM Tuning Delivers 2x Throughput for Open Models | NVIDIA Technical Blog","tags":[],"size":454,"modifiedAt":"2026-12-05T00:51:15.439+00:00"},{"root":"doc","path":"todo/daily/2026-11-29_전체_작업_요약.md","title":"일일 학습 기록 — 2026-11-29 (토요일)","tags":[],"size":4084,"modifiedAt":"2026-11-29T10:01:41.201+00:00"},{"root":"doc","path":"todo/04_학습_로드맵_및_진행현황.md","title":"학습 로드맵 및 진행 현황","tags":[],"size":1628,"modifiedAt":"2026-11-29T09:58:25.388+00:00"},{"root":"doc","path":"todo/03_월간_회고_템플릿.md","title":"월간 회고 템플릿","tags":[],"size":1253,"modifiedAt":"2026-11-29T09:58:19.582+00:00"},{"root":"doc","path":"todo/02_주간_리뷰_템플릿.md","title":"주간 리뷰 템플릿","tags":[],"size":1197,"modifiedAt":"2026-11-29T09:58:14.561+00:00"},{"root":"doc","path":"todo/01_일일_학습기록_템플릿.md","title":"일일 학습 기록 템플릿","tags":[],"size":1070,"modifiedAt":"2026-11-29T09:58:10.16+00:00"},{"root":"doc","path":"todo/00_프로젝트_관리_개요.md","title":"프로젝트 관리 체계 — 일일·주간·월간 기록 가이드","tags":[],"size":1634,"modifiedAt":"2026-11-29T09:58:05.397+00:00"},{"root":"doc","path":"index.md","title":"개발 가이드 문서 목차","tags":[],"size":1071,"modifiedAt":"2026-11-29T05:58:31.553+00:00"},{"root":"doc","path":"kilo_cloud_연동_가이드.md","title":"Kilo Cloud 연동 가이드","tags":[],"size":5620,"modifiedAt":"2026-11-29T05:58:15.528+00:00"},{"root":"doc","path":"00_무료_배포_플랫폼_전체_비교.md","title":"무료 웹 배포 플랫폼 전체 비교 및 기능 분석","tags":[],"size":3923,"modifiedAt":"2026-11-29T04:43:44.206+00:00"},{"root":"doc","path":"bonuschip/06_deployment_record.md","title":"bonuschip.app 배포 기록","tags":[],"size":1082,"modifiedAt":"2026-11-29T04:41:21.118+00:00"},{"root":"doc","path":"bonuschip/05_implementation_plan.md","title":"bonuschip.app 기반 구현 계획서","tags":[],"size":3484,"modifiedAt":"2026-11-29T04:41:15.921+00:00"},{"root":"doc","path":"bonuschip/04_tech_stack.md","title":"bonuschip.app 기술 스택 분석","tags":[],"size":4780,"modifiedAt":"2026-11-29T04:41:02.455+00:00"},{"root":"doc","path":"bonuschip/03_ui_design_analysis.md","title":"bonuschip.app UI/UX 디자인 분석","tags":[],"size":2724,"modifiedAt":"2026-11-29T04:40:49.226+00:00"},{"root":"doc","path":"bonuschip/02_feature_analysis.md","title":"bonuschip.app 기능별 상세 분석","tags":[],"size":6273,"modifiedAt":"2026-11-29T04:40:38.369+00:00"},{"root":"doc","path":"03_netlify_deploy_guide/04_확인_및_도메인.md","title":"04. 확인 및 커스텀 도메인 연결","tags":[],"size":900,"modifiedAt":"2026-11-29T04:40:36.072+00:00"},{"root":"doc","path":"03_netlify_deploy_guide/03_빌드_배포_설정.md","title":"03. 빌드 및 배포 설정 — 자동 배포 확인","tags":[],"size":843,"modifiedAt":"2026-11-29T04:40:33.454+00:00"},{"root":"doc","path":"03_netlify_deploy_guide/02_github_연동.md","title":"02. GitHub 연동 — Netlify에 저장소 연결","tags":[],"size":725,"modifiedAt":"2026-11-29T04:40:30.666+00:00"},{"root":"doc","path":"03_netlify_deploy_guide/01_프로젝트_생성.md","title":"01. 프로젝트 생성 — 새로 시작하는 경우","tags":[],"size":1252,"modifiedAt":"2026-11-29T04:40:28.756+00:00"},{"root":"doc","path":"03_netlify_deploy_guide/00_준비_단계.md","title":"00. 준비 단계 — Netlify 배포 전 확인사항","tags":[],"size":790,"modifiedAt":"2026-11-29T04:40:25.812+00:00"},{"root":"doc","path":"bonuschip/01_site_overview.md","title":"bonuschip.app 사이트 분석 개요","tags":[],"size":1429,"modifiedAt":"2026-11-29T04:40:03.515+00:00"},{"root":"doc","path":"rea/06_Orca_실습기록.md","title":"Orca 설치본 REA 실습 기록","tags":[],"size":4227,"modifiedAt":"2026-11-29T02:26:17.185+00:00"},{"root":"doc","path":"rea/05_Evidence와_검증.md","title":"Evidence 기록과 검증","tags":[],"size":1913,"modifiedAt":"2026-11-29T02:26:17.096+00:00"},{"root":"doc","path":"rea/04_Native와_패키지.md","title":"Native와 패키지 분석","tags":[],"size":1777,"modifiedAt":"2026-11-29T02:26:17.001+00:00"},{"root":"doc","path":"rea/03_Electron과_JavaScript.md","title":"Electron과 JavaScript 분석","tags":[],"size":2479,"modifiedAt":"2026-11-29T02:26:16.899+00:00"},{"root":"doc","path":"rea/02_대상_선택과_분석.md","title":"대상 선택과 분석 라우팅","tags":[],"size":1844,"modifiedAt":"2026-11-29T02:26:16.778+00:00"},{"root":"doc","path":"rea/01_설치와_진단.md","title":"REA 설치와 진단","tags":[],"size":440,"modifiedAt":"2026-11-29T02:25:19.029+00:00"},{"root":"doc","path":"rea/README.md","title":"REA 분석 가이드","tags":[],"size":1568,"modifiedAt":"2026-11-29T02:25:18.897+00:00"},{"root":"doc","path":"02_vercel_deploy_guide.md","title":"Vercel 배포 가이드 및 조사 자료","tags":[],"size":2641,"modifiedAt":"2026-11-21T15:36:18.968+00:00"},{"root":"doc","path":"01_기본_사용_가이드.md","title":"Git 사용 가이드 (01)","tags":[],"size":3926,"modifiedAt":"2026-11-21T15:01:29.838+00:00"},{"root":"study","path":"README.md","title":"학습 자료 목차 (study/)","tags":["학습","목차","전체"],"size":2923,"modifiedAt":"2026-12-05T17:53:08.592+00:00"},{"root":"study","path":"13_실제_화면_검증_원칙과_디버깅_사례.md","title":"13. 실제 화면 검증 원칙과 디버깅 사례","tags":[],"size":3857,"modifiedAt":"2026-12-05T17:46:16.576+00:00"},{"root":"study","path":"app-build-deploy/06_체크리스트와_교훈.md","title":"06. 체크리스트와 교훈 — 다음 프로젝트용","tags":[],"size":2719,"modifiedAt":"2026-12-05T17:21:15.22+00:00"},{"root":"study","path":"app-build-deploy/05_ego-browser_자동화.md","title":"05. ego-browser 브라우저 자동화","tags":[],"size":3615,"modifiedAt":"2026-12-05T17:20:47.482+00:00"},{"root":"study","path":"app-build-deploy/04_CI_디버깅_타임라인.md","title":"04. GitHub Actions CI 디버깅 타임라인 — 7회 실패와 성공","tags":[],"size":4483,"modifiedAt":"2026-12-05T17:20:23.558+00:00"},{"root":"study","path":"app-build-deploy/03_Tauri2_안드로이드.md","title":"03. Tauri 2 + Rust 안드로이드 앱 구조","tags":[],"size":4402,"modifiedAt":"2026-12-05T17:19:50.749+00:00"},{"root":"study","path":"app-build-deploy/02_배포와_CI_인프라.md","title":"02. 배포와 CI 인프라 — Vercel 설정과 GitHub Actions","tags":[],"size":3647,"modifiedAt":"2026-12-05T17:19:22.612+00:00"},{"root":"study","path":"app-build-deploy/01_웹앱_전면개편.md","title":"01. 웹앱 전면개편 — 구조 분석부터 14개 기능 재구축까지","tags":[],"size":4006,"modifiedAt":"2026-12-05T17:18:54.475+00:00"},{"root":"study","path":"app-build-deploy/index.md","title":"앱 빌드·배포 실전 기록 (app-build-deploy/)","tags":[],"size":1816,"modifiedAt":"2026-12-05T17:17:50.298+00:00"},{"root":"study","path":"12_전체_아키텍처_요약.md","title":"12. 전체 아키텍처 및 연동 요약","tags":[],"size":5085,"modifiedAt":"2026-12-05T17:17:34.63+00:00"},{"root":"study","path":"11_vercel_배포_환경변수_가이드.md","title":"11. Vercel 배포 + 환경변수 가이드","tags":[],"size":3498,"modifiedAt":"2026-12-05T17:17:15.95+00:00"},{"root":"study","path":"10_supabase_데이터베이스_RLS_가이드.md","title":"10. Supabase 데이터베이스 + RLS 가이드","tags":[],"size":4178,"modifiedAt":"2026-12-05T17:17:03.498+00:00"},{"root":"study","path":"09_supabase_인증_가이드.md","title":"09. Supabase 인증(로그인) 가이드","tags":[],"size":2873,"modifiedAt":"2026-12-05T17:15:32.694+00:00"},{"root":"study","path":"serpapi-news-integration/01_설계.md","title":"SerpApi Google News API 연동 설계 문서","tags":[],"size":5975,"modifiedAt":"2026-12-05T09:20:06.481+00:00"},{"root":"study","path":"mcp/21st-mcp.md","title":"21st.dev MCP — 분석 및 실습 가이드","tags":["MCP","서버","컴포넌트"],"size":9443,"modifiedAt":"2026-11-29T17:20:56.101+00:00"},{"root":"study","path":"automation/connect_other_agents.md","title":"Connect Other Coding Agents 분석 및 가이드","tags":["자동화","에이전트","연동"],"size":3239,"modifiedAt":"2026-11-29T17:20:54.435+00:00"},{"root":"study","path":"automation/orca-bot.md","title":"Orca Bot — 분석 및 실습 가이드","tags":["자동화","Orca","에이전트","Slack"],"size":15386,"modifiedAt":"2026-11-29T17:20:53.505+00:00"},{"root":"study","path":"analysis/overview.md","title":"OpenRouter 서비스 순위 분석 (이미지 기반)","tags":["분석","OpenRouter","순위"],"size":3305,"modifiedAt":"2026-11-29T17:20:52.841+00:00"},{"root":"study","path":"ai-models/freellmapi.md","title":"FreeLLAMAPI (freellmapi.co) — 분석 및 실습 가이드","tags":["AI","모델","LLM","API","무료"],"size":10843,"modifiedAt":"2026-11-29T17:20:52.264+00:00"},{"root":"study","path":"ai-models/elephant-goldfish.md","title":"Elephant-Goldfish Model (egm.dev) — 분석 및 실습 가이드","tags":["AI","모델","EGM","설계"],"size":12191,"modifiedAt":"2026-11-29T17:20:51.516+00:00"},{"root":"study","path":"ai-claude/claude-mem.md","title":"Claude-Mem (cmem.ai) — 분석 및 실습 가이드","tags":["AI","Claude","메모리"],"size":8782,"modifiedAt":"2026-11-29T17:20:50.823+00:00"},{"root":"study","path":"ai-claude/claude-code-setup.md","title":"Claude Code Setup — 분석 및 실습 가이드","tags":["AI","Claude","설정","MCP"],"size":10159,"modifiedAt":"2026-11-29T17:20:49.701+00:00"},{"root":"open_router","path":"__kilo_test__ (복사).md","title":"테스트 문서","tags":["샘플태그"],"size":22,"modifiedAt":"2026-11-22T00:49:28.952+00:00"},{"root":"open_router","path":"index.md","title":"OpenRouter 관련 문서 목차","tags":[],"size":223,"modifiedAt":"2026-11-21T15:17:28.259+00:00"},{"root":"open_router","path":"02_aistudiokey.md","title":"02_aistudiokey","tags":[],"size":97,"modifiedAt":"2026-11-21T14:59:22.521+00:00"},{"root":"open_router","path":"01_apikey.md","title":"01_apikey","tags":[],"size":490,"modifiedAt":"2026-11-21T14:59:22.026+00:00"}]};


let currentRoot = 'doc';
let currentDir = '';
let items = [];
let sortBy = 'name';
let sortDir = 'asc';
let viewMode = 'list';
let tagFilter = null;
let statusFilter = 'all';
let darkMode = false;
let currentFile = null;
let searchDebounce = null;
let currentSearchQuery = '';

let completed = loadJson(LS_COMPLETED, {});
let memos = loadJson(LS_MEMO, {});
let dark = loadJson(LS_DARK, null);
let tags = loadJson(LS_TAGS, {});
let recent = loadJson(LS_RECENT, []);
let checklist = loadJson(LS_CHECKLIST, {});

console.log('[workspace] 초기화 완료', { currentRoot });

function loadJson(key, def) {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? def : JSON.parse(raw);
  } catch (e) {
    return def;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    /* ignore */
  }
}

function showToast(message, type = 'info', duration = 3000) {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.setAttribute('role', 'status');
  toast.setAttribute('aria-live', 'polite');
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 200);
  }, duration);
  return toast;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function highlightSearchTerms(text, query) {
  if (!query || !text) return escapeHtml(text);
  const escaped = escapeHtml(text);
  const terms = query.trim().split(/\s+/).filter(t => t.length > 0);
  if (terms.length === 0) return escaped;
  const regex = new RegExp('(' + terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'gi');
  return escaped.replace(regex, '<mark class="search-highlight">$1</mark>');
}

function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function summaryFromContent(content, maxChars = 180) {
  if (!content) return '';
  const text = content
    .replace(/#{1,6}\s+/g, '')
    .replace(/\[\]\(.*?\)/g, '')
    .replace(/[`*_~]/g, '')
    .trim();
  return text.length > maxChars ? text.slice(0, maxChars).trim() + '…' : text;
}

function getStatus(path) {
  if (completed[path]) return 'completed';
  if (memos[path]) return 'in-progress';
  return 'not-started';
}

function getStatusLabel(status) {
  const labels = {
    'not-started': '미학습',
    'in-progress': '학습 중',
    completed: '완료',
  };
  return labels[status] || '미학습';
}

function getChecklistKey(root, path) {
  return `${root}|${path}`;
}

function getSavedChecklist(key) {
  return checklist[key] || {};
}

function saveChecklist(key, value) {
  checklist[key] = value;
  saveJson(LS_CHECKLIST, checklist);
}

const navTree = document.getElementById('navTree');
const tagList = document.getElementById('tagList');
const recentList = document.getElementById('recentList');
const docsGrid = document.getElementById('docsGrid');
const emptyState = document.getElementById('emptyState');
const errorState = document.getElementById('errorState');
const errorRetryBtn = document.getElementById('errorRetryBtn');
const docsTitle = document.getElementById('docsTitle');
const docCountNum = document.getElementById('docCountNum');
const completedCountNum = document.getElementById('completedCountNum');
const overallProgress = document.getElementById('overallProgress');
const overallProgressFill = document.getElementById('overallProgressFill');
const doneCount = document.getElementById('doneCount');
const totalCount = document.getElementById('totalCount');
const statusFilterEl = document.getElementById('statusFilter');
const sortSelect = document.getElementById('sortSelect');
const readerView = document.getElementById('readerView');
const docsView = document.getElementById('docsView');
const readerBack = document.getElementById('readerBack');
const readerTitle = document.getElementById('readerTitle');
const readerStatusBadge = document.getElementById('readerStatusBadge');
const readerDate = document.getElementById('readerDate');
const readerToggleComplete = document.getElementById('readerToggleComplete');
const readerContent = document.getElementById('readerContent');
const readerToc = document.getElementById('readerToc');
const tocList = document.getElementById('tocList');
const tocToggle = document.getElementById('tocToggle');

function setTocCollapsed(collapsed) {
  if (!tocToggle) return;
  tocList.hidden = collapsed;
  tocToggle.setAttribute('aria-expanded', String(!collapsed));
  tocToggle.textContent = collapsed ? '목차 펼치기' : '목차 접기';
}

tocToggle?.addEventListener('click', () => setTocCollapsed(!tocList.hidden));
const memoTextarea = document.getElementById('memoTextarea');
const memoSave = document.getElementById('memoSave');
const memoClear = document.getElementById('memoClear');
const memoStatus = document.getElementById('memoStatus');
const themeToggleBtn = document.getElementById('themeToggle');
const shortcutModal = document.getElementById('shortcutModal');
const searchInput = document.getElementById('searchInput');
const searchClear = document.getElementById('searchClear');
const copyDocumentBtn = document.getElementById('copyDocument');

function setDarkMode(on) {
  darkMode = on;
  document.documentElement.dataset.tone = darkMode ? 'dark' : '';
  saveJson(LS_DARK, darkMode);
  const symbol = themeToggleBtn?.querySelector('.theme-symbol');
  if (symbol) symbol.style.color = darkMode ? '#fff' : '#000';
  if (themeToggleBtn) {
    themeToggleBtn.setAttribute('aria-pressed', darkMode ? 'true' : 'false');
    themeToggleBtn.setAttribute('aria-label', darkMode ? '라이트 모드로 전환' : '다크 모드로 전환');
    const iconText = themeToggleBtn.querySelector('.theme-icon');
    if (iconText) iconText.textContent = darkMode ? '다크' : '라이트';
  }
}

themeToggleBtn?.addEventListener('click', () => setDarkMode(!darkMode));

async function fetchJson(url) {
  const res = await fetch(`${BASE}${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function safeFileName(path) {
  return path.replace(/\//g, '__');
}

function calculateProgress(items) {
  const total = items.length;
  let done = 0;
  items.forEach((item) => {
    if (completed[item.path]) done++;
  });
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  return { total, done, percent };
}

function renderProgressBar() {
  const { total, done, percent } = calculateProgress(items);
  totalCount.textContent = total;
  doneCount.textContent = done;
  completedCountNum.textContent = done;
  overallProgress.textContent = percent + '%';
  if (overallProgressFill) overallProgressFill.value = percent;
}

function renderNavTree() {
  navTree.innerHTML = '';
  ROOTS.forEach((root) => {
    const isActive = currentRoot === root.key;
    const rootItems = items.filter((i) => i.root === root.key);
    const { total, done, percent } = calculateProgress(rootItems);
    const item = document.createElement('button');
    item.className = `nav-item ${isActive ? 'active' : ''}`;
    item.setAttribute('type', 'button');
    item.dataset.root = root.key;
    item.dataset.dir = '';
    if (isActive) item.setAttribute('aria-current', 'page');
    else item.removeAttribute('aria-current');
    item.innerHTML = `
      <span class="nav-icon" aria-hidden="true"></span>
      <span class="nav-label">${escapeHtml(root.label)}</span>
      <span class="nav-count">${done}/${total}</span>
      <span class="nav-progress">${percent}%</span>
    `;
    item.addEventListener('click', () => {
      if (!readerView.hidden) closeReader(true);
      loadDocuments(root.key, '');
    });
    navTree.appendChild(item);
  });
  renderProgressBar();
}

function renderTags() {
  const counts = new Map();
  items.forEach((item) => {
    (Array.isArray(item.tags) ? item.tags : []).forEach((t) => {
      counts.set(t, (counts.get(t) || 0) + 1);
    });
  });
  const sorted = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'ko'))
    .slice(0, 8);

  tagList.innerHTML = '';
  if (!sorted.length) {
    const empty = document.createElement('p');
    empty.className = 'rail-empty';
    empty.textContent = '태그가 없습니다.';
    tagList.appendChild(empty);
    return;
  }

  sorted.forEach(([tag, count]) => {
    const el = document.createElement('button');
    const isActive = tagFilter === tag;
    el.className = `tag-item ${isActive ? 'active' : ''}`;
    el.type = 'button';
    el.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    el.innerHTML = `
      <span class="tag-dot" style="background:hsl(var(--color-accent))"></span>
      <span>#${escapeHtml(tag)}</span>
      <span style="font-size:0.7rem;color:hsl(var(--color-text-muted));margin-left:auto">${count}</span>
    `;
    el.addEventListener('click', () => {
      if (!readerView.hidden) closeReader(true);
      tagFilter = tagFilter === tag ? null : tag;
      loadDocuments(currentRoot, currentDir, tagFilter);
    });
    tagList.appendChild(el);
  });
}

function renderRecent() {
  recentList.innerHTML = '';
  const recentItems = recent.slice(0, 5);
  
  if (recentItems.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'rail-empty';
    empty.textContent = '아직 읽은 문서가 없습니다.';
    recentList.appendChild(empty);
    return;
  }
  
  recentItems.forEach((item) => {
    const el = document.createElement('button');
    el.className = 'recent-item';
    el.type = 'button';
    el.innerHTML = `
      <span class="tag-dot" style="background:hsl(var(--color-text-muted))"></span>
      <span>${escapeHtml(item.name)}</span>
    `;
    const itemPath = item.file || item.path;
    el.addEventListener('click', () => {
      loadDocuments(item.root, itemPath.replace(/\/[^/]*$/, ''));
      openDocument(item.root, itemPath);
    });
    recentList.appendChild(el);
  });
}

function addRecent(item) {
  recent = recent.filter((r) => (r.file || r.path) !== (item.file || item.path));
  recent.unshift(item);
  recent = recent.slice(0, RECENT_LIMIT);
  saveJson(LS_RECENT, recent);
  renderRecent();
}

let filteredSortedItems = [];

function renderDocuments(reset = true) {
  if (reset) {
    docsGrid.innerHTML = '';
    displayedCount = 0;
    emptyState.hidden = true;
    errorState.hidden = true;

    // 빈 상태 텍스트 원복
    emptyState.querySelector('.empty-title').textContent = '표시할 학습 노트가 없습니다.';
    emptyState.querySelector('.empty-desc').textContent = '검색어나 필터를 바꾸어 보세요. 새로운 마크다운 노트도 이곳에서 만날 수 있습니다.';

    filteredSortedItems = items.filter((item) => {
      if (item.type !== 'file' || !item.extension || !item.extension.toLowerCase().includes('.md')) return false;
      if (tagFilter) {
        const itemTags = Array.isArray(item.tags) ? item.tags : [];
        if (!itemTags.includes(tagFilter)) return false;
      }
      if (statusFilter !== 'all' && getStatus(item.path) !== statusFilter) return false;
      if (currentSearchQuery) {
        const haystack = [item.title, item.name, item.content, ...(Array.isArray(item.tags) ? item.tags : [])]
          .filter(Boolean).join('\n').toLocaleLowerCase('ko');
        const terms = currentSearchQuery.toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
        if (!terms.every(term => haystack.includes(term))) return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === 'name') {
        return sortDir === 'asc'
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
      // "최신 순" 라벨에 맞춰 항상 최신 문서가 먼저 오도록 정렬
      return new Date(b.modifiedAt || 0) - new Date(a.modifiedAt || 0);
    });
  }

  if (filteredSortedItems.length === 0) {
    emptyState.hidden = false;
    errorState.hidden = true;
    docCountNum.textContent = '0';
    removeLoadMoreButton();
    return;
  }

  errorState.hidden = true;

  removeLoadMoreButton();

  const start = displayedCount;
  const end = Math.min(displayedCount + PAGE_SIZE, filteredSortedItems.length);

  for (let i = start; i < end; i++) {
    const item = filteredSortedItems[i];
    const status = getStatus(item.path);
    const statusClass = `status-${status}`;
    const statusLabel = getStatusLabel(status);
    const tagsHtml = (Array.isArray(item.tags) ? item.tags : []).map(t => `<span class="doc-tag">#${escapeHtml(t)}</span>`).join(' ');
    const highlightedTitle = highlightSearchTerms(item.name, currentSearchQuery);
    const highlightedSummary = highlightSearchTerms(summaryFromContent(item.content || item.summary || ''), currentSearchQuery);
    const href = `?root=${encodeURIComponent(item.root)}&file=${encodeURIComponent(item.path)}`;

    const card = document.createElement('a');
    card.className = 'doc-card';
    card.href = href;
    card.setAttribute('aria-label', escapeHtml(item.name));
    card.innerHTML = `
      <div class="doc-card-meta">
        ${tagsHtml ? `<div>${tagsHtml}</div>` : ''}
        <span class="doc-date">${formatDate(item.modifiedAt)}</span>
      </div>
      <h3 class="doc-title">${highlightedTitle}</h3>
      <p class="doc-summary">${highlightedSummary}</p>
      <div class="doc-footer">
        <span class="doc-root">${item.root}</span>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>
    `;
    card.addEventListener('click', (e) => {
      e.preventDefault();
      openDocument(item.root, item.path);
    });
    docsGrid.appendChild(card);
  }

  displayedCount = end;
  docCountNum.textContent = filteredSortedItems.length;

  if (displayedCount < filteredSortedItems.length) {
    addLoadMoreButton();
  }
}

function addLoadMoreButton() {
  const existing = docsGrid.querySelector('.load-more-btn');
  if (existing) existing.remove();

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'load-more-btn';
  btn.textContent = `더 보기 (${filteredSortedItems.length - displayedCount}개 남음)`;
  btn.setAttribute('aria-label', `남은 ${filteredSortedItems.length - displayedCount}개 문서 불러오기`);
  btn.addEventListener('click', () => renderDocuments(false));
  docsGrid.appendChild(btn);
}

function removeLoadMoreButton() {
  const existing = docsGrid.querySelector('.load-more-btn');
  if (existing) existing.remove();
}

async function loadDocuments(root, dir, tag) {
  currentRoot = root;
  currentDir = dir;
  tagFilter = tag || null;
  displayedCount = 0;
  
  // 로딩 스켈레톤 표시
  docsGrid.innerHTML = '';
  for (let i = 0; i < 4; i++) {
    const skeleton = document.createElement('article');
    skeleton.className = 'doc-card skeleton';
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.innerHTML = `
      <div class="doc-card-meta">
        <div class="skeleton skeleton-text" style="width: 40%"></div>
      </div>
      <div class="skeleton skeleton-title"></div>
      <div class="skeleton skeleton-summary"></div>
      <div class="skeleton skeleton-summary" style="width: 60%"></div>
      <div class="doc-footer">
        <div class="skeleton" style="width: 80px; height: 18px"></div>
        <div class="skeleton" style="width: 70px; height: 22px"></div>
      </div>
    `;
    docsGrid.appendChild(skeleton);
  }
  emptyState.hidden = true;
  errorState.hidden = true;
  docCountNum.textContent = '…';

  try {
    const data = await fetchJson(`/api/documents.js?root=${encodeURIComponent(root)}`);
    items = data.items || [];
    renderDocuments();
    renderTags();
    renderProgressBar();
    docsTitle.textContent = ROOT_LABELS[root] || root;
  } catch (e) {
    console.error('[workspace] 문서 로드 실패', e);
    docsGrid.innerHTML = '';
    showErrorState('문서를 불러오지 못했습니다.', '잠시 후 다시 시도해 주세요.');
  }
}

function showErrorState(title, desc) {
  emptyState.hidden = true;
  errorState.hidden = false;
  document.getElementById('errorTitle').textContent = title;
  document.getElementById('errorDesc').textContent = desc;
  errorRetryBtn.onclick = () => loadDocuments(currentRoot, currentDir, tagFilter);
}

async function openDocument(root, file, pushHistory = true) {
  currentFile = { root, file };
  const key = `${root}|${file}`;
  document.body.dataset.mode = 'reader';

  // 즉시 리더 뷰로 전환 + 스켈레톤 표시
  docsView.hidden = true;
  docsView.setAttribute('aria-hidden', 'true');
  readerView.hidden = false;
  readerView.setAttribute('aria-hidden', 'false');

  readerTitle.textContent = String(file).split('/').pop().replace(/\.md$/i, '');
  readerTitle.setAttribute('tabindex', '-1');
  readerTitle.focus();
  readerStatusBadge.textContent = getStatusLabel(getStatus(key));
  readerStatusBadge.className = `status-badge status-${getStatus(key)}`;
  readerDate.textContent = '';
  readerToggleComplete.setAttribute('aria-pressed', completed[key] ? 'true' : 'false');
  readerToggleComplete.classList.toggle('completed', completed[key]);

  // 리더 본문 스켈레톤
  readerContent.innerHTML = `
    <div class="reader-skeleton" aria-hidden="true">
      <div class="skeleton skeleton-title" style="width: 60%"></div>
      <div class="skeleton skeleton-text" style="width: 80%"></div>
      <div class="skeleton skeleton-text" style="width: 100%"></div>
      <div class="skeleton skeleton-text" style="width: 70%"></div>
      <div class="skeleton skeleton-text" style="width: 90%"></div>
      <div class="skeleton skeleton-text" style="width: 50%"></div>
    </div>
  `;

  resetToc();
  memoTextarea.value = memos[key] || '';
  memoStatus.textContent = '';

  if (pushHistory) history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);

  try {
    const data = await fetchJson(`/api/view.js?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);

    const status = getStatus(key);
    readerTitle.textContent = String(data.name || file).replace(/\.md$/i, '');
    readerStatusBadge.textContent = getStatusLabel(status);
    readerStatusBadge.className = `status-badge status-${status}`;
    readerDate.textContent = formatDate(data.modifiedAt);

    if (typeof marked !== 'undefined' && typeof DOMPurify !== 'undefined') {
      readerContent.innerHTML = DOMPurify.sanitize(marked.parse(data.content, { gfm: true }));
    } else if (typeof marked !== 'undefined') {
      const html = marked.parse(data.content, { gfm: true });
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = html;
      readerContent.textContent = tempDiv.textContent;
    } else {
      readerContent.textContent = data.content;
    }

    setupCodeCopy();
    generateToc();
    setTocCollapsed(window.matchMedia('(max-width: 768px)').matches);
    rewriteContentLinks(root, file);

    const checklistKey = getChecklistKey(root, file);
    const saved = getSavedChecklist(checklistKey);
    readerContent.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.disabled = false;
      const label = cb.closest('label') || cb.parentElement;
      const text = label?.textContent?.trim() || '';
      if (saved[text]) cb.checked = true;
      cb.addEventListener('change', () => {
        saved[text] = cb.checked;
        saveChecklist(checklistKey, saved);
      });
    });

    addRecent({ root, file, name: data.name });
  } catch (e) {
    console.error('[workspace] 문서 열기 실패', e);
    showToast('문서를 불러오지 못했습니다.', 'error');
    docsView.hidden = true;
    docsView.setAttribute('aria-hidden', 'true');
    readerView.hidden = false;
    readerView.setAttribute('aria-hidden', 'false');
    readerTitle.textContent = file;
    readerTitle.setAttribute('tabindex', '-1');
    readerTitle.focus();
    readerStatusBadge.textContent = '오류';
    readerStatusBadge.className = 'status-badge status-not-started';
    readerDate.textContent = '';
    readerToggleComplete.setAttribute('aria-pressed', 'false');
    readerToggleComplete.classList.remove('completed');
    readerContent.innerHTML = `
      <div class="reader-error" style="text-align:center;padding:48px 24px;color:var(--danger);">
        <p style="margin:0 0 12px;font-size:16px;font-weight:600;">문서를 불러오지 못했습니다.</p>
        <p style="margin:0 0 16px;color:var(--muted);">네트워크 오류 또는 파일이 존재하지 않습니다.</p>
        <button type="button" class="retry-btn" style="min-height:36px;padding:8px 16px;border:1px solid var(--danger);border-radius:4px;background:transparent;color:var(--danger);font:inherit;cursor:pointer;" onclick="openDocument('${root}', '${file}')">다시 시도</button>
      </div>
    `;
    generateToc();
    memoTextarea.value = '';
    memoStatus.textContent = '';
    if (pushHistory) history.pushState({ root, file }, '', `?root=${encodeURIComponent(root)}&file=${encodeURIComponent(file)}`);
  }
}

let tocObserver = null;

function resetToc() {
  if (tocObserver) {
    tocObserver.disconnect();
    tocObserver = null;
  }
  tocList.innerHTML = '';
}

function generateToc() {
  resetToc();
  const headings = readerContent.querySelectorAll('h1, h2, h3, h4, h5, h6');
  if (!headings.length) {
    const empty = document.createElement('li');
    empty.className = 'toc-empty';
    empty.textContent = '이 문서에는 목차가 없습니다.';
    tocList.appendChild(empty);
    return;
  }
  const tocItems = [];

  headings.forEach((h, idx) => {
    if (!h.id) h.id = `heading-${idx}`;
    const li = document.createElement('li');
    li.className = `toc-item level-${h.tagName.slice(1)}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-link';
    btn.textContent = h.textContent;
    btn.setAttribute('aria-label', `${h.textContent} 섹션으로 이동`);
    btn.addEventListener('click', () => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      h.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
      tocItems.forEach(item => item.li.classList.toggle('active', item.heading === h));
    });

    li.appendChild(btn);
    tocList.appendChild(li);
    tocItems.push({ heading: h, button: btn, li });
  });

  // 키보드 내비게이션 (위/아래 화살표) — onkeydown 할당으로 중복 리스너 방지
  tocList.onkeydown = (e) => {
    const focusableButtons = tocList.querySelectorAll('.toc-link');
    const currentIndex = Array.from(focusableButtons).findIndex(btn => btn === document.activeElement);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    if (e.key === 'ArrowDown') {
      nextIndex = Math.min(currentIndex + 1, focusableButtons.length - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowUp') {
      nextIndex = Math.max(currentIndex - 1, 0);
      e.preventDefault();
    } else if (e.key === 'Home') {
      nextIndex = 0;
      e.preventDefault();
    } else if (e.key === 'End') {
      nextIndex = focusableButtons.length - 1;
      e.preventDefault();
    } else {
      return;
    }

    focusableButtons[nextIndex].focus();
  };

  // 현재 읽는 섹션 감지 → TOC active 갱신 (뷰포트 기준: 데스크톱 내부 스크롤·
  // 태블릿 reader-body 스크롤·모바일 페이지 스크롤 모두에서 동작)
  const visible = new Set();
  tocObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    });
    if (!visible.size) return;
    const first = tocItems.find(item => visible.has(item.heading));
    if (!first) return;
    tocItems.forEach(item => item.li.classList.toggle('active', item === first));
  }, { root: null, rootMargin: '0px 0px -70% 0px', threshold: 0 });

  tocItems.forEach(item => tocObserver.observe(item.heading));
}

const VIEWER_ROOTS = new Set(['doc', 'study', 'open_router']);

// 문서 본문 안의 상대 링크를 실제 동작하는 URL로 변환한다.
// - 알려진 루트의 .md → 뷰어 딥링크 (?root=…&file=…)
// - practice/… → 정적 실습 페이지 경로
function rewriteContentLinks(root, file) {
  const baseSegments = [root, ...(file.includes('/') ? file.split('/').slice(0, -1) : [])];
  readerContent.querySelectorAll('a[href]').forEach((a) => {
    const raw = a.getAttribute('href');
    if (!raw || /^(https?:|mailto:|tel:|javascript:|data:|#|\/)/i.test(raw)) return;
    let pathPart = raw.split('#')[0];
    if (!pathPart) return;
    // 마크다운에 퍼센트 인코딩된 한글 파일명이 흔하므로 먼저 디코딩 (이중 인코딩 방지)
    try { pathPart = decodeURIComponent(pathPart); } catch (e) { /* 원문 유지 */ }
    const segments = [...baseSegments];
    pathPart.split('/').forEach((seg) => {
      if (seg === '..') segments.pop();
      else if (seg !== '.' && seg !== '') segments.push(seg);
    });
    const [head, ...rest] = segments;
    if (/\.md$/i.test(pathPart) && VIEWER_ROOTS.has(head)) {
      const targetFile = rest.join('/');
      a.href = `?root=${encodeURIComponent(head)}&file=${encodeURIComponent(targetFile)}`;
      a.title = `${head} · ${targetFile}`;
      a.addEventListener('click', (e) => {
        e.preventDefault();
        loadDocuments(head, '');
        openDocument(head, targetFile);
      });
    } else if (head === 'practice') {
      a.href = '/' + segments.join('/');
    }
  });
}

function closeReader(pushHistory = true) {
  readerView.hidden = true;
  readerView.setAttribute('aria-hidden', 'true');
  docsView.hidden = false;
  docsView.setAttribute('aria-hidden', 'false');
  currentFile = null;
  document.body.dataset.mode = 'list';
  if (pushHistory) history.pushState({}, '', '?');
  docsTitle.setAttribute('tabindex', '-1');
  docsTitle.focus();
}

readerBack?.addEventListener('click', () => closeReader(true));

function syncViewFromState(state) {
  if (state && state.root && state.file) {
    openDocument(state.root, state.file, false);
  } else {
    closeReader(false);
  }
}

window.addEventListener('popstate', (e) => {
  syncViewFromState(e.state);
});

readerToggleComplete?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  completed[key] = !completed[key];
  saveJson(LS_COMPLETED, completed);
  const status = getStatus(key);
  readerStatusBadge.textContent = getStatusLabel(status);
  readerStatusBadge.className = `status-badge status-${status}`;
  readerToggleComplete.setAttribute('aria-pressed', completed[key] ? 'true' : 'false');
  readerToggleComplete.classList.toggle('completed', completed[key]);
  renderProgressBar();
  renderDocuments();
  renderNavTree();
});

memoSave?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memos[key] = memoTextarea.value;
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '저장되었습니다.';
  setTimeout(() => { memoStatus.textContent = ''; }, 2000);
});

memoClear?.addEventListener('click', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memoTextarea.value = '';
  delete memos[key];
  saveJson(LS_MEMO, memos);
  memoStatus.textContent = '초기화되었습니다.';
  setTimeout(() => { memoStatus.textContent = ''; }, 2000);
});

memoTextarea?.addEventListener('input', () => {
  if (!currentFile) return;
  const key = `${currentFile.root}|${currentFile.file}`;
  memos[key] = memoTextarea.value;
  saveJson(LS_MEMO, memos);
});

async function copyDocument() {
  if (!currentFile) return;
  try {
    const data = await fetchJson(`/api/view.js?root=${encodeURIComponent(currentFile.root)}&file=${encodeURIComponent(currentFile.file)}`);
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(data.content);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = data.content;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    const feedback = document.createElement('div');
    feedback.className = 'copy-feedback';
    feedback.setAttribute('role', 'status');
    feedback.setAttribute('aria-live', 'polite');
    feedback.textContent = '문서 전체가 복사되었습니다.';
    document.body.appendChild(feedback);
    setTimeout(() => feedback.remove(), 2000);
  } catch (e) {
    console.error('[workspace] 문서 복사 실패', e);
  }
}

copyDocumentBtn?.addEventListener('click', copyDocument);

function setupCodeCopy() {
  readerContent.querySelectorAll('pre').forEach(pre => {
    if (pre.querySelector('.code-copy-btn')) return;
    const btn = document.createElement('button');
    btn.className = 'code-copy-btn';
    btn.textContent = '복사';
    btn.setAttribute('type', 'button');
    btn.setAttribute('aria-label', '코드 복사');
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code');
      if (!code) return;
      try {
        if (navigator.clipboard) {
          await navigator.clipboard.writeText(code.textContent);
        } else {
          const textarea = document.createElement('textarea');
          textarea.value = code.textContent;
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand('copy');
          document.body.removeChild(textarea);
        }
        btn.textContent = '복사됨';
        setTimeout(() => { btn.textContent = '복사'; }, 1500);
      } catch (e) {
        console.error('[workspace] 코드 복사 실패', e);
      }
    });
    pre.appendChild(btn);
  });
}

let shortcutModalLastFocus = null;

function toggleShortcutModal() {
  const isHidden = shortcutModal.getAttribute('aria-hidden') === 'true';
  shortcutModal.setAttribute('aria-hidden', !isHidden);

  if (isHidden) {
    shortcutModalLastFocus = document.activeElement;
    const firstFocusable = shortcutModal.querySelector('.modal-close, button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (firstFocusable) firstFocusable.focus();
    trapFocus(shortcutModal);
  } else {
    releaseFocusTrap(shortcutModal);
    if (shortcutModalLastFocus) {
      shortcutModalLastFocus.focus();
      shortcutModalLastFocus = null;
    }
  }
}

function trapFocus(modal) {
  const focusableElements = modal.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];
  
  modal._focusTrapHandler = (e) => {
    if (e.key !== 'Tab') return;
    if (e.shiftKey) {
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };
  
  modal.addEventListener('keydown', modal._focusTrapHandler);
}

function releaseFocusTrap(modal) {
  if (modal._focusTrapHandler) {
    modal.removeEventListener('keydown', modal._focusTrapHandler);
    modal._focusTrapHandler = null;
  }
}

document.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) return;
  if (e.key === '?') {
    e.preventDefault();
    toggleShortcutModal();
  } else if (e.key === 'Escape') {
    if (shortcutModal.getAttribute('aria-hidden') === 'false') {
      toggleShortcutModal();
    } else if (!readerView.hidden) {
      readerBack.click();
    }
  } else if (e.key === '/') {
    e.preventDefault();
    searchInput?.focus();
  } else if (e.key === 'Enter') {
    const focused = document.activeElement;
    if (focused.classList?.contains('doc-card')) {
      focused.click();
    }
  } else if (e.key === 'c' || e.key === 'C') {
    if (e.ctrlKey || e.metaKey) return;
    if (!readerView.hidden && currentFile) {
      readerToggleComplete.click();
    }
  }
});

shortcutModal?.querySelector('.modal-close')?.addEventListener('click', toggleShortcutModal);
shortcutModal?.addEventListener('click', (e) => {
  if (e.target === shortcutModal) toggleShortcutModal();
});

searchInput?.addEventListener('input', () => {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    currentSearchQuery = searchInput.value.trim();
    searchClear.hidden = !currentSearchQuery;
    renderDocuments();
  }, 300);
});

searchClear?.addEventListener('click', () => {
  searchInput.value = '';
  currentSearchQuery = '';
  searchClear.hidden = true;
  loadDocuments(currentRoot, currentDir, tagFilter);
});

statusFilterEl?.addEventListener('change', (e) => {
  statusFilter = e.target.value;
  renderDocuments();
});

sortSelect?.addEventListener('change', (e) => {
  sortBy = e.target.value;
  renderDocuments();
});

document.querySelectorAll('.view-btn')?.forEach(btn => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.view;
    document.querySelectorAll('.view-btn').forEach(b => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
    });
    docsGrid.dataset.view = viewMode;
  });
});

function initApp() {
  if (dark === null) {
    dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  setDarkMode(dark);

  const params = new URLSearchParams(window.location.search);
  const urlRoot = params.get('root');
  if (urlRoot && ROOT_LABELS[urlRoot]) {
    currentRoot = urlRoot;
    currentDir = '';
  }

  renderNavTree();
  renderTags();
  renderRecent();
  loadDocuments(currentRoot, currentDir);

  const file = params.get('file');
  if (urlRoot && file) {
    history.replaceState({ root: urlRoot, file }, '', `?root=${encodeURIComponent(urlRoot)}&file=${encodeURIComponent(file)}`);
    setTimeout(() => openDocument(urlRoot, file), 200);
  } else {
    history.replaceState({}, '', '?');
  }
  
  // 사이드바 섹션 토글 (모바일 아코디언)
  document.querySelectorAll('.sidebar-section-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const expanded = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', !expanded);
    });
  });

  // 모바일에서는 최근 문서 섹션을 접어 첫 화면을 짧게 유지
  if (window.matchMedia('(max-width: 680px)').matches) {
    const recentToggle = document.getElementById('recentTitle');
    if (recentToggle) recentToggle.setAttribute('aria-expanded', 'false');
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initApp);
  window.copyDocument = copyDocument;
}
