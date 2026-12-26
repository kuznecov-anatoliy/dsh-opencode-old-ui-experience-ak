/**
 * Pure history math for dialog-only message rewind: where to cut and what the
 * cut removed from the conversation. Kept free of Cordis and filesystem access
 * so it can be tested in isolation.
 */

/**
 * Attach a stable code to a user-facing failure so the Client can localize it
 * while the Host keeps a readable fallback message.
 * @param code - stable identifier the Client maps to a dictionary entry.
 * @param message - human-readable fallback text.
 * @returns the tagged error.
 */
export function userError(code, message) {
  return Object.assign(new Error(message), { rewindCode: code });
}

/**
 * Resolve the durable `command/run` behind one built-in command bubble.
 * The Client's command bubble carries the command id but not its log position,
 * so the Host looks the run up instead of trusting a Client-supplied sequence.
 * @param events - a session's event log, ordered by `seq`.
 * @param commandId - the command pairing id (`cmd-...`) the run recorded.
 * @returns the exact `seq` of that run.
 */
export function commandSeq(events, commandId) {
  if (typeof commandId !== 'string' || commandId === '') throw userError('invalid-message', '指令位置无效。');
  let seq;
  for (const event of events) {
    if (event.type === 'command/run' && event.data?.commandId === commandId) seq = event.seq;
  }
  if (seq === undefined) throw userError('stale-message', '这条指令已不在当前对话记录里，请刷新后重试。');
  return seq;
}

/**
 * Replay durable inbox splices into the messages still waiting for a turn.
 * A fork copies the source prefix as-is, so these are also the items a child
 * would inherit when the branch point is `throughSeq`.
 * @param events - a session's event log, ordered by `seq`.
 * @param throughSeq - highest sequence to include; defaults to the whole log.
 * @returns pending messages in their queue order (next-turn before next-step).
 */
export function pendingInbox(events, throughSeq = Infinity) {
  const queues = { 'next-turn': [], 'next-step': [] };
  for (const event of events) {
    if (event.seq > throughSeq) continue;
    if (event.type !== 'agent/inbox/spliced') continue;
    const splice = event.data;
    const queue = queues[splice?.target];
    if (queue === undefined || !Array.isArray(splice.inserted)) continue;
    const start = Number.isSafeInteger(splice.start) ? splice.start : queue.length;
    const removed = Number.isSafeInteger(splice.removedCount) ? splice.removedCount : 0;
    if (start < 0 || start > queue.length || removed < 0 || start + removed > queue.length) continue;
    queue.splice(start, removed, ...splice.inserted);
  }
  return [...queues['next-turn'], ...queues['next-step']];
}

/**
 * Locate one user message or built-in command and the branch point before its turn.
 * @param events - a session's event prefix, ordered by `seq`.
 * @param seq - the exact `seq` of the message or command to cut at.
 * @returns the message content (empty for a command), the fork boundary (undefined
 *   when nothing precedes the cut), whether the cut spans an open turn, and
 *   whether the target is a command.
 */
export function prepareCut(events, seq) {
  if (!Number.isSafeInteger(seq) || seq < 0) throw userError('invalid-message', '消息位置无效。');
  const index = new Map(events.map((event, position) => [event.seq, position]));
  const position = index.get(seq);
  const target = position === undefined ? undefined : events[position];
  if (target === undefined) throw userError('stale-message', '这条消息已不在当前对话记录里，请刷新后重试。');
  // A built-in command is a log-only `command/run` with no turn of its own; the
  // durable command bubble projects that event, so it cuts like a message.
  const command = target.type === 'command/run' && target.data?.source?.kind === 'user';
  if (!command && (target.type !== 'user/message' || target.data?.source?.kind !== 'user')) {
    throw userError('not-user-message', '只能编辑或回滚你发送的消息。');
  }
  const content = command ? [] : structuredClone(target.data.content ?? []);
  // Cut before the turn holding the target. A command between turns has no turn
  // of its own, so the cut lands on the command itself.
  let cut = position;
  for (let cursor = position - 1; cursor >= 0; cursor--) {
    if (events[cursor].type === 'turn/start') { cut = cursor; break; }
    if (events[cursor].type === 'turn/end') break;
  }
  let boundary = cut > 0 ? events[cut - 1].seq : undefined;
  // A prompt queued while the previous turn ran is a bookkeeping event that sits
  // between that turn and this one. Ending the cut there would hand the branch a
  // still-pending queue item, so step back over those trailing splices.
  while (boundary !== undefined) {
    const previous = index.get(boundary);
    if (previous === undefined || events[previous].type !== 'agent/inbox/spliced') break;
    boundary = previous > 0 ? events[previous - 1].seq : undefined;
  }
  let hasOpenTurn = false;
  for (const event of events) {
    if (event.type === 'turn/start') hasOpenTurn = true;
    else if (event.type === 'turn/end') hasOpenTurn = false;
  }
  // File-change records (`workspace/changes`, when the stock core recorder is
  // enabled) are deliberately not inspected: rewind cuts the conversation only
  // and never reads or restores workspace files.
  return { content, boundary, hasOpenTurn, command };
}
