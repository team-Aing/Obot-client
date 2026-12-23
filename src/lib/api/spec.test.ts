// API 명세서(OBot API 목록) 경로 · 메서드 · 필드 이름에 맞게 부르는지 확인한다
import { afterEach, describe, expect, it, vi } from "vitest";
import { TEST_BASE, notFound, resetApi, stubApi } from "./test-api";

afterEach(resetApi);

describe("공통: apiFetch", () => {
  it("보낼 때 snake_case, 받을 때 camelCase 로 바꾼다", async () => {
    const calls = stubApi(() => ({ rag_id: "r1", documents: [{ doc_id: "d1", record_count: 3 }] }));
    const { apiFetch } = await import("./client");
    const res = await apiFetch("/x", { method: "POST", json: { embeddingMode: "obot", documentNames: ["상품 목록"] } });
    expect(calls[0].body).toEqual({ embedding_mode: "obot", document_names: ["상품 목록"] });
    expect(calls[0].contentType).toBe("application/json");
    expect(res).toEqual({ ragId: "r1", documents: [{ docId: "d1", recordCount: 3 }] });
  });

  it("multipart 는 FormData 를 그대로 보내고 Content-Type 을 직접 붙이지 않는다", async () => {
    const calls = stubApi(() => ({}));
    const { apiFetch } = await import("./client");
    const form = new FormData();
    form.append("file", new File(["a"], "a.csv"));
    await apiFetch("/x", { method: "PUT", form });
    expect(calls[0].body).toBe(form);
    expect(calls[0].contentType).toBeUndefined();
  });
});

describe("인증 · 내 정보 · 설정", () => {
  it("로그인은 /auth/github/login 으로 보낸다", async () => {
    stubApi(() => ({}));
    const { getLoginUrl } = await import("./user");
    expect(getLoginUrl("github")).toBe(`${TEST_BASE}/auth/github/login`);
  });

  it("GET /users/me 를 화면용 User 로 바꾼다", async () => {
    stubApi(() => undefined, { user_id: "u_1", github_login: "lkw-k", name: "이건우", avatar_url: "https://a/1.png", role: "admin", is_new: true });
    const { getMe } = await import("./user");
    expect(await getMe()).toEqual({ id: "u_1", name: "이건우", avatarUrl: "https://a/1.png", githubLogin: "lkw-k", role: "admin" });
  });

  it("role 이 없으면 일반 사용자로 본다", async () => {
    stubApi(() => undefined, { user_id: "u_1", github_login: "taeyeon" });
    const { getMe } = await import("./user");
    expect((await getMe()).role).toBe("user");
  });

  it("설정은 /users/me/settings · /github/installations · 목록 개수를 합친다", async () => {
    const calls = stubApi(({ path }) => {
      if (path === "/users/me/settings")
        return { default_embedding: "obot", default_llm: "openai", pr_branch: "obot/setup", theme: "dark" };
      if (path === "/github/installations")
        return { installations: [{ account: "acme", repo_count: 3 }], install_url: "https://github.com/apps/obot/installations/new" };
      if (path === "/rags") return { rag_count: 2, document_count: 5, rags: [] };
      if (path === "/bots") return { pending_count: 0, bots: [{ bot_id: "b1" }, { bot_id: "b2" }] };
    });
    const { getSettings } = await import("./user");
    expect(await getSettings()).toEqual({
      github: [{ login: "acme", repoCount: 3, url: "https://github.com/acme" }],
      defaults: { embedding: "OBot", llm: "GPT", branchName: "obot/setup" },
      counts: { rags: 2, documents: 5, bots: 2 },
    });
    expect(calls.map((c) => c.path).sort()).toEqual(["/bots", "/github/installations", "/rags", "/users/me/settings"]);
  });

  // 서버에 설정 · 설치 목록 API 가 아직 없어도 설정 화면(로그아웃 버튼이 있는 곳)은 열려야 한다
  it("설정 · 설치 목록이 404 면 기본값으로 채운다", async () => {
    stubApi(({ path }) => {
      if (path === "/rags") return { rag_count: 1, document_count: 2, rags: [] };
      if (path === "/bots") return { pending_count: 0, bots: [] };
      return notFound();
    });
    const { getSettings } = await import("./user");
    expect(await getSettings()).toEqual({
      github: [],
      defaults: { embedding: "OBot", llm: "Claude", branchName: "obot/setup" },
      counts: { rags: 1, documents: 2, bots: 0 },
    });
  });

  it("기본값 수정은 PATCH /users/me/settings 로 바꿀 필드만 보낸다", async () => {
    const calls = stubApi(() => ({ default_embedding: "obot", default_llm: "claude", pr_branch: "obot/setup", theme: "dark" }));
    const { updateBotDefaults } = await import("./user");
    const defaults = await updateBotDefaults({ llm: "Claude" });
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/users/me/settings", body: { default_llm: "claude" } });
    expect(defaults).toEqual({ embedding: "OBot", llm: "Claude", branchName: "obot/setup" });
  });

  it("OBot LLM 은 obot 으로 보낸다", async () => {
    const calls = stubApi(() => ({ default_embedding: "obot", default_llm: "obot", pr_branch: "obot/setup" }));
    const { updateBotDefaults } = await import("./user");
    await updateBotDefaults({ llm: "OBot", embedding: "OBot" });
    expect(calls[0].body).toEqual({ default_llm: "obot", default_embedding: "obot" });
  });

  it("계정 삭제는 확인 글자를 함께 보낸다", async () => {
    const calls = stubApi(() => undefined);
    const { deleteAccount } = await import("./user");
    await deleteAccount();
    expect(calls[0]).toMatchObject({ method: "DELETE", path: "/users/me", body: { confirm: "삭제" } });
  });
});

describe("GitHub", () => {
  it("레포 목록은 repos 배열을 풀고 fastapi_app · recently_used 를 화면 값으로 바꾼다", async () => {
    const repo = { full_name: "acme/shop-api", default_branch: "main", private: true, language: "Python", pushed_at: "2026-12-10T05:00:00Z" };
    stubApi(() => ({
      repos: [
        { ...repo, fastapi_app: "app/main.py", recently_used: true },
        { ...repo, full_name: "acme/web", fastapi_app: null, recently_used: false },
      ],
      install_url: "https://github.com/apps/obot/installations/new",
    }));
    const { getRepos } = await import("./repo");
    expect(await getRepos()).toEqual({
      repos: [
        { fullName: "acme/shop-api", language: "Python", hasApp: true, appPath: "app/main.py", isPrivate: true, pushedAt: "2026-12-10T05:00:00Z", defaultBranch: "main", lastUsed: true },
        { fullName: "acme/web", language: "Python", hasApp: false, isPrivate: true, pushedAt: "2026-12-10T05:00:00Z", defaultBranch: "main" },
      ],
      installUrl: "https://github.com/apps/obot/installations/new",
    });
  });

  it("이미 RAG 가 쓰는 레포는 usedBy 로 알린다", async () => {
    const repo = { full_name: "acme/shop-api", default_branch: "main", private: true, language: "Python", pushed_at: "2026-12-10T05:00:00Z", fastapi_app: null };
    stubApi(({ path }) =>
      path === "/rags" ? { rags: [{ rag_id: "rag_1", name: "상품", repo: "acme/shop-api" }] } : { repos: [repo], install_url: "x" },
    );
    const { getRepos } = await import("./repo");
    expect((await getRepos()).repos[0].usedBy).toEqual({ ragId: "rag_1", name: "상품" });
  });

  it("설치 목록 API 가 없으면 설정은 레포 목록을 소유자별로 묶어 보여 준다", async () => {
    stubApi(({ path }) => {
      if (path === "/github/installations" || path === "/users/me/settings") return new Response("{}", { status: 404 });
      if (path === "/github/repos") return { repos: [{ full_name: "lkw-k/a" }, { full_name: "lkw-k/b" }, { full_name: "org/c" }] };
      if (path === "/rags") return { rag_count: 1, document_count: 2 };
      return { bots: [] };
    });
    const { getSettings } = await import("./user");
    expect((await getSettings()).github.map((g) => [g.login, g.repoCount])).toEqual([["lkw-k", 2], ["org", 1]]);
  });

  it("GitHub 계정이 없으면(github_connected: false) 연결 주소를 돌려준다", async () => {
    stubApi(() => ({
      repos: [],
      github_connected: false,
      connect_url: "/auth/github/login",
      install_url: "https://github.com/apps/obot-bot/installations/new",
    }));
    const { getRepos } = await import("./repo");
    expect(await getRepos()).toEqual({
      repos: [],
      installUrl: "https://github.com/apps/obot-bot/installations/new",
      connectUrl: `${TEST_BASE}/auth/github/login?next=%2Fbots%2Fnew%2Frepo`,
    });
  });

  it("브랜치 사용 가능 여부는 브랜치 목록에 없는지로 본다", async () => {
    const calls = stubApi(() => ({ branches: ["main", "dev"] }));
    const { isBranchAvailable } = await import("./repo");
    expect(await isBranchAvailable("acme/shop-api", "dev")).toBe(false);
    expect(await isBranchAvailable("acme/shop-api", "obot/new")).toBe(true);
    expect(calls[0]).toMatchObject({ method: "GET", path: "/github/repos/acme/shop-api/branches" });
  });
});

describe("RAG", () => {
  it("목록은 rags 배열을 풀고 문서 개수만 담는다", async () => {
    stubApi(() => ({
      rag_count: 3,
      document_count: 6,
      rags: [
        { rag_id: "rag_8f2k", name: "상품 안내", document_count: 3, embedding_mode: "obot", repo: "acme/shop-api", status: "pr_open", pr_number: 12, updated_at: "2026-12-10T07:00:00Z" },
      ],
    }));
    const { getRags } = await import("./rag");
    const [rag] = await getRags();
    expect(rag).toMatchObject({ id: "rag_8f2k", name: "상품 안내", embedding: "obot", repo: "acme/shop-api", status: "pr_open", prNumber: 12, documentCount: 3 });
  });

  it("상세는 문서 · 대상 · OBot 키를 합친다", async () => {
    const calls = stubApi(({ path }) => {
      if (path === "/rags/rag_8f2k/api-key") return { env_name: "OBOT_EMBED_KEY", key: "obk_live_8f2c00000000a91f", created_at: "2026-12-10T07:00:00Z" };
      return {
        rag_id: "rag_8f2k",
        name: "상품 안내",
        documents: [{ doc_id: "doc_1", name: "상품 목록", slug: "products", filename: "products.csv", records: 128, changed: true, endpoint: "/obot/rag/products/chat" }],
        pending_changes: 1,
        embedding_mode: "obot",
        target: { repo: "acme/shop-api", base_branch: "main", head_branch: "obot/sangpum-annae", auto_router: true },
        pull_requests: [{ number: 12 }],
      };
    });
    const { getRag } = await import("./rag");
    const rag = await getRag("rag_8f2k");
    expect(rag).toMatchObject({ id: "rag_8f2k", repo: "acme/shop-api", branch: "main", embedding: "obot", prNumber: 12, embedKeyMasked: "obk_live_8f2c••••••••a91f" });
    expect(rag?.documents).toEqual([{ id: "doc_1", name: "상품 목록", slug: "products", fileName: "products.csv", recordCount: 128, replaced: true }]);
    expect(calls.map((c) => c.path).sort()).toEqual(["/rags/rag_8f2k", "/rags/rag_8f2k/api-key"]);
  });

  it("OBot 임베딩이 아니면 키 조회가 404 라 키를 비워 둔다", async () => {
    stubApi(({ path }) =>
      path.endsWith("/api-key") ? notFound() : { rag_id: "r1", name: "a", documents: [], embedding_mode: "user" },
    );
    const { getRag } = await import("./rag");
    expect(await getRag("r1")).toMatchObject({ embedding: "user", embedKeyMasked: "" });
  });

  it("상세가 404 면 null", async () => {
    stubApi(() => notFound());
    const { getRag } = await import("./rag");
    expect(await getRag("nope")).toBeNull();
  });

  // 명세서 글에는 files[] · names[] 지만 백엔드 코드는 files · names 로 받는다 (Obot-Server app/routers/documents.py)
  it("문서 추가는 multipart files · names 로 올린다", async () => {
    const calls = stubApi(() => ({
      documents: [{ doc_id: "doc_9", name: "반품 정책", slug: "returns", filename: "returns.csv", format: "csv", records: 18, fields: 3, status: "ok" }],
    }));
    const { addRagDocument } = await import("./rag");
    const file = new File(["a,b"], "returns.csv");
    const doc = await addRagDocument("rag_1", { name: "반품 정책", fileName: "returns.csv", recordCount: 18, file });
    const form = calls[0].body as FormData;
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/documents" });
    expect(form.getAll("files")).toEqual([file]);
    expect(form.getAll("names")).toEqual(["반품 정책"]);
    expect(doc).toEqual({ id: "doc_9", name: "반품 정책", slug: "returns", fileName: "returns.csv", recordCount: 18, status: "ok" });
  });

  it("문서 하나가 실패(doc_id null)면 그 메시지로 에러", async () => {
    stubApi(() => ({
      documents: [{ doc_id: null, filename: "notes.txt", status: "error", error: { code: "INVALID_FILE", message: "JSON·JSONL·CSV만 올릴 수 있어요" } }],
    }));
    const { addRagDocument } = await import("./rag");
    const error = await addRagDocument("rag_1", { name: "메모", fileName: "notes.txt", recordCount: 0, file: new File(["x"], "notes.txt") }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "INVALID_FILE", message: "JSON·JSONL·CSV만 올릴 수 있어요" });
  });

  // 파일은 올라갔지만 백엔드가 내용을 못 읽은 경우: 문서가 error 상태로 남아 있으면 PR 을 만들 수 없다
  it("백엔드가 파일을 읽지 못했으면 남은 문서를 지우고 그 이유로 에러", async () => {
    const calls = stubApi(({ method }) =>
      method === "DELETE"
        ? undefined
        : { documents: [{ doc_id: "doc_9", filename: "a.json", status: "error", error: { code: "INVALID_FILE", message: "JSON 형식이 올바르지 않아요" } }] },
    );
    const { addRagDocument } = await import("./rag");
    const error = await addRagDocument("rag_1", { name: "a", fileName: "a.json", recordCount: 1, file: new File(["{"], "a.json") }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "INVALID_FILE", message: "JSON 형식이 올바르지 않아요" });
    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual(["POST /rags/rag_1/documents", "DELETE /rags/rag_1/documents/doc_9"]);
  });

  it("바꾼 파일을 백엔드가 읽지 못했으면 그 이유로 에러", async () => {
    stubApi(() => ({ doc_id: "doc_1", status: "error", error: { code: "INVALID_FILE", message: "JSON 형식이 올바르지 않아요" } }));
    const { replaceRagDocument } = await import("./rag");
    const error = await replaceRagDocument("rag_1", "doc_1", { fileName: "a.json", recordCount: 1, file: new File(["{"], "a.json") }).catch((e: unknown) => e);
    expect(error).toMatchObject({ code: "INVALID_FILE", message: "JSON 형식이 올바르지 않아요" });
  });

  it("문서 교체는 PUT multipart file 로 보내고 records 를 건수로 쓴다", async () => {
    const calls = stubApi(() => ({ doc_id: "doc_1", status: "ok", records: 1300 }));
    const { replaceRagDocument } = await import("./rag");
    const file = new File(["a"], "new.csv");
    expect(await replaceRagDocument("rag_1", "doc_1", { fileName: "new.csv", recordCount: 7, file })).toEqual({
      fileName: "new.csv",
      recordCount: 1300,
    });
    expect(calls[0]).toMatchObject({ method: "PUT", path: "/rags/rag_1/documents/doc_1" });
    expect((calls[0].body as FormData).get("file")).toBe(file);
  });

  it("변경사항 PR 은 type update 로 만들고, creating 이 끝날 때까지 조회해 number 를 돌려준다", async () => {
    vi.useFakeTimers();
    let polls = 0;
    const calls = stubApi(({ method, path }) => {
      if (method === "POST") return Response.json({ pr_id: "pr_31", status: "creating" }, { status: 202 });
      if (path === "/pull-requests/pr_31")
        return ++polls < 2
          ? { pr_id: "pr_31", status: "creating", number: null, progress: { step: "build_index", done: 2, total: 4 } }
          : { pr_id: "pr_31", status: "open", number: 31, url: "https://github.com/acme/shop-api/pull/31", mergeable: true, error: null };
    });
    const { sendRagChanges } = await import("./rag");
    const result = sendRagChanges("rag_1");
    await vi.runAllTimersAsync();
    expect(await result).toEqual({ prNumber: 31 });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/pull-requests", body: { type: "update" } });
    expect(polls).toBe(2);
  });

  it("PR 상태가 failed 면 서버 메시지로 에러", async () => {
    vi.useFakeTimers();
    stubApi(({ method }) =>
      method === "POST"
        ? Response.json({ pr_id: "pr_1", status: "creating" }, { status: 202 })
        : { pr_id: "pr_1", status: "failed", error: { code: "GITHUB_ERROR", message: "GitHub에 올리지 못했어요" } },
    );
    const { sendRagChanges } = await import("./rag");
    const result = sendRagChanges("rag_1").catch((e: unknown) => e);
    await vi.runAllTimersAsync();
    expect(await result).toMatchObject({ message: "GitHub에 올리지 못했어요" });
  });

  it("문서 이름 수정은 PATCH /rags/{id}/documents/{doc_id} 에 name 만 보낸다", async () => {
    const calls = stubApi(() => ({ doc_id: "doc_2", name: "자주 묻는 질문", slug: "faq" }));
    const { renameRagDocument } = await import("./rag");
    expect(await renameRagDocument("rag_1", "doc_2", "자주 묻는 질문")).toEqual({ name: "자주 묻는 질문" });
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/rags/rag_1/documents/doc_2", body: { name: "자주 묻는 질문" } });
  });

  it("키 재발급은 POST /rags/{id}/api-key/rotate", async () => {
    const calls = stubApi(() => ({ key: "obk_live_aaaabbbbccccdddd", revoked_key_prefix: "obk_live_xx" }));
    const { reissueEmbedKey } = await import("./rag");
    expect(await reissueEmbedKey("rag_1")).toEqual({ key: "obk_live_aaaabbbbccccdddd", masked: "obk_live_aaaa••••••••dddd" });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/api-key/rotate" });
  });

  it("LLM 키 재발급은 POST /rags/{id}/api-key/rotate?kind=llm", async () => {
    const calls = stubApi(() => ({ key: "obk_llm_aaaabbbbccccdddd", revoked_key_prefix: "obk_llm_xx" }));
    const { reissueLlmKey } = await import("./rag");
    expect(await reissueLlmKey("rag_1")).toEqual({ key: "obk_llm_aaaabbbbccccdddd", masked: "obk_llm_aaaab••••••••dddd" });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/api-key/rotate?kind=llm" });
  });

  it("LLM 키 조회는 GET /rags/{id}/api-key?kind=llm", async () => {
    const calls = stubApi(() => ({ env_name: "OBOT_LLM_KEY", key: "obk_llm_aaaabbbbccccdddd", created_at: "x" }));
    const { getRagLlmKey } = await import("./rag");
    expect(await getRagLlmKey("rag_1")).toEqual({ key: "obk_llm_aaaabbbbccccdddd", masked: "obk_llm_aaaab••••••••dddd" });
    expect(calls[0]).toMatchObject({ method: "GET", path: "/rags/rag_1/api-key?kind=llm" });
  });

  it("LLM 키가 없으면(404) getRagLlmKey 는 null", async () => {
    stubApi(() => notFound());
    const { getRagLlmKey } = await import("./rag");
    expect(await getRagLlmKey("rag_1")).toBeNull();
  });

  it("LLM 키 발급은 POST /rags/{id}/llm-key", async () => {
    const calls = stubApi(() => ({ env_name: "OBOT_LLM_KEY", key: "obk_llm_aaaabbbbccccdddd", created_at: "x" }));
    const { issueRagLlmKey } = await import("./rag");
    expect((await issueRagLlmKey("rag_1")).key).toBe("obk_llm_aaaabbbbccccdddd");
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/llm-key" });
  });
});

const rawBot = {
  bot_id: "bot_5",
  name: "쇼핑 도우미",
  slug: "shopping",
  rag_id: "rag_8f2k",
  doc_ids: ["doc_1", "doc_2"],
  role: "상품 안내",
  tone: "friendly",
  language: "ko",
  system_prompt: "너는 쇼핑 도우미야.",
  status: "modified",
  updated_at: "2026-12-01T00:00:00Z",
};

describe("봇", () => {
  it("목록은 bots 배열을 풀고 데이터 이름 · 문서 이름 · 레포를 담는다", async () => {
    stubApi(() => ({
      pending_count: 1,
      bots: [
        { bot_id: "bot_5", name: "쇼핑 도우미", slug: "shopping", rag_name: "상품 안내", documents: ["상품 목록", "자주 묻는 질문"], repo: "acme/shop-api", status: "modified", pr_number: null, endpoint: "/obot/bots/shopping/chat" },
      ],
    }));
    const { getBots } = await import("./bot");
    const [bot] = await getBots();
    expect(bot).toMatchObject({ id: "bot_5", slug: "shopping", status: "modified", ragName: "상품 안내", documentNames: ["상품 목록", "자주 묻는 질문"], repo: "acme/shop-api" });
    expect(bot.prNumber).toBeUndefined();
  });

  it("상세는 bot_id · doc_ids · system_prompt 를 옮기고 언어 코드를 글자로 바꾼다", async () => {
    stubApi(() => rawBot);
    const { getBot } = await import("./bot");
    expect(await getBot("bot_5")).toEqual({
      id: "bot_5",
      name: "쇼핑 도우미",
      slug: "shopping",
      ragId: "rag_8f2k",
      documentIds: ["doc_1", "doc_2"],
      role: "상품 안내",
      tone: "friendly",
      language: "한국어",
      prompt: "너는 쇼핑 도우미야.",
      status: "modified",
      updatedAt: "2026-12-01T00:00:00Z",
    });
  });

  it("상세가 404 면 null", async () => {
    stubApi(() => notFound());
    const { getBot } = await import("./bot");
    expect(await getBot("nope")).toBeNull();
  });

  it("프롬프트 초안은 POST /bots/prompt-draft 에 rag_id · doc_ids · 언어 코드로 보낸다", async () => {
    const calls = stubApi(() => ({ system_prompt: "너는 쇼핑 도우미야." }));
    const { generatePrompt } = await import("./bot");
    const prompt = await generatePrompt({
      name: "쇼핑 도우미",
      role: "안내",
      documentNames: ["상품 목록"],
      ragId: "rag_8f2k",
      documentIds: ["doc_1"],
      tone: "friendly",
      language: "한국어",
    });
    expect(prompt).toBe("너는 쇼핑 도우미야.");
    expect(calls[0]).toMatchObject({ method: "POST", path: "/bots/prompt-draft" });
    expect(calls[0].body).toEqual({ name: "쇼핑 도우미", rag_id: "rag_8f2k", doc_ids: ["doc_1"], role: "안내", tone: "friendly", language: "ko" });
  });

  const input = {
    name: "반품 도우미",
    ragId: "rag_1",
    documentIds: ["doc_1"],
    role: "반품 안내",
    tone: "polite" as const,
    language: "한국어",
    prompt: "너는 반품 도우미야.",
  };

  it("새 봇은 POST /bots 로 slug 와 함께 저장하고, 응답에 없는 값은 보낸 값으로 채운다", async () => {
    const calls = stubApi(() =>
      Response.json({ bot_id: "bot_9", name: "반품 도우미", slug: "banpum-doumi", status: "draft", endpoint: "/obot/bots/banpum-doumi/chat" }, { status: 201 }),
    );
    const { saveBot } = await import("./bot");
    expect(await saveBot(input)).toMatchObject({ ...input, id: "bot_9", slug: "banpum-doumi", status: "draft" });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/bots" });
    expect(calls[0].body).toEqual({
      name: "반품 도우미",
      slug: "banpum-doumi",
      rag_id: "rag_1",
      doc_ids: ["doc_1"],
      role: "반품 안내",
      tone: "polite",
      language: "ko",
      system_prompt: "너는 반품 도우미야.",
    });
  });

  it("봇 수정은 PATCH /bots/{id}, 응답은 상세와 같다", async () => {
    const calls = stubApi(() => rawBot);
    const { saveBot } = await import("./bot");
    expect(await saveBot({ ...input, id: "bot_5" })).toMatchObject({ id: "bot_5", status: "modified" });
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/bots/bot_5", body: { system_prompt: "너는 반품 도우미야.", doc_ids: ["doc_1"] } });
  });

  it("봇 PR 은 상세에서 rag_id 를 찾아 type bot 으로 보낸다", async () => {
    vi.useFakeTimers();
    const calls = stubApi(({ method, path }) => {
      if (path === "/bots/bot_5") return rawBot;
      if (method === "POST") return Response.json({ pr_id: "pr_40", status: "creating" }, { status: 202 });
      return { pr_id: "pr_40", status: "open", number: 40 };
    });
    const { sendBotPr } = await import("./bot");
    const result = sendBotPr("bot_5");
    await vi.runAllTimersAsync();
    expect(await result).toEqual({ prNumber: 40 });
    expect(calls[1]).toMatchObject({ method: "POST", path: "/rags/rag_8f2k/pull-requests", body: { type: "bot", bot_id: "bot_5" } });
  });
});

describe("봇 만들기 위저드: RAG 를 단계마다 저장", () => {
  it("① POST /rags 에 embedding_mode 를 보내고 rag_id 를 받는다", async () => {
    const calls = stubApi(() => Response.json({ rag_id: "rag_8f2k", status: "draft", embedding_mode: "obot" }, { status: 201 }));
    const { startRag } = await import("./rag");
    expect(await startRag("obot")).toEqual({ ragId: "rag_8f2k" });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags", body: { embedding_mode: "obot" } });
  });

  it("임베딩 변경은 PUT /rags/{id}/embedding", async () => {
    const calls = stubApi(() => ({ embedding_mode: "user", env_keys: [] }));
    const { setRagEmbedding } = await import("./rag");
    await setRagEmbedding("rag_1", "user");
    // 서버는 user 방식이면 provider · model 이 없을 때, obot 방식이면 다른 필드가 있을 때 400 으로 거절한다
    const user = { embedding_mode: "user", provider: "custom", model: "custom" };
    expect(calls[0]).toMatchObject({ method: "PUT", path: "/rags/rag_1/embedding" });
    expect(calls[0].body).toEqual(user);
    await setRagEmbedding("rag_1", "obot");
    expect(calls[1].body).toEqual({ embedding_mode: "obot" });
  });

  it("내 임베딩 API 로 RAG 를 새로 만들 때도 provider · model 을 보낸다", async () => {
    const calls = stubApi(() => Response.json({ rag_id: "rag_1", status: "draft", embedding_mode: "user" }, { status: 201 }));
    const { startRag } = await import("./rag");
    await startRag("user");
    expect(calls[0].body).toEqual({ embedding_mode: "user", provider: "custom", model: "custom" });
  });

  it("② 데이터 이름은 PATCH /rags/{id} 에 name 만 보낸다", async () => {
    const calls = stubApi(() => ({ rag_id: "rag_1", name: "상품 안내", suggested_branch: "obot/sangpum-annae" }));
    const { nameRag } = await import("./rag");
    expect(await nameRag("rag_1", "상품 안내")).toBe("상품 안내");
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/rags/rag_1", body: { name: "상품 안내" } });
  });

  it("③ PR 대상은 PUT /rags/{id}/target 에 repo · base_branch · head_branch · auto_router", async () => {
    const calls = stubApi(({ body }) => body);
    const { setRagTarget } = await import("./rag");
    await setRagTarget("rag_1", { repo: "acme/shop-api", baseBranch: "main", headBranch: "obot/sangpum-annae", autoRouter: true });
    expect(calls[0]).toMatchObject({
      method: "PUT",
      path: "/rags/rag_1/target",
      body: { repo: "acme/shop-api", base_branch: "main", head_branch: "obot/sangpum-annae", auto_router: true },
    });
  });

  it("④ OBot 키는 GET /rags/{id}/api-key, obot 모드가 아니면(404) null", async () => {
    stubApi(({ path }) => (path === "/rags/rag_1/api-key" ? { env_name: "OBOT_EMBED_KEY", key: "obk_live_8f2c00000000a91f" } : notFound()));
    const { getRagEmbedKey } = await import("./rag");
    expect(await getRagEmbedKey("rag_1")).toEqual({ key: "obk_live_8f2c00000000a91f", masked: "obk_live_8f2c••••••••a91f" });
    expect(await getRagEmbedKey("rag_2")).toBeNull();
  });

  it("그만두기는 DELETE /rags/{id}", async () => {
    const calls = stubApi(() => undefined);
    const { cancelRag } = await import("./rag");
    await cancelRag("rag_1");
    expect(calls[0]).toMatchObject({ method: "DELETE", path: "/rags/rag_1" });
  });

  it("데이터 삭제는 레포에 보낸 것도 지운다고 밝힌다 (?shipped=true)", async () => {
    const calls = stubApi(() => undefined);
    const { deleteRag } = await import("./rag");
    await deleteRag("rag_1");
    expect(calls[0]).toMatchObject({ method: "DELETE", path: "/rags/rag_1?shipped=true" });
  });

  const botInput = {
    ragId: "rag_1",
    documentIds: ["doc_1", "doc_2"],
    name: "반품 도우미",
    role: "반품 안내",
    tone: "polite" as const,
    language: "한국어",
    prompt: "너는 반품 도우미야.",
    target: { repo: "acme/shop-api", baseBranch: "main", headBranch: "obot/banpum-doumi", autoRouter: true },
  };

  it("PR 은 봇 저장(POST /bots) → type create PR (head_branch) → 상태 조회 순서로 만들고 진행 단계를 알린다", async () => {
    vi.useFakeTimers();
    let polls = 0;
    const calls = stubApi(({ method, path }) => {
      if (path === "/bots") return Response.json({ bot_id: "bot_9", name: "반품 도우미", slug: "banpum-doumi", status: "draft" }, { status: 201 });
      if (method === "POST") return Response.json({ pr_id: "pr_31", status: "creating" }, { status: 202 });
      return ++polls < 2
        ? { pr_id: "pr_31", status: "creating", number: null, progress: { step: "build_index", done: 1, total: 4 } }
        : {
            pr_id: "pr_31",
            status: "open",
            number: 31,
            url: "https://github.com/acme/shop-api/pull/31",
            branch: "obot/banpum-doumi",
            progress: { step: "open_pr", done: 4, total: 4 },
            files: [
              { path: "obot_rag/data/config.json", kind: "generated" },
              { path: ".env.example", kind: "env_names" },
            ],
            mergeable: true,
            error: null,
          };
    });
    const { createBot } = await import("./bot");
    const saved: string[] = [];
    const progress: number[] = [];
    const result = createBot(botInput, { onSaved: (b) => saved.push(b.id), onProgress: (done) => progress.push(done) });
    await vi.runAllTimersAsync();
    const { bot, pr } = await result;

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      "POST /bots",
      "POST /rags/rag_1/pull-requests",
      "GET /pull-requests/pr_31",
      "GET /pull-requests/pr_31",
    ]);
    expect(calls[0].body).toMatchObject({ rag_id: "rag_1", doc_ids: ["doc_1", "doc_2"], slug: "banpum-doumi" });
    expect(calls[1].body).toEqual({ type: "create", head_branch: "obot/banpum-doumi" });
    expect(saved).toEqual(["bot_9"]);
    expect(progress).toEqual([1, 4]);
    expect(bot).toMatchObject({ id: "bot_9", slug: "banpum-doumi", status: "pr_open", prNumber: 31 });
    expect(pr).toEqual({
      number: 31,
      url: "https://github.com/acme/shop-api/pull/31",
      head: "obot/banpum-doumi",
      base: "main",
      files: [
        { path: "obot_rag/data/config.json", tag: "자동 생성" },
        { path: ".env.example", tag: "키 이름만" },
      ],
      mergeable: true,
    });
  });

  it("공개 레포라 거절되면 확인이 필요한 에러로 알린다", async () => {
    stubApi(() => Response.json({ error: { code: "VALIDATION_ERROR", message: "공개", public_repo: true } }, { status: 400 }));
    const { openPullRequest } = await import("./pull-request");
    const { needsPublicConfirm } = await import("./client");
    const error = await openPullRequest("rag_1", { type: "update" }).catch((e: unknown) => e);
    expect(needsPublicConfirm(error)).toBe(true);
  });

  it("공개 레포 확인은 confirm_public 으로 보낸다", async () => {
    const calls = stubApi(() => ({ pr_id: "pr_1", status: "open", number: 1, files: [] }));
    const { openPullRequest } = await import("./pull-request");
    await openPullRequest("rag_1", { type: "create", headBranch: "obot/x", confirmPublic: true });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/pull-requests", body: { type: "create", head_branch: "obot/x", confirm_public: true } });
  });

  // Obot-Server app/pipeline/files.py 가 붙이는 kind 여섯 가지
  it("PR 파일 종류(kind)를 화면 태그로 바꾼다", async () => {
    stubApi(() => ({
      pr_id: "pr_33",
      status: "open",
      number: 33,
      files: ["template", "generated", "bot", "env_names", "router", "dependency"].map((kind) => ({ path: kind, kind })),
    }));
    const { openPullRequest } = await import("./pull-request");
    const { files } = await openPullRequest("rag_1", { type: "create" });
    expect(Object.fromEntries(files.map((f) => [f.path, f.tag]))).toEqual({
      template: "고정 템플릿",
      generated: "자동 생성",
      bot: "자동 생성",
      env_names: "키 이름만",
      router: "라우터 2줄",
      dependency: "패키지 추가",
    });
  });

  it("다시 할 때 저장해 둔 봇은 PATCH /bots/{id} 로 고친다", async () => {
    vi.useFakeTimers();
    const calls = stubApi(({ method, path }) => {
      if (path === "/bots/bot_9") return rawBot;
      if (method === "POST") return Response.json({ pr_id: "pr_32", status: "creating" }, { status: 202 });
      return { pr_id: "pr_32", status: "open", number: 32 };
    });
    const { createBot } = await import("./bot");
    const result = createBot({ ...botInput, savedBotId: "bot_9" });
    await vi.runAllTimersAsync();
    await result;
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/bots/bot_9" });
    expect(calls[0].body).not.toHaveProperty("rag_id"); // 서버는 PATCH 의 모르는 필드를 400 으로 거절한다
  });

  // 409 는 진행 중 PR · 이름 중복 · 브랜치 있음 등 여러 경우다: code 가 BRANCH_EXISTS 일 때만 "브랜치가 이미 있어요"
  async function prConflict(code: string) {
    stubApi(({ path }) =>
      path === "/bots"
        ? Response.json({ bot_id: "bot_9", slug: "banpum-doumi", status: "draft" }, { status: 201 })
        : Response.json({ error: { code, message: "충돌" } }, { status: 409 }),
    );
    const { createBot } = await import("./bot");
    const { BranchExistsError } = await import("./rag");
    const error = await createBot(botInput).catch((e: unknown) => e);
    return { error, BranchExistsError };
  }

  it("PR 이 409 BRANCH_EXISTS 면 BranchExistsError (그 브랜치 이름과 함께)", async () => {
    const { error, BranchExistsError } = await prConflict("BRANCH_EXISTS");
    expect(error).toBeInstanceOf(BranchExistsError);
    expect(error).toMatchObject({ branch: "obot/banpum-doumi" });
  });

  it("다른 409(진행 중 PR 등)는 BranchExistsError 가 아니다", async () => {
    const { error, BranchExistsError } = await prConflict("PR_IN_PROGRESS");
    expect(error).not.toBeInstanceOf(BranchExistsError);
  });
});

describe("관리자", () => {
  it("통계와 최근 목록을 /admin/stats · /admin/recent 에서 합친다", async () => {
    const calls = stubApi(({ path }) => {
      if (path.startsWith("/admin/stats"))
        return { period: "30d", users: 120, rags: 40, documents: 300, bots: 25, pull_requests: 60, embedding_tokens: 81000 };
      if (path.startsWith("/admin/recent"))
        return {
          rags: [{ name: "상품 안내", user: "acme", document_count: 3, embedding_mode: "user", created_at: "2026-12-01" }],
          bots: [{ name: "쇼핑 도우미", user: "acme", rag_name: "상품 안내", created_at: "2026-12-02" }],
        };
    });
    const { getAdminStats } = await import("./admin");
    expect(await getAdminStats("30d")).toEqual({
      userCount: 120,
      ragCount: 40,
      documentCount: 300,
      botCount: 25,
      prCount: 60,
      embedTokenCount: 81000,
      recentRags: [{ id: "recent_rag_0", name: "상품 안내", owner: "acme", documentCount: 3, embedding: "user", createdAt: "2026-12-01" }],
      recentBots: [{ id: "recent_bot_0", name: "쇼핑 도우미", owner: "acme", ragName: "상품 안내", createdAt: "2026-12-02" }],
    });
    expect(calls.map((c) => c.path).sort()).toEqual(["/admin/recent?limit=50", "/admin/stats?period=30d"]);
  });

  it("관리 목록은 거르기 · 찾기 · 나누기를 주소에 붙이고 items · total 을 준다", async () => {
    const calls = stubApi(() => ({ items: [{ user_id: "u_1", bot_count: 2, suspended_at: null }], total: 12 }));
    const { getAdminUsers, getAdminContents, getAdminKeys, getAdminFailures } = await import("./admin");
    expect(await getAdminUsers({ filter: "suspended", q: "a&b", offset: 50 })).toEqual({
      items: [{ userId: "u_1", botCount: 2, suspendedAt: null }],
      total: 12,
    });
    await getAdminContents({ filter: "rag" });
    await getAdminKeys({ filter: "llm" });
    await getAdminFailures({ filter: "pull_request" });
    expect(calls.map((c) => c.path)).toEqual([
      "/admin/users?status=suspended&q=a%26b&limit=50&offset=50",
      "/admin/contents?type=rag&q=&limit=50&offset=0",
      "/admin/keys?kind=llm&q=&limit=50&offset=0",
      "/admin/failures?kind=pull_request&q=&limit=50&offset=0",
    ]);
  });

  it("정지 · 해제 · 폐기 · 삭제를 정한 주소로 보낸다", async () => {
    const calls = stubApi(() => ({ csrf_token: "c" }));
    const { suspendUser, unsuspendUser, revokeAdminKey, deleteAdminContent } = await import("./admin");
    await suspendUser("u_1", "도배");
    await unsuspendUser("u_1");
    await revokeAdminKey("key_1", "유출");
    await deleteAdminContent("rag", "rag_1", false);
    await deleteAdminContent("bot", "bot_1", false);
    await deleteAdminContent("bot", "bot_2", true);
    expect(calls.filter((c) => c.path.startsWith("/admin")).map((c) => [c.method, c.path, c.body])).toEqual([
      ["POST", "/admin/users/u_1/suspend", { reason: "도배" }],
      ["POST", "/admin/users/u_1/unsuspend", undefined],
      ["POST", "/admin/keys/key_1/revoke", { reason: "유출" }],
      ["DELETE", "/admin/rags/rag_1", undefined],
      ["DELETE", "/admin/bots/bot_1", undefined],
      ["DELETE", "/admin/bots/bot_2?with_data=true", undefined],
    ]);
  });

  it("Claude 사용량은 /admin/claude-usage?period= 에서 받아 camelCase 로 바꾼다", async () => {
    const calls = stubApi(() => ({
      period: "7d",
      requests: 1,
      input_tokens: 10,
      output_tokens: 2,
      estimated_cost_usd: 0.01,
      by_purpose: [{ purpose: "fill", requests: 1, input_tokens: 10, output_tokens: 2, estimated_cost_usd: 0.01 }],
      daily: [{ day: "2026-12-20", requests: 1, input_tokens: 10, output_tokens: 2, estimated_cost_usd: 0.01 }],
      month: { estimated_cost_usd: 0.5, budget_usd: null },
      unpriced_models: ["x"],
    }));
    const { getClaudeUsage } = await import("./admin");
    const u = await getClaudeUsage("7d");
    expect(calls[0].path).toBe("/admin/claude-usage?period=7d");
    expect(u.byPurpose[0].inputTokens).toBe(10);
    expect(u.month).toEqual({ estimatedCostUsd: 0.5, budgetUsd: null });
    expect(u.unpricedModels).toEqual(["x"]);
  });
});

// 명세서 F-19: 로그인 전 소개 화면에서도 부르므로 CSRF 토큰을 받으러 가지 않는다
describe("OBot 도우미", () => {
  it("POST /guide/chat 에 질문과 최근 대화 6개만, 1000자로 잘라 보낸다", async () => {
    const calls = stubApi(() => ({ answer: "서버 답" }));
    const { askGuide } = await import("./guide");
    const history = Array.from({ length: 8 }, (_, i) => ({ role: "user" as const, content: `${i}`.repeat(1200) }));
    expect(await askGuide("어떻게 써요?", history)).toBe("서버 답");
    expect(fetch).toHaveBeenCalledTimes(1); // GET /users/me 도 없다
    expect(calls[0]).toMatchObject({ method: "POST", path: "/guide/chat" });
    const body = calls[0].body as { message: string; history: { content: string }[] };
    expect(body.message).toBe("어떻게 써요?");
    expect(body.history.map((t) => t.content)).toEqual(["2", "3", "4", "5", "6", "7"].map((c) => c.repeat(1000)));
  });

  it("앞 대화를 자를 때 이모지를 반으로 자르지 않는다", async () => {
    const calls = stubApi(() => ({ answer: "서버 답" }));
    const { askGuide } = await import("./guide");
    await askGuide("하나", [{ role: "assistant", content: `${"가".repeat(999)}😀끝` }]);
    const body = calls[0].body as { history: { content: string }[] };
    expect(body.history[0].content).toBe(`${"가".repeat(999)}😀`);
  });

  it("서버가 답하지 못하면 준비된 답을 쓰고, 없으면 에러를 던진다", async () => {
    stubApi(() => notFound());
    const { askGuide } = await import("./guide");
    expect(await askGuide("무료야?")).toContain("무료");
    await expect(askGuide("오늘 날씨 어때?")).rejects.toMatchObject({ status: 404 });
  });
});
