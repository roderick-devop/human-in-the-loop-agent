// Approval queue: drafts wait here until a human approves or rejects them.
// send() is only ever called for an approved item, and only once.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

export class ApprovalQueue {
  constructor(file = null) {
    this.file = file;
    this.items = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
  }

  save() {
    if (this.file) writeFileSync(this.file, JSON.stringify(this.items, null, 2));
  }

  add(result) {
    const item = { id: randomUUID().slice(0, 8), createdAt: new Date().toISOString(), ...result };
    this.items.push(item);
    this.save();
    return item;
  }

  pending() {
    return this.items.filter((i) => i.status === 'pending_approval');
  }

  reject(id, reason = '') {
    const item = this.#get(id);
    item.status = 'rejected';
    item.rejectReason = reason;
    this.save();
    return item;
  }

  // The ONLY path to sending. Blocked, rejected or already-sent items can never go out.
  async approveAndSend(id, send, { editedDraft = null } = {}) {
    const item = this.#get(id);
    if (item.status !== 'pending_approval') throw new Error(`Cannot send: status is ${item.status}`);
    item.draft = editedDraft ?? item.draft;
    item.status = 'sending';
    this.save();
    await send({ to: item.email.from, subject: `Re: ${item.email.subject}`, text: item.draft });
    item.status = 'sent';
    item.sentAt = new Date().toISOString();
    this.save();
    return item;
  }

  #get(id) {
    const item = this.items.find((i) => i.id === id);
    if (!item) throw new Error(`No item ${id}`);
    return item;
  }
}
