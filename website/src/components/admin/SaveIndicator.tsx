import { useStore } from "../../store/useStore";

/* ============================================================
   SAVE INDICATOR
   Says whether the owner's last edit reached the database.

   Edits apply to the screen at once and are written a moment
   later. When that write was refused, nothing said so — the
   screen still showed the change, so the only way to discover
   it had not saved was to reload and find the work gone.
   ============================================================ */

export default function SaveIndicator() {
  const saveState = useStore((s) => s.saveState);
  const saveError = useStore((s) => s.saveError);
  const remoteStatus = useStore((s) => s.remoteStatus);

  /* Worth saying before any edit is attempted: with no database there is
     nowhere for this panel's work to go, and it will not survive a reload. */
  if (remoteStatus === "offline") {
    return (
      <div className="save-indicator is-error" role="status">
        Not connected to the shop's database — changes made here will not be
        saved.
      </div>
    );
  }

  if (saveState === "idle") return null;

  if (saveState === "error") {
    return (
      <div className="save-indicator is-error" role="alert">
        {/* The reason first, then what it means: the screen is showing
            something the shop does not have, which is the part that is
            easy to miss and expensive to discover later. */}
        <strong>Not saved.</strong> {saveError}{" "}
        <em>Your change is still on screen, but the shop has not got it.</em>
      </div>
    );
  }

  return (
    <div
      className={`save-indicator ${saveState === "saving" ? "is-saving" : "is-saved"}`}
      role="status"
    >
      {saveState === "saving" ? "Saving…" : "Saved"}
    </div>
  );
}
