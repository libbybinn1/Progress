// src/lib/webrtc/signaling.ts — BroadcastChannel signaling for same-browser WebRTC.
//
// DECISION: no backend. Provider and client run as two tabs of the same browser
// (the demo setup), so a BroadcastChannel keyed by room id (the contract id, e.g.
// "ct-1") carries join/offer/answer/ice/leave between them.

export type CallRole = 'provider' | 'client';

interface Envelope {
  /** Random id of the sending tab's call session (new on every start()). */
  from: string;
  role: CallRole;
}

/** Offer/answer/ice are addressed to one peer and tagged with the provider's negotiation session. */
interface Addressed {
  to: string;
  /** Id of one RTCPeerConnection negotiation, chosen by the offerer. Stale sessions are ignored. */
  session: string;
}

export type SignalPayload =
  | { type: 'join' }
  | ({ type: 'offer'; sdp: string } & Addressed)
  | ({ type: 'answer'; sdp: string } & Addressed)
  | ({ type: 'ice'; candidate: RTCIceCandidateInit } & Addressed)
  | { type: 'leave' };

export type SignalMessage = SignalPayload & Envelope;

export function randomId(prefix = ''): string {
  const raw =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return prefix + raw;
}

export function isSignalingSupported(): boolean {
  return typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined';
}

/**
 * One tab's endpoint in a room. Filters out:
 * - its own messages (BroadcastChannel never echoes to the same object, but a second
 *   VideoCall in the same tab would share the channel name),
 * - messages from the same role (DECISION: a room is exactly one provider + one client),
 * - addressed messages meant for another peer.
 */
export class SignalingChannel {
  readonly peerId: string;
  private channel: BroadcastChannel;
  private closed = false;

  constructor(
    readonly roomId: string,
    readonly role: CallRole,
  ) {
    this.peerId = randomId(role === 'provider' ? 'p-' : 'c-');
    this.channel = new BroadcastChannel(`scopeguard-webrtc:${roomId}`);
  }

  send(payload: SignalPayload): void {
    if (this.closed) return;
    const msg: SignalMessage = { ...payload, from: this.peerId, role: this.role };
    this.channel.postMessage(msg);
  }

  /** Subscribe to messages from the other side. Returns an unsubscribe function. */
  onMessage(handler: (msg: SignalMessage) => void): () => void {
    const listener = (event: MessageEvent<SignalMessage>) => {
      const msg = event.data;
      if (!msg || typeof msg !== 'object' || typeof msg.type !== 'string') return;
      if (msg.from === this.peerId || msg.role === this.role) return;
      if ('to' in msg && msg.to !== this.peerId) return;
      handler(msg);
    };
    this.channel.addEventListener('message', listener);
    return () => this.channel.removeEventListener('message', listener);
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;
    this.channel.close();
  }
}
