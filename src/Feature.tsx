import { MeshNameInput, useNamedPeer, useRoster, useSharedHost } from "@baditaflorin/mesh-common";
import type { MeshConfig, SharedHost, YRoom } from "@baditaflorin/mesh-common";

/** A phone that has been silent this long has left the room, or is locked. */
const SILENT_MS = 30_000;

type Props = { room: YRoom | null; config: MeshConfig };

export function Feature({ room, config }: Props) {
  const shared = useSharedHost(room);
  const { name, setName, nameOf } = useNamedPeer(config, room);
  const roster = useRoster(room, { freshnessMs: SILENT_MS });
  const host = shared.host;
  const mine = Boolean(room && host?.peerId === room.peerId);
  const silent = Boolean(host) && !mine && !roster.isPresent(host?.peerId ?? "");
  const hostName =
    host && (nameOf(host.peerId) ?? (mine ? null : `Guest ${host.peerId.slice(0, 5)}`));
  const claimedAt =
    host && !silent
      ? new Date(host.claimedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : null;
  const status = !room
    ? "Connecting to the room…"
    : mine
      ? "You are hosting the room."
      : silent
        ? `${hostName}’s phone does not answer. The host role is open.`
        : host
          ? "is hosting the room."
          : "The host role is open.";

  // The shared claim refuses while somebody holds the role, also when that phone is gone.
  const claim = () => {
    if (!room || !silent) return shared.claim();
    room.doc
      .getMap<SharedHost>("host")
      .set("current", { peerId: room.peerId, claimedAt: Date.now() });
    return true;
  };

  return (
    <main className="handoff-board">
      <p className="eyebrow">Shared facilitation</p>
      <h1>{config.appName}</h1>
      <p className="lede">
        Keep one lightweight host role visible to everyone in the room, then release it when it is
        time for someone else to lead.
      </p>
      <section className={mine ? "host-card is-mine" : "host-card"} aria-labelledby="host-title">
        <div className="host-icon" aria-hidden="true">
          {mine ? "★" : host && !silent ? "●" : "○"}
        </div>
        <div className="host-copy">
          <h2 id="host-title">Current host</h2>
          <p aria-live="polite" className="host-status">
            {hostName && !silent ? <strong className="host-name">{hostName}</strong> : null}
            {status}
          </p>
          {claimedAt ? <p className="timestamp">Claimed at {claimedAt}</p> : null}
        </div>
      </section>
      <MeshNameInput
        className="host-my-name"
        label="Your name"
        placeholder="Alex"
        hint="Everyone in the room sees it when you are the host."
        value={name}
        onChange={setName}
      />
      <div className="handoff-actions" aria-label="Host controls">
        {mine ? (
          <button type="button" className="primary" onClick={shared.release}>
            Release for handoff
          </button>
        ) : (
          <button
            type="button"
            className="primary"
            disabled={!room || Boolean(host && !silent)}
            onClick={claim}
          >
            Claim host role
          </button>
        )}
      </div>
      <aside className="handoff-tip">
        <h2>How a handoff works</h2>
        <ol>
          <li>The next facilitator is ready.</li>
          <li>
            The current host selects <strong>Release for handoff</strong>.
          </li>
          <li>
            The next facilitator selects <strong>Claim host role</strong>.
          </li>
        </ol>
        <p>
          If the host leaves, or the host’s phone is locked for half a minute, the role is open
          again and anyone can claim it.
        </p>
      </aside>
    </main>
  );
}
