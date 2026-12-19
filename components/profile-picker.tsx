"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { CreateRunInput } from "@/lib/validation/run";

type Profile = { id: string; name: string; brief: CreateRunInput };

export function ProfilePicker({
  onSelect,
  disabled,
}: {
  onSelect: (brief: CreateRunInput | null) => void;
  disabled: boolean;
}) {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  useEffect(() => {
    let active = true;
    fetch("/api/profiles")
      .then(async (r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((data) => {
        if (active) setProfiles(data.profiles);
      })
      .catch(() => {
        if (active)
          setError("Saved profiles are temporarily unavailable. You can still enter a brief.");
      });
    return () => {
      active = false;
    };
  }, []);
  async function remove() {
    if (!selected || deleting) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(`/api/profiles?id=${selected}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error();
      setProfiles((current) => current.filter((p) => p.id !== selected));
      setSelected("");
    } catch {
      setError("Profile could not be deleted. Try again.");
    } finally {
      setDeleting(false);
    }
  }
  return (
    <div className="space-y-2">
      <Label htmlFor="saved-profile">Saved brand or client</Label>
      <div className="flex gap-3">
        <select
          id="saved-profile"
          disabled={disabled || deleting}
          className="min-w-0 flex-1 h-11 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-base text-ink shadow-xs focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 sm:text-sm"
          value={selected}
          onChange={(e) => {
            setSelected(e.target.value);
            setError("");
            const profile = profiles.find((p) => p.id === e.target.value);
            onSelect(profile?.brief ?? null);
          }}
        >
          <option value="">Start a new brief</option>
          {profiles.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        {selected && (
          <Button
            type="button"
            variant="outline"
            disabled={disabled || deleting}
            onClick={() => void remove()}
          >
            {deleting ? "Deleting…" : "Delete profile"}
          </Button>
        )}
      </div>
      {error && (
        <p role="status" className="text-sm text-amber-900">
          {error}
        </p>
      )}
    </div>
  );
}
