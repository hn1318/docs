'use client';

import { useEffect, useMemo, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Copy, Loader2, Play } from 'lucide-react';
import { cn } from '@/lib/cn';
import { DEFAULT_BASE_URL, getEndpoint, type ApiEndpoint } from '@/lib/hweather-api';

const BASE_KEY = 'hweather:docs:base';
const API_KEY = 'hweather:docs:key';
const CONFIG_EVENT = 'hweather:config';

type Result =
  | {
      kind: 'response';
      status: number;
      ms: number;
      bytes: number;
      text: string;
      remaining: string | null;
    }
  | { kind: 'error'; message: string }
  | { kind: 'sample'; text: string; note?: string };

interface Copy {
  headers: Record<string, string>;
  url: string;
  method: string;
  body?: string;
}

/** 读取共享配置（接口地址 / 密钥），并让同页多个 playground 保持同步。 */
function useSharedConfig() {
  const [base, setBase] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const read = () => {
      setBase(localStorage.getItem(BASE_KEY) || DEFAULT_BASE_URL);
      setApiKey(localStorage.getItem(API_KEY) || '');
    };
    read();
    setReady(true);
    window.addEventListener(CONFIG_EVENT, read);
    return () => window.removeEventListener(CONFIG_EVENT, read);
  }, []);

  const update = (next: { base?: string; apiKey?: string }) => {
    if (next.base !== undefined) {
      const value = next.base.trim() || DEFAULT_BASE_URL;
      localStorage.setItem(BASE_KEY, value);
      setBase(value);
    }
    if (next.apiKey !== undefined) {
      localStorage.setItem(API_KEY, next.apiKey.trim());
      setApiKey(next.apiKey.trim());
    }
    window.dispatchEvent(new Event(CONFIG_EVENT));
  };

  return { base: base || DEFAULT_BASE_URL, apiKey, ready, update };
}

function buildRequest(endpoint: ApiEndpoint, values: Record<string, string>, base: string) {
  const query: string[] = [];
  let path = endpoint.path;

  for (const param of endpoint.params ?? []) {
    const value = (values[param.name] ?? '').trim();
    if (path.includes(`{${param.name}}`)) {
      path = path.replace(`{${param.name}}`, encodeURIComponent(value));
    } else if (value) {
      query.push(`${encodeURIComponent(param.name)}=${encodeURIComponent(value)}`);
    }
  }

  const origin = base.replace(/\/+$/, '');
  return `${origin}${path}${query.length ? `?${query.join('&')}` : ''}`;
}

function authHeaders(apiKey: string): Record<string, string> {
  if (!apiKey) return {};
  // hw_live_ 开头当 API Key，其余当登录令牌
  return apiKey.startsWith('hw_live_')
    ? { 'X-API-Key': apiKey }
    : { Authorization: apiKey };
}

const METHOD_STYLE: Record<string, string> = {
  GET: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  POST: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
  DELETE: 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400',
};

export function ApiPlayground({ id, className }: { id: string; className?: string }) {
  const endpoint = getEndpoint(id);
  const zh = (usePathname() ?? '').startsWith('/zh');
  const { base, apiKey, ready, update } = useSharedConfig();

  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const param of endpoint?.params ?? []) init[param.name] = param.defaultValue ?? '';
    return init;
  });
  const [body, setBody] = useState(endpoint?.body ?? '');
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState(false);
  const [copied, setCopied] = useState(false);

  const t = useMemo(
    () =>
      zh
        ? {
            try: '试一试',
            send: '发送请求',
            sending: '请求中',
            copy: '复制 cURL',
            copied: '已复制',
            sample: '示例响应',
            settings: '连接设置',
            baseUrl: '接口地址',
            apiKey: 'API Key（留空则匿名）',
            params: '请求参数',
            body: '请求体',
            status: '状态',
            time: '耗时',
            quota: '剩余配额',
            copyResult: '复制',
            anonymous: '匿名',
            failTitle: '请求没有拿到响应',
            failHint:
              '静态站点直连 API 时，浏览器会按跨域规则拦截（接口需要返回 Access-Control-Allow-Origin）。可以先用「示例响应」看结构，或用下面的 cURL 在命令行验证；后端开放 CORS 后即可直接在页面里调用。',
            timeout: '20 秒内没有响应，请稍后重试。',
          }
        : {
            try: 'Try it',
            send: 'Send request',
            sending: 'Sending',
            copy: 'Copy cURL',
            copied: 'Copied',
            sample: 'Sample response',
            settings: 'Connection',
            baseUrl: 'Base URL',
            apiKey: 'API Key (empty = anonymous)',
            params: 'Parameters',
            body: 'Request body',
            status: 'Status',
            time: 'Time',
            quota: 'Quota left',
            copyResult: 'Copy',
            anonymous: 'anonymous',
            failTitle: 'No response',
            failHint:
              'A static site calling the API cross-origin is blocked by the browser unless the API returns Access-Control-Allow-Origin. Use “Sample response” to see the shape, or run the generated cURL in a terminal. Enabling CORS on the API makes this panel fully live.',
            timeout: 'No response within 20s. Please retry.',
          },
    [zh],
  );

  const url = endpoint ? buildRequest(endpoint, values, base) : '';

  if (!endpoint) {
    return (
      <div className={cn('not-prose rounded-lg border border-dashed p-4 text-sm', className)}>
        Unknown endpoint: {id}
      </div>
    );
  }

  const request: Copy = {
    url,
    method: endpoint.method,
    headers: { Accept: 'application/json', ...authHeaders(apiKey) },
    body: endpoint.method === 'GET' ? undefined : body,
  };

  const curl = buildCurl(request, apiKey);

  async function send() {
    setPending(true);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    const started = performance.now();

    try {
      const response = await fetch(request.url, {
        method: request.method,
        headers: request.body
          ? { ...request.headers, 'Content-Type': 'application/json' }
          : request.headers,
        body: request.body || undefined,
        signal: controller.signal,
      });
      const text = await response.text();
      let pretty = text;
      try {
        pretty = JSON.stringify(JSON.parse(text), null, 2);
      } catch {
        /* 非 JSON 原样展示 */
      }
      setResult({
        kind: 'response',
        status: response.status,
        ms: Math.round(performance.now() - started),
        bytes: new Blob([text]).size,
        text: pretty,
        remaining: response.headers.get('X-RateLimit-Remaining'),
      });
    } catch (error) {
      const aborted = error instanceof Error && error.name === 'AbortError';
      setResult({ kind: 'error', message: aborted ? t.timeout : String(error) });
    } finally {
      window.clearTimeout(timer);
      setPending(false);
    }
  }

  async function copy(text: string, mark: () => void) {
    try {
      await navigator.clipboard.writeText(text);
      mark();
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* 非 https 或没有权限时静默失败 */
    }
  }

  return (
    <div
      data-api-playground={endpoint.id}
      className={cn(
        'not-prose my-5 overflow-hidden rounded-xl border bg-fd-card text-[13px] shadow-xs',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b px-3 py-2">
        <span
          className={cn(
            'rounded border px-1.5 py-0.5 font-mono text-[10.5px] font-semibold',
            METHOD_STYLE[endpoint.method],
          )}
        >
          {endpoint.method}
        </span>
        <code className="truncate font-mono text-[12px] text-fd-foreground">{endpoint.path}</code>
        <span className="ml-auto text-[11px] tracking-wide text-fd-muted-foreground">{t.try}</span>
      </div>

      <div className="space-y-3 p-3">
        {endpoint.params?.length ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {endpoint.params.map((param) => (
              <label key={param.name} className="space-y-1">
                <span className="block font-mono text-[11px] text-fd-muted-foreground">
                  {param.name}
                  {param.required ? <span className="text-rose-500"> *</span> : null}
                </span>
                {param.type === 'select' ? (
                  <select
                    value={values[param.name] ?? ''}
                    onChange={(event) =>
                      setValues((prev) => ({ ...prev, [param.name]: event.target.value }))
                    }
                    className="w-full rounded-md border bg-fd-background px-2 py-1.5 font-mono text-[12px] outline-none focus:border-fd-primary"
                  >
                    {param.options?.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type={param.type === 'number' ? 'number' : 'text'}
                    step={param.step}
                    value={values[param.name] ?? ''}
                    placeholder={param.placeholder}
                    onChange={(event) =>
                      setValues((prev) => ({ ...prev, [param.name]: event.target.value }))
                    }
                    spellCheck={false}
                    className="w-full rounded-md border bg-fd-background px-2 py-1.5 font-mono text-[12px] outline-none focus:border-fd-primary"
                  />
                )}
                {param.desc ? (
                  <span className="block text-[11px] leading-snug text-fd-muted-foreground">
                    {param.desc}
                  </span>
                ) : null}
              </label>
            ))}
          </div>
        ) : null}

        {endpoint.body ? (
          <label className="block space-y-1">
            <span className="block font-mono text-[11px] text-fd-muted-foreground">
              {t.body} · application/json
            </span>
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={4}
              spellCheck={false}
              className="w-full rounded-md border bg-fd-background px-2 py-1.5 font-mono text-[12px] leading-relaxed outline-none focus:border-fd-primary"
            />
          </label>
        ) : null}

        <details className="rounded-md border bg-fd-background/60 px-2.5 py-1.5">
          <summary className="cursor-pointer select-none text-[11.5px] text-fd-muted-foreground">
            {t.settings} · <span className="font-mono">{base}</span>
            {ready && !apiKey ? ` · ${t.anonymous}` : null}
          </summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-fd-muted-foreground">
                {t.baseUrl}
              </span>
              <input
                key={base}
                defaultValue={base}
                onBlur={(event) => update({ base: event.target.value })}
                spellCheck={false}
                className="w-full rounded-md border bg-fd-background px-2 py-1.5 font-mono text-[12px] outline-none focus:border-fd-primary"
              />
            </label>
            <label className="space-y-1">
              <span className="block font-mono text-[11px] text-fd-muted-foreground">
                {t.apiKey}
              </span>
              <input
                key={apiKey}
                defaultValue={apiKey}
                onBlur={(event) => update({ apiKey: event.target.value })}
                placeholder="hw_live_…"
                spellCheck={false}
                className="w-full rounded-md border bg-fd-background px-2 py-1.5 font-mono text-[12px] outline-none focus:border-fd-primary"
              />
            </label>
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={send}
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-md bg-fd-primary px-3 py-1.5 text-[12.5px] font-medium text-fd-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {pending ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Play className="size-3.5" />
            )}
            {pending ? t.sending : t.send}
          </button>
          <button
            type="button"
            onClick={() => copy(curl, () => setCopied(true))}
            className="inline-flex items-center gap-1.5 rounded-md border bg-fd-background px-3 py-1.5 text-[12.5px] text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground"
          >
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copied ? t.copied : t.copy}
          </button>
          <button
            type="button"
            onClick={() =>
              setResult({
                kind: 'sample',
                text: JSON.stringify(endpoint.sample, null, 2),
                note: endpoint.sampleNote,
              })
            }
            className="rounded-md border bg-fd-background px-3 py-1.5 text-[12.5px] text-fd-muted-foreground transition-colors hover:bg-fd-accent hover:text-fd-foreground"
          >
            {t.sample}
          </button>
        </div>

        <div aria-live="polite">
          {result?.kind === 'response' ? (
            <div className="overflow-hidden rounded-lg border">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b bg-fd-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-fd-muted-foreground">
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 font-semibold',
                    result.status < 300
                      ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      : 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
                  )}
                >
                  {result.status}
                </span>
                <span>{result.ms} ms</span>
                <span>
                  {result.bytes < 1024
                    ? `${result.bytes} B`
                    : `${(result.bytes / 1024).toFixed(1)} KB`}
                </span>
                {result.remaining ? (
                  <span>
                    {t.quota} {result.remaining}
                  </span>
                ) : null}
                <button
                  type="button"
                  onClick={() => copy(result.text, () => undefined)}
                  className="ml-auto rounded px-1.5 py-0.5 transition-colors hover:bg-fd-accent hover:text-fd-foreground"
                >
                  {t.copyResult}
                </button>
              </div>
              <pre className="max-h-80 overflow-auto p-2.5 font-mono text-[11.5px] leading-relaxed">
                {result.text}
              </pre>
            </div>
          ) : null}

          {result?.kind === 'sample' ? (
            <div className="overflow-hidden rounded-lg border">
              <div className="flex flex-wrap items-center gap-x-3 border-b bg-fd-muted/40 px-2.5 py-1.5 font-mono text-[11px] text-fd-muted-foreground">
                <span className="rounded bg-fd-primary/10 px-1.5 py-0.5 font-semibold text-fd-primary">
                  sample
                </span>
                <span>{result.note ?? '2026-12-04'}</span>
              </div>
              <pre className="max-h-80 overflow-auto p-2.5 font-mono text-[11.5px] leading-relaxed">
                {result.text}
              </pre>
            </div>
          ) : null}

          {result?.kind === 'error' ? (
            <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3">
              <p className="text-[12.5px] font-medium text-amber-700 dark:text-amber-400">
                {t.failTitle}
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-fd-muted-foreground">
                {t.failHint}
              </p>
              <p className="mt-1.5 font-mono text-[11px] break-all text-fd-muted-foreground">
                {result.message}
              </p>
              <pre className="mt-2 overflow-auto rounded border bg-fd-background p-2 font-mono text-[11px] text-fd-muted-foreground">
                {curl}
              </pre>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function buildCurl(request: Copy, apiKey: string) {
  const lines = [`curl -X ${request.method} "${request.url}"`];
  for (const [name, value] of Object.entries(request.headers)) {
    if (name === 'Accept') continue;
    lines.push(`  -H "${name}: ${value}"`);
  }
  if (!apiKey && !request.headers.Authorization && !request.headers['X-API-Key']) {
    lines.push('  -H "X-API-Key: hw_live_你的密钥"');
  }
  if (request.body) {
    lines.push(`  -H "Content-Type: application/json"`);
    lines.push(`  -d '${request.body.replace(/\s*\n\s*/g, ' ')}'`);
  }
  return lines.join(' \\\n');
}
