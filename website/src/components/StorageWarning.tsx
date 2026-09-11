import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { onStorageFailure, type StorageFailure } from "../lib/safeStorage";
import { useStore } from "../store/useStore";

/**
 * Tells the owner when a save was refused.
 *
 * Silence was the dangerous part: the change looked saved and was gone on
 * reload. This says so while the work is still on screen and can be exported.
 */
export default function StorageWarning() {
  const [reason, setReason] = useState<StorageFailure | null>(null);
  const session = useStore((s) => s.session);

  useEffect(() => onStorageFailure(setReason), []);

  if (!reason) return null;

  const isOwner = session?.role === "owner";

  return (
    <div className="storage-warning" role="alert">
      <strong>Not saved.</strong>{" "}
      {reason === "quota" ? (
        <>
          This browser's storage is full, so the last change was not written
          down. It is still on screen — but it will be gone if you reload.
        </>
      ) : (
        <>
          This browser is not allowing the site to save anything. Private
          browsing and blocked site data both do this. Changes will not
          survive a reload.
        </>
      )}{" "}
      {isOwner && reason === "quota" && (
        <>
          <Link to="/admin">Export a backup</Link> before reloading, then
          remove some uploaded media to free space.
        </>
      )}
    </div>
  );
}
