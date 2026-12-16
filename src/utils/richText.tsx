import React from 'react'

// Lightweight inline formatter for plain strings in profile.ts:
// Supports **bold** and `monospace` tokens without needing JSX in data files.
export function renderInlineText(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
  return tokens.map((token, idx) => {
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
