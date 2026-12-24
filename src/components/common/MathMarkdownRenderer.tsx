import React from 'react';
import Markdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

interface MathMarkdownRendererProps {
  content?: string;
  className?: string;
  inline?: boolean;
}

/**
 * Pre-processes text to ensure consistent LaTeX delimiters for remark-math:
 * 1. Converts \[ ... \] to $$ ... $$ (display math)
 * 2. Converts \( ... \) to $ ... $ (inline math)
 * 3. Normalizes unicode superscripts (², ³, ⁿ) to standard LaTeX exponents (^2, ^3, ^n) strictly in mathematical contexts
 * 4. Normalizes linebreaks inside math expressions to prevent broken blocks
 */
function normalizeMathDelimiters(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';

  let text = raw;

  // Convert display math \[ ... \] to $$ ... $$
  text = text.replace(/\\\[([\s\S]*?)\\\]/g, (_, math) => `\n$$\n${math.trim()}\n$$\n`);

  // Convert inline math \( ... \) to $ ... $
  text = text.replace(/\\\(([\s\S]*?)\\\)/g, (_, math) => `$${math.trim()}$`);

  // Unicode superscript character map
  const unicodeSuperscriptMap: Record<string, string> = {
    '²': '^2',
    '³': '^3',
    '¹': '^1',
    '⁰': '^0',
    '⁴': '^4',
    '⁵': '^5',
    '⁶': '^6',
    '⁷': '^7',
    '⁸': '^8',
    '⁹': '^9',
    'ⁿ': '^n',
    '⁺': '^+',
    '⁻': '^-',
  };

  const replaceSuperscripts = (str: string) =>
    str.replace(/[²³¹⁰⁴⁵⁶⁷⁸⁹ⁿ⁺⁻]/g, (char) => unicodeSuperscriptMap[char] || char);

  // Convert \frac and \tfrac to \dfrac so KaTeX renders full-size numerators & denominators
  // using KaTeX's native display-fraction geometry (zero bar overlap, crisp matching font size).
  const upgradeFractions = (str: string) =>
    str.replace(/\\(?:t?frac)(?=\s*\{)/g, '\\dfrac');

  const formatMathBody = (str: string) => upgradeFractions(replaceSuperscripts(str));

  // 1. Normalize unicode superscripts & fractions inside block math $$...$$
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_, math) => `$$${formatMathBody(math)}$$`);

  // 2. Normalize unicode superscripts & fractions inside inline math $...$
  text = text.replace(/\$([^\$\n]+?)\$/g, (_, math) => `$${formatMathBody(math)}$`);

  // 3. Normalize isolated math variables with superscripts (e.g. x², y³, aⁿ, (x+1/x)³) outside $ delimiters
  text = text.replace(/([a-zA-Z0-9\)\}\]][²³¹⁰⁴⁵⁶⁷⁸⁹ⁿ⁺⁻]+)/g, (match) => {
    return `$${replaceSuperscripts(match)}$`;
  });

  // Ensure standalone $$ are on their own lines for remark-math to properly identify block math
  text = text.replace(
    /([^\n])\$\$([^\n]+?)\$\$([^\n])/g,
    (_m, before, math, after) => `${before}\n\n$$\n${String(math).trim()}\n$$\n\n${after}`
  );

  return text;
}

export const MathMarkdownRenderer: React.FC<MathMarkdownRendererProps> = React.memo(({
  content = '',
  className = '',
  inline = false,
}) => {
  if (!content) return null;

  const normalized = normalizeMathDelimiters(content);

  const WrapperTag = inline ? 'span' : 'div';
  const wrapperClass = inline
    ? `math-markdown-content math-markdown-inline inline max-w-full align-middle ${className}`
    : `math-markdown-content max-w-full overflow-x-auto overflow-y-visible leading-[1.85] ${className}`;

  return (
    <WrapperTag className={wrapperClass}>
      <Markdown
        remarkPlugins={[remarkMath]}
        rehypePlugins={[
          [
            rehypeKatex,
            {
              throwOnError: false,
              errorColor: '#e11d48',
              strict: false,
              trust: false,
            },
          ],
        ]}
        components={{
          p: ({ children }) =>
            inline ? (
              <span className="inline leading-[inherit] font-hind">{children}</span>
            ) : (
              <p className="my-1.5 leading-[1.65] font-hind break-normal">{children}</p>
            ),
          h1: ({ children }) => (
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white mt-4 mb-2 pb-1 border-b border-slate-200 dark:border-slate-700">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 mt-3.5 mb-1.5 pb-0.5 border-b border-slate-100 dark:border-slate-800">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="text-xs sm:text-sm font-bold text-blue-900 dark:text-blue-300 mt-3 mb-1">
              {children}
            </h3>
          ),
          h4: ({ children }) => (
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-2 mb-1">
              {children}
            </h4>
          ),
          ul: ({ children }) => (
            <ul className="list-disc pl-5 my-2 space-y-1 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-hind">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal pl-5 my-2 space-y-1 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-hind">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="leading-relaxed font-hind pl-1 my-0.5">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-slate-900 dark:text-white">{children}</strong>
          ),
          em: ({ children }) => <em className="italic text-slate-800 dark:text-slate-200">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="border-l-4 border-blue-500 pl-3.5 py-1.5 my-2.5 bg-blue-50/70 dark:bg-blue-950/40 rounded-r-xl text-slate-700 dark:text-slate-200 italic text-xs sm:text-sm font-hind">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-3.5 border-slate-200 dark:border-slate-700" />,
          table: ({ children }) => (
            <div className="overflow-x-auto my-3 rounded-xl border border-slate-200 dark:border-slate-700">
              <table className="min-w-full divide-y divide-slate-200 dark:divide-slate-700 text-xs text-left">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="bg-slate-100 dark:bg-slate-800 px-3 py-2 font-bold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="px-3 py-2 text-slate-700 dark:text-slate-200 border-b border-slate-100 dark:border-slate-800 font-hind">
              {children}
            </td>
          ),
          code: ({ className: codeClassName, children }) => {
            const isCodeBlock = codeClassName && codeClassName.includes('language-');
            if (isCodeBlock) {
              return (
                <div className="my-2.5 rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono overflow-x-auto border border-slate-800 shadow-inner">
                  <code>{children}</code>
                </div>
              );
            }
            return (
              <code className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-300 font-mono text-[11px] sm:text-xs rounded-md border border-slate-200 dark:border-slate-700 font-medium">
                {children}
              </code>
            );
          },
        }}
      >
        {normalized}
      </Markdown>
    </WrapperTag>
  );
});
