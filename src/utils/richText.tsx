import React from 'react'

// Lightweight inline formatter for plain strings in profile.ts:
// Supports [label](https://url), **bold**, and `monospace` tokens without needing JSX in data files.
export function renderInlineText(text: string): React.ReactNode[] {
  const tokens = text.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((token, idx) => {
    const linkMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/)
    if (linkMatch) {
      const [, label, href] = linkMatch
      return (
        <a
          key={idx}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-[#181A18] underline decoration-[#1B5E57]/35 decoration-[1px] underline-offset-[3px] hover:text-[#1B5E57] hover:decoration-[#1B5E57] transition-colors duration-200"
        >
          {label}
        </a>
      )
    }
    if (token.startsWith('**') && token.endsWith('**')) {
      return (
        <span key={idx} className="text-[#181A18] font-medium">
          {token.slice(2, -2)}
        </span>
      )
    }
    if (token.startsWith('`') && token.endsWith('`')) {
      return (
        <span key={idx} className="font-mono text-[#181A18]">
          {token.slice(1, -1)}
        </span>
      )
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>
  })
}
