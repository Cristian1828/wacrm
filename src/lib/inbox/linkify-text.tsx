import type { ReactNode } from 'react';
import Linkify from 'linkify-react';

interface LinkifyTextProps {
  text: string;
  isAgent: boolean;
  className?: string;
}

/**
 * WhatsApp's own formatting marks (*bold*, _italic_, ~strikethrough~) are
 * plain characters in the message text. WhatsApp's client renders them, so
 * the inbox has to as well, otherwise the agent sees literal asterisks.
 *
 * A mark only counts when it is not glued to a word on either side, so a
 * URL such as https://a.com/foo_bar_baz keeps its underscores.
 */
const FORMAT_REGEX =
  /(?<![\p{L}\p{N}_*~])(\*[^*\n]+\*|_[^_\n]+_|~[^~\n]+~)(?![\p{L}\p{N}_*~])/gu;

/** Render message text with WhatsApp formatting and safe, clickable links. */
export function LinkifyText({ text, isAgent, className }: LinkifyTextProps) {
  const options = {
    defaultProtocol: 'https',
    target: '_blank',
    rel: 'noopener noreferrer nofollow',
    className: isAgent
      ? 'text-primary-foreground underline underline-offset-2 hover:opacity-80'
      : 'text-blue-600 underline underline-offset-2 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300',
    validate: {
      url: (url: string) => /^https?:\/\//i.test(url) || /^www\./i.test(url),
    },
  };

  const link = (value: string, key: number) => (
    <Linkify key={key} as="span" options={options}>
      {value}
    </Linkify>
  );

  const matches = [...text.matchAll(FORMAT_REGEX)];
  if (matches.length === 0) {
    return (
      <Linkify as="span" className={className} options={options}>
        {text}
      </Linkify>
    );
  }

  const parts: ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  for (const match of matches) {
    const index = match.index ?? 0;
    if (index > lastIndex) parts.push(link(text.slice(lastIndex, index), key++));
    const token = match[0];
    const inner = link(token.slice(1, -1), key++);
    if (token.startsWith('*')) parts.push(<strong key={key++}>{inner}</strong>);
    else if (token.startsWith('_')) parts.push(<em key={key++}>{inner}</em>);
    else parts.push(<s key={key++}>{inner}</s>);
    lastIndex = index + token.length;
  }
  if (lastIndex < text.length) parts.push(link(text.slice(lastIndex), key++));

  return <span className={className}>{parts}</span>;
}
