import type { ChatMessage } from '../../../types/message'
import { getTimeText } from '../../../utils/chatTime'

export default function MessageBubble({ message }: { message: ChatMessage }) {
  let rowClass = 'flex flex-col items-start'
  let bubbleClass = 'rounded-2xl rounded-bl-sm border border-line bg-soft text-ink'
  if (message.fromMe) {
    rowClass = 'flex flex-col items-end'
    bubbleClass = 'rounded-2xl rounded-br-sm bg-accent text-on-fill'
  }
  return (
    <div className={rowClass}>
      {!message.fromMe && message.senderName !== undefined && (
        <span className="mb-1 text-xs font-semibold text-accent">{message.senderName}</span>
      )}
      <p className={'max-w-[80%] whitespace-pre-wrap break-words px-4 py-2 lg:max-w-[65%] ' + bubbleClass}>{message.content}</p>
      <span className="mt-1 font-mono text-xs text-muted">{getTimeText(message.createdAt)}</span>
    </div>
  )
}
