import { cn } from '@/lib/cn';

/** ICP 备案号（工信部） */
const ICP_NUMBER = '皖ICP备2026049123号-1';
const ICP_HREF = 'https://beian.miit.gov.cn/';

/** 公安联网备案号 */
const POLICE_RECORD_HREF =
  'https://beian.mps.gov.cn/#/query/webSearch?code=34120302001616';
const POLICE_RECORD_TEXT = '皖公网安备34120302001616号';

/**
 * 页面底部的 ICP 备案号：工信部图标 + 备案号，整块是一个外链。
 * 首页、下载页放在 SiteFooter，文档页放在 DocsBody 之后。
 */
export function IcpFiling({ className }: { className?: string }) {
  return (
    <a
      href={ICP_HREF}
      target="_blank"
      rel="noopener noreferrer"
      title="工业和信息化部政务服务平台 · 备案查询"
      className={cn(
        'inline-flex items-center gap-1.5 text-xs text-fd-muted-foreground transition-colors hover:text-fd-foreground',
        className,
      )}
    >
      <img
        src="/beian.png"
        alt=""
        width={16}
        height={16}
        loading="lazy"
        className="size-4 shrink-0 rounded-[2px] object-contain"
      />
      <span>{ICP_NUMBER}</span>
    </a>
  );
}

/**
 * 公安联网备案号：文案、地址与属性按要求固定不变。
 */
export function PoliceFiling({ className }: { className?: string }) {
  return (
    <a
      href={POLICE_RECORD_HREF}
      rel="noreferrer"
      target="_blank"
      className={cn(
        'inline-flex items-center gap-1.5 text-xs text-fd-muted-foreground transition-colors hover:text-fd-foreground',
        className,
      )}
    >
      <img
        src="/beian-gongan.png"
        alt=""
        width={16}
        height={16}
        loading="lazy"
        className="size-4 shrink-0 rounded-[2px] object-contain"
      />
      <span>{POLICE_RECORD_TEXT}</span>
    </a>
  );
}

/**
 * 文档页底部的分隔线：ICP 备案号 + 公安联网备案号（不显示 CDN 标识），
 * 作为 DocsPage `footer.children` 传入，排在上一篇/下一篇之后，处于页面最底部。
 */
export function IcpFilingStrip({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-fd-border pt-6',
        className,
      )}
    >
      <IcpFiling />
      <PoliceFiling />
    </div>
  );
}
