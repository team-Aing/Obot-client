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
  it("로그인은 /auth/{github|datagsm}/login 으로 보낸다", async () => {
    stubApi(() => ({}));
    const { getLoginUrl } = await import("./user");
    expect(getLoginUrl("github")).toBe(`${TEST_BASE}/auth/github/login`);
    expect(getLoginUrl("datagsm")).toBe(`${TEST_BASE}/auth/datagsm/login`);
  });

  it("GET /users/me 를 화면용 User 로 바꾼다", async () => {
    stubApi(() => ({ user_id: "u_1", github_login: "taeyeon", avatar_url: "https://a/1.png", role: "admin" }));
    const { getMe } = await import("./user");
    expect(await getMe()).toEqual({ id: "u_1", name: "taeyeon", avatarUrl: "https://a/1.png", role: "admin" });
  });

  it("role 이 없으면 일반 사용자로 본다", async () => {
    stubApi(() => ({ user_id: "u_1", github_login: "taeyeon" }));
    const { getMe } = await import("./user");
    expect((await getMe()).role).toBe("user");
  });

  it("설정은 /users/me/settings · /github/installations · 목록 개수를 합친다", async () => {
    const calls = stubApi(({ path }) => {
      if (path === "/users/me/settings")
        return { default_embedding: "obot", default_llm: "openai", default_branch: "obot/setup" };
      if (path === "/github/installations")
        return { installations: [{ account: "acme", repo_count: 3, url: "https://github.com/acme" }] };
      if (path === "/rags") return { rag_count: 2, document_count: 5, rags: [] };
      if (path === "/bots") return { pending_count: 0, bots: [{ bot_id: "b1" }, { bot_id: "b2" }] };
    });
    const { getSettings } = await import("./user");
    expect(await getSettings()).toEqual({
      github: [{ login: "acme", repoCount: 3, url: "https://github.com/acme" }],
      defaults: { embedding: "OBot", llm: "GPT", branchName: "obot/setup" },
      embedTokens: [],
      counts: { rags: 2, documents: 5, bots: 2 },
    });
    expect(calls.map((c) => c.path).sort()).toEqual(["/bots", "/github/installations", "/rags", "/users/me/settings"]);
  });

  it("기본값 수정은 PATCH /users/me/settings 로 바꿀 필드만 보낸다", async () => {
    const calls = stubApi(() => ({ default_embedding: "obot", default_llm: "claude", default_branch: "obot/setup" }));
    const { updateBotDefaults } = await import("./user");
    const defaults = await updateBotDefaults({ llm: "Claude" });
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/users/me/settings", body: { default_llm: "claude" } });
    expect(defaults).toEqual({ embedding: "OBot", llm: "Claude", branchName: "obot/setup" });
  });

  it("OBot LLM 은 obot 으로 보낸다", async () => {
    const calls = stubApi(() => ({ default_embedding: "obot", default_llm: "obot", default_branch: "obot/setup" }));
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
  it("레포 목록은 repos 배열을 풀어 준다", async () => {
    stubApi(() => ({
      repos: [{ full_name: "acme/shop-api", language: "Python", has_app: true, pushed_at: "2026-12-01", default_branch: "main" }],
    }));
    const { getRepos } = await import("./repo");
    expect(await getRepos()).toEqual([
      { fullName: "acme/shop-api", language: "Python", hasApp: true, pushedAt: "2026-12-01", defaultBranch: "main" },
    ]);
  });

  it("브랜치 사용 가능 여부는 브랜치 목록에 없는지로 본다", async () => {
    const calls = stubApi(() => ({ branches: ["main", "dev"] }));
    const { isBranchAvailable } = await import("./repo");
    expect(await isBranchAvailable("acme/shop-api", "dev")).toBe(false);
    expect(await isBranchAvailable("acme/shop-api", "obot/new")).toBe(true);
    expect(calls[0]).toMatchObject({ method: "GET", path: "/github/repos/acme/shop-api/branches" });
  });
});

const rawRag = {
  rag_id: "rag_8f2k",
  name: "상품 안내",
  repo: "acme/shop-api",
  branch: "main",
  embedding_mode: "obot",
  status: "merged",
  pr_number: 12,
  created_at: "2026-12-01T00:00:00Z",
  documents: [{ doc_id: "doc_1", name: "상품 목록", slug: "products", file_name: "products.csv", record_count: 128, status: "ok" }],
};

describe("RAG", () => {
  it("목록은 rags 배열을 풀고 rag_id · embedding_mode · doc_id 를 바꾼다", async () => {
    stubApi(() => ({ rag_count: 1, document_count: 1, rags: [rawRag] }));
    const { getRags } = await import("./rag");
    const [rag] = await getRags();
    expect(rag).toMatchObject({ id: "rag_8f2k", embedding: "obot", prNumber: 12, status: "merged" });
    expect(rag.documents[0]).toMatchObject({ id: "doc_1", fileName: "products.csv", recordCount: 128, status: "ok" });
  });

  it("상세가 404 면 null", async () => {
    stubApi(() => notFound());
    const { getRag } = await import("./rag");
    expect(await getRag("nope")).toBeNull();
  });

  it("문서 추가는 multipart files[] · names[] 로 올린다", async () => {
    const calls = stubApi(() => ({ documents: [{ doc_id: "doc_9", name: "반품 정책", slug: "returns", file_name: "returns.csv", record_count: 18 }] }));
    const { addRagDocument } = await import("./rag");
    const file = new File(["a,b"], "returns.csv");
    const doc = await addRagDocument("rag_1", { name: "반품 정책", fileName: "returns.csv", recordCount: 18, file });
    const form = calls[0].body as FormData;
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/documents" });
    expect(form.getAll("files[]")).toEqual([file]);
    expect(form.getAll("names[]")).toEqual(["반품 정책"]);
    expect(doc).toMatchObject({ id: "doc_9", slug: "returns", recordCount: 18 });
  });

  it("문서 교체는 PUT multipart file 로 보낸다", async () => {
    const calls = stubApi(() => ({ doc_id: "doc_1", status: "ok", file_name: "new.csv", record_count: 7 }));
    const { replaceRagDocument } = await import("./rag");
    const file = new File(["a"], "new.csv");
    expect(await replaceRagDocument("rag_1", "doc_1", { fileName: "new.csv", recordCount: 7, file })).toEqual({
      fileName: "new.csv",
      recordCount: 7,
    });
    expect(calls[0]).toMatchObject({ method: "PUT", path: "/rags/rag_1/documents/doc_1" });
    expect((calls[0].body as FormData).get("file")).toBe(file);
  });

  it("변경사항 PR 은 pull-requests 로 만들고, 열릴 때까지 상태를 조회해 번호를 돌려준다", async () => {
    vi.useFakeTimers();
    let polls = 0;
    const calls = stubApi(({ method, path }) => {
      if (method === "POST") return Response.json({ pr_id: "pr_31", status: "processing" }, { status: 202 });
      if (path === "/pull-requests/pr_31") return ++polls < 2 ? { pr_id: "pr_31", status: "processing" } : { pr_id: "pr_31", status: "open", pr_number: 31 };
    });
    const { sendRagChanges } = await import("./rag");
    const result = sendRagChanges("rag_1");
    await vi.runAllTimersAsync();
    expect(await result).toEqual({ prNumber: 31 });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/pull-requests", body: { type: "update" } });
  });

  it("PR 상태가 failed 면 에러", async () => {
    vi.useFakeTimers();
    stubApi(({ method }) =>
      method === "POST" ? Response.json({ pr_id: "pr_1", status: "processing" }, { status: 202 }) : { pr_id: "pr_1", status: "failed" },
    );
    const { sendRagChanges } = await import("./rag");
    const result = sendRagChanges("rag_1").catch((e: unknown) => e);
    await vi.runAllTimersAsync();
    expect(await result).toBeInstanceOf(Error);
  });

  it("키 재발급은 POST /rags/{id}/api-key/rotate", async () => {
    const calls = stubApi(() => ({ key: "obk_live_aaaabbbbccccdddd", revoked_at: "2026-12-10" }));
    const { reissueEmbedKey } = await import("./rag");
    expect(await reissueEmbedKey("rag_1")).toEqual({ key: "obk_live_aaaabbbbccccdddd", masked: "obk_live_aaaa••••••••dddd" });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_1/api-key/rotate" });
  });
});

const rawBot = {
  bot_id: "bot_5",
  name: "쇼핑 도우미",
  slug: "shopping",
  rag_id: "rag_8f2k",
  document_ids: ["doc_1"],
  role: "상품 안내",
  tone: "friendly",
  language: "한국어",
  system_prompt: "너는 쇼핑 도우미야.",
  status: "merged",
  updated_at: "2026-12-01T00:00:00Z",
};

describe("봇", () => {
  it("목록은 bots 배열을 풀고 bot_id · system_prompt 를 바꾼다", async () => {
    stubApi(() => ({ pending_count: 0, bots: [rawBot] }));
    const { getBots } = await import("./bot");
    expect(await getBots()).toEqual([
      {
        id: "bot_5",
        name: "쇼핑 도우미",
        slug: "shopping",
        ragId: "rag_8f2k",
        documentIds: ["doc_1"],
        role: "상품 안내",
        tone: "friendly",
        language: "한국어",
        prompt: "너는 쇼핑 도우미야.",
        status: "merged",
        updatedAt: "2026-12-01T00:00:00Z",
      },
    ]);
  });

  it("상세가 404 면 null", async () => {
    stubApi(() => notFound());
    const { getBot } = await import("./bot");
    expect(await getBot("nope")).toBeNull();
  });

  it("프롬프트 초안은 POST /bots/prompt-draft → system_prompt", async () => {
    const calls = stubApi(() => ({ system_prompt: "너는 쇼핑 도우미야." }));
    const { generatePrompt } = await import("./bot");
    const prompt = await generatePrompt({ name: "쇼핑 도우미", role: "안내", documentNames: ["상품 목록"], tone: "friendly", language: "한국어" });
    expect(prompt).toBe("너는 쇼핑 도우미야.");
    expect(calls[0]).toMatchObject({
      method: "POST",
      path: "/bots/prompt-draft",
      body: { name: "쇼핑 도우미", role: "안내", document_names: ["상품 목록"], tone: "friendly", language: "한국어" },
    });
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

  it("새 봇은 POST /bots 로 slug · system_prompt 와 함께 저장한다", async () => {
    const calls = stubApi(() => Response.json(rawBot, { status: 201 }));
    const { saveBot } = await import("./bot");
    expect(await saveBot(input)).toMatchObject({ id: "bot_5" });
    expect(calls[0]).toMatchObject({
      method: "POST",
      path: "/bots",
      body: { name: "반품 도우미", slug: "banpum-doumi", rag_id: "rag_1", system_prompt: "너는 반품 도우미야." },
    });
  });

  it("봇 수정은 PATCH /bots/{id}", async () => {
    const calls = stubApi(() => rawBot);
    const { saveBot } = await import("./bot");
    await saveBot({ ...input, id: "bot_5" });
    expect(calls[0]).toMatchObject({ method: "PATCH", path: "/bots/bot_5", body: { system_prompt: "너는 반품 도우미야." } });
  });

  it("봇 PR 은 연결된 RAG 의 pull-requests 로 보낸다", async () => {
    vi.useFakeTimers();
    const calls = stubApi(({ method }) =>
      method === "POST"
        ? Response.json({ pr_id: "pr_40", status: "processing" }, { status: 202 })
        : { pr_id: "pr_40", status: "open", pr_number: 40 },
    );
    const { sendBotPr } = await import("./bot");
    const result = sendBotPr({ id: "bot_5", ragId: "rag_8f2k" });
    await vi.runAllTimersAsync();
    expect(await result).toEqual({ prNumber: 40 });
    expect(calls[0]).toMatchObject({ method: "POST", path: "/rags/rag_8f2k/pull-requests", body: { type: "update", bot_id: "bot_5" } });
  });
});

describe("관리자", () => {
  it("통계와 최근 목록을 /admin/stats · /admin/recent 에서 합친다", async () => {
    const calls = stubApi(({ path }) => {
      if (path.startsWith("/admin/stats"))
        return { period: "30d", users: 120, rags: 40, documents: 300, bots: 25, pull_requests: 60, embed_tokens: 81000 };
      if (path.startsWith("/admin/recent"))
        return {
          rags: [{ rag_id: "r1", name: "상품 안내", user: "acme", document_count: 3, embedding_mode: "user", created_at: "2026-12-01" }],
          bots: [{ bot_id: "b1", name: "쇼핑 도우미", user: "acme", rag_name: "상품 안내", created_at: "2026-12-02" }],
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
      recentRags: [{ id: "r1", name: "상품 안내", owner: "acme", documentCount: 3, embedding: "user", createdAt: "2026-12-01" }],
      recentBots: [{ id: "b1", name: "쇼핑 도우미", owner: "acme", ragName: "상품 안내", createdAt: "2026-12-02" }],
    });
    expect(calls.map((c) => c.path).sort()).toEqual(["/admin/recent?limit=10", "/admin/stats?period=30d"]);
  });
});
