'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

/**
 * 站点当前由哪个边缘网络在提供服务。
 * `MakerStudio` 是直连源站（或本地预览、未知 CDN）时的兜底值。
 */
type CdnName = 'Cloudflare' | 'ESA' | 'EdgeOne' | 'MakerStudio';

const FALLBACK: CdnName = 'MakerStudio';

function hasHeaderPrefix(headers: Headers, prefix: string) {
  for (const key of headers.keys()) {
    if (key.startsWith(prefix)) return true;
  }
  return false;
}

/**
 * 按响应头识别 CDN。静态导出无法在构建期知道请求落在哪个边缘节点，
 * 所以由浏览器对当前地址发一次 HEAD（拿不到再用 GET），看回包的头：
 *
 * - Cloudflare：`cf-ray` / `cf-cache-status` / `server: cloudflare`
 * - 阿里云 ESA：`eagleid` / `ali-swift-global-savetime` / `x-esa-*`
 * - 腾讯 EdgeOne：`eo-cache-status` / `eo-log-uuid` / `eo-*` / `server: edgeone`
 */
export function detectCdn(headers: Headers): CdnName[] {
  const names: CdnName[] = [];
  const server = (headers.get('server') ?? '').toLowerCase();

  if (
    headers.has('cf-ray') ||
    headers.has('cf-cache-status') ||
    headers.has('cf-apo-via') ||
    server.includes('cloudflare')
  ) {
    names.push('Cloudflare');
  }

  if (
    headers.has('eagleid') ||
    headers.has('ali-swift-global-savetime') ||
    hasHeaderPrefix(headers, 'x-esa-') ||
    hasHeaderPrefix(headers, 'esa-')
  ) {
    names.push('ESA');
  }

  if (
    headers.has('eo-cache-status') ||
    headers.has('eo-log-uuid') ||
    headers.has('eo-cache-key') ||
    hasHeaderPrefix(headers, 'eo-') ||
    server.includes('edgeone')
  ) {
    names.push('EdgeOne');
  }

  return names;
}

/**
 * 页脚的 "CDN by ..."：每次进入页面时探测一次当前响应的边缘标识，
 * 命中多个时按逗号拼接，一个都没命中时显示 MakerStudio（源站）。
 */
export function CdnBy({ className }: { className?: string }) {
  const pathname = usePathname();
  const [names, setNames] = useState<CdnName[]>([FALLBACK]);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    async function probe() {
      try {
        let response = await fetch(window.location.href, {
          method: 'HEAD',
          cache: 'no-store',
          signal: controller.signal,
        });
        if (!response.ok) {
          response = await fetch(window.location.href, {
            method: 'GET',
            cache: 'no-store',
            signal: controller.signal,
          });
          void response.body?.cancel();
        }
        if (cancelled) return;
        const found = detectCdn(response.headers);
        setNames(found.length > 0 ? found : [FALLBACK]);
      } catch {
        if (!cancelled) setNames([FALLBACK]);
      }
    }

    void probe();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [pathname]);

  return <p className={cn(className)}>CDN by {names.join(', ')}</p>;
}
