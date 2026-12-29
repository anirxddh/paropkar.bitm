"use client";

import { ArrowUpRight, ChevronRight, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { deleteAccount, updateProfile, type Change } from "@/app/profile/actions";
import { HostelGrid } from "@/components/auth/HostelGrid";
import { DeleteUpload } from "@/components/learn/DeleteUpload";
import { notify } from "@/components/ui/Notice";
import { ChoiceRow, Sheet } from "@/components/ui/Sheet";
import { field, label, primary, quiet, secondary } from "@/components/ui/styles";
import { BRANCHES, OFF_CAMPUS, branchLabel, hostelLabel, hostelsAt, type ProfileFields } from "@/lib/campus";
import { CAMPUSES, campusLabel, fileUrl, formatBytes } from "@/lib/resources";
import { refreshMe } from "@/lib/supabase/use-me";

export type Upload = {
  id: string;
  title: string;
  subject_code: string;
  size_bytes: number;
  pages: number | null;
  upvotes: number;
  status: string;
};
type Profile = ProfileFields & { hostel: string | null };
type Open = "campus" | "hostel" | "branch" | "year" | "name" | "delete-account" | { upload: Upload; remove: boolean } | null;

const FIRST = 3;

export function ProfileView({
  email,
  profile,
  semester,
  years,
  uploads,
}: {
  email: string;
  profile: Profile;
  semester: number;
  years: number[];
  uploads: Upload[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState<Open>(null);
  const [all, setAll] = useState(false);
  const close = () => setOpen(null);

  const reload = () => {
    router.refresh();
    refreshMe();
  };

  /** Saves right away and offers Undo. Returns what went wrong, if anything. */
  async function save(change: Change, undo: Change, said: string) {
    const res = await updateProfile(change);
    if (!res.ok) return res.error;
    reload();
    notify(said, async () => {
      const back = await updateProfile(undo);
      notify(back.ok ? "Changed back" : back.error);
      reload();
    });
    return null;
  }

  const hostels = hostelsAt(profile.campus);
  const shown = all ? uploads : uploads.slice(0, FIRST);

  return (
    <div className="grid gap-8">
      <header className="flex items-center gap-4">
        <span
          aria-hidden
          className="grid size-16 shrink-0 place-items-center rounded-full bg-marigold font-mono font-semibold text-ink"
        >
          {(profile.name[0] ?? "?").toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="font-mono text-heading font-semibold break-words">{profile.name}</h1>
          <p className="truncate text-small text-ink-soft">{email}</p>
        </div>
      </header>

      <Group title="Your campus" note="Notes and guides follow your campus. Only you can see your hostel.">
        <Row name="Campus" value={campusLabel(profile.campus)} onClick={() => setOpen("campus")} />
        {hostels.length > 0 && (
          <Row
            name="Hostel"
            value={hostelLabel(profile.campus, profile.hostel) ?? "Pick yours"}
            onClick={() => setOpen("hostel")}
          />
        )}
      </Group>

      <Group title="Your course">
        <Row name="Branch" value={branchLabel(profile.branch)} onClick={() => setOpen("branch")} />
        <Row name="Joined in" value={`${profile.batch_year}, now Semester ${semester}`} onClick={() => setOpen("year")} />
      </Group>

      <Group id="uploads" title="Your uploads" note={uploads.length ? "Open one to see it or delete it." : undefined}>
        {shown.map((u) => (
          <Row
            key={u.id}
            name={u.title}
            value={u.status === "hidden" ? "Hidden" : u.subject_code}
            onClick={() => setOpen({ upload: u, remove: false })}
          />
        ))}
        {uploads.length > FIRST && !all && <Row name={`All ${uploads.length} uploads`} onClick={() => setAll(true)} />}
        {uploads.length === 0 && (
          <p className="px-5 py-4 text-small text-ink-soft">Nothing yet. Notes and papers you share will show up here.</p>
        )}
      </Group>

      <Group title="Account">
        <Row name="Name" value={profile.name} onClick={() => setOpen("name")} />
        <form action="/auth/signout" method="post">
          <button type="submit" className={`${row} text-marigold`}>
            Sign out
          </button>
        </form>
        <button type="button" onClick={() => setOpen("delete-account")} className={`${row} text-marigold`}>
          Delete account
        </button>
      </Group>

      {open === "campus" && (
        <Choose
          title="Your campus"
          sub={hostels.length ? "Changing it clears your hostel." : undefined}
          value={profile.campus}
          options={CAMPUSES.map((c) => ({ id: c.id, title: `BIT ${c.label}` }))}
          onClose={close}
          onSave={async (campus) => {
            const error = await save(
              { campus, hostel: null },
              { campus: profile.campus, hostel: profile.hostel },
              `Campus changed to ${campusLabel(campus)}`,
            );
            // Then ask for a hostel there, if that campus has any.
            if (!error) setOpen(hostelsAt(campus).length ? "hostel" : null);
            return error;
          }}
        />
      )}
      {/* Keyed by campus, so it starts afresh once a changed campus arrives. */}
      {open === "hostel" && hostels.length > 0 && (
        <Choose
          key={profile.campus}
          title={`Hostels at BIT ${campusLabel(profile.campus)}`}
          value={profile.hostel ?? ""}
          grid={hostels.length > 6 ? profile.campus : undefined}
          options={hostels.map((h) => ({
            id: h.id,
            title: h.label,
            sub: h.id === profile.hostel ? "Yours now" : h.id === OFF_CAMPUS ? "We’ll leave Mess Feed out of your home page" : undefined,
          }))}
          onClose={close}
          onSave={async (hostel) => {
            const error = await save({ hostel }, { hostel: profile.hostel }, "Hostel changed");
            if (!error) close();
            return error;
          }}
        />
      )}
      {open === "branch" && (
        <Choose
          title="Your branch"
          value={profile.branch}
          options={BRANCHES.map((b) => ({ id: b.id, title: b.label }))}
          onClose={close}
          onSave={async (branch) => {
            const error = await save({ branch }, { branch: profile.branch }, `Branch changed to ${branchLabel(branch)}`);
            if (!error) close();
            return error;
          }}
        />
      )}
      {open === "year" && (
        <Choose
          title="Year you joined"
          sub="This works out your semester."
          value={String(profile.batch_year)}
          options={[...new Set([...years, profile.batch_year])].map((y) => ({ id: String(y), title: String(y) }))}
          onClose={close}
          onSave={async (y) => {
            const error = await save({ batch_year: Number(y) }, { batch_year: profile.batch_year }, `Joining year changed to ${y}`);
            if (!error) close();
            return error;
          }}
        />
      )}
      {open === "name" && (
        <NameSheet
          name={profile.name}
          onClose={close}
          onSave={async (name) => {
            const error = await save({ name }, { name: profile.name }, "Name changed");
            if (!error) close();
            return error;
          }}
        />
      )}
      {open === "delete-account" && <DeleteAccount uploads={uploads.length} onClose={close} />}
      {typeof open === "object" && open && !open.remove && (
        <Sheet title={open.upload.title} sub={details(open.upload)} onClose={close}>
          {open.upload.status === "hidden" && (
            <p className="text-small text-ink-soft">
              Three students reported this file, so nobody else can see it until a maintainer checks it.
            </p>
          )}
          <div className="grid gap-2">
            <a href={fileUrl(open.upload.id)} target="_blank" rel="noopener noreferrer" className={primary}>
              Open the file <ArrowUpRight size={16} aria-hidden />
            </a>
            <button type="button" onClick={() => setOpen({ ...open, remove: true })} className={secondary}>
              Delete it <Trash2 size={16} aria-hidden />
            </button>
          </div>
        </Sheet>
      )}
      {typeof open === "object" && open?.remove && (
        <DeleteUpload id={open.upload.id} title={open.upload.title} onClose={close} />
      )}
    </div>
  );
}

function details(u: Upload) {
  return [
    u.subject_code,
    u.pages && `${u.pages} ${u.pages === 1 ? "page" : "pages"}`,
    formatBytes(u.size_bytes),
    `${u.upvotes} ${u.upvotes === 1 ? "upvote" : "upvotes"}`,
  ]
    .filter(Boolean)
    .join(" · ");
}

const row =
  "flex min-h-15 w-full items-center gap-3 px-5 py-3 text-left font-medium transition hover:bg-paper/5 focus-visible:-outline-offset-2";

function Group({ id, title, note, children }: { id?: string; title: string; note?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-3">
      <h2 className="text-small font-semibold text-ink-soft">{title}</h2>
      <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-ink-2">{children}</div>
      {note && <p className="text-small text-ink-soft">{note}</p>}
    </section>
  );
}

function Row({ name, value, onClick }: { name: string; value?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={row}>
      <span className="min-w-0 flex-1 break-words">{name}</span>
      {value && <span className="max-w-[55%] truncate text-small font-normal text-ink-soft">{value}</span>}
      <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-soft" />
    </button>
  );
}

function Problem({ text }: { text: string | null }) {
  return text ? (
    <p role="alert" className="text-small text-marigold">
      {text}
    </p>
  ) : null;
}

function Choose({
  title,
  sub,
  value,
  options,
  grid,
  onClose,
  onSave,
}: {
  title: string;
  sub?: string;
  value: string;
  options: { id: string; title: string; sub?: string }[];
  /** Show this campus's hostels as a grid, for lists too long for rows. */
  grid?: string;
  onClose: () => void;
  onSave: (id: string) => Promise<string | null>;
}) {
  const [picked, setPicked] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Sheet title={title} sub={sub} onClose={onClose}>
      {grid ? (
        <HostelGrid campus={grid} value={picked} onChange={setPicked} />
      ) : (
        <fieldset className="grid gap-2">
          <legend className="sr-only">{title}</legend>
          {options.map((o) => (
            <ChoiceRow
              key={o.id}
              name="choice"
              value={o.id}
              checked={picked === o.id}
              onChange={() => setPicked(o.id)}
              title={o.title}
              sub={o.sub}
            />
          ))}
        </fieldset>
      )}
      <Problem text={error} />
      <button
        type="button"
        disabled={!picked || pending}
        onClick={() => (picked === value ? onClose() : start(async () => setError(await onSave(picked))))}
        className={primary}
      >
        {pending ? "Saving…" : "Save"}
      </button>
    </Sheet>
  );
}

function NameSheet({ name, onClose, onSave }: { name: string; onClose: () => void; onSave: (name: string) => Promise<string | null> }) {
  const [text, setText] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Sheet title="Your name" onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (text.trim() === name) return onClose();
          start(async () => setError(await onSave(text)));
        }}
        className="grid gap-5"
      >
        <label className="grid gap-2">
          <span className={label}>Name</span>
          <input required maxLength={80} autoComplete="name" value={text} onChange={(e) => setText(e.target.value)} className={field} />
        </label>
        <Problem text={error} />
        <button type="submit" disabled={pending} className={primary}>
          {pending ? "Saving…" : "Save"}
        </button>
      </form>
    </Sheet>
  );
}

function DeleteAccount({ uploads, onClose }: { uploads: number; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <Sheet title="Delete your account?" onClose={() => !pending && onClose()}>
      <p className="text-small text-ink-soft">
        Your profile, upvotes and reports go at once. You can&apos;t undo this.
        {uploads > 0 &&
          ` The ${uploads === 1 ? "file" : `${uploads} files`} you shared will stay up without your name, and you won't be able to delete ${uploads === 1 ? "it" : "them"} later. To take ${uploads === 1 ? "it" : "them"} down, do that first.`}
      </p>
      <Problem text={error} />
      <div className="grid gap-2">
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const res = await deleteAccount();
              if (!res.ok) return setError(res.error);
              // A full load, so nothing of the old session is left in the page.
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/");
            })
          }
          className={primary}
        >
          {pending ? "Deleting…" : "Delete my account"}
        </button>
        <button type="button" disabled={pending} onClick={onClose} className={quiet}>
          Keep it
        </button>
      </div>
    </Sheet>
  );
}
