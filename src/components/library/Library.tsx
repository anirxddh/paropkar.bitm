"use client";

import { BookOpen, Check, ChevronRight, Clock, Plus } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { notify } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { primary, secondary } from "@/components/ui/styles";
import { SignedIn, ToolLoading, ToolPage } from "@/components/ui/Tool";
import { shortDay } from "@/lib/dates";
import { dueIn, MAX_BOOKS, type Book } from "@/lib/library";
import { newId } from "@/lib/timetable";
import { useNow } from "@/lib/use-now";
import { BookForm } from "./BookForm";
import { useBooks } from "./use-books";

const TITLE = (
  <>
    Library<span className="max-sm:sr-only"> Deadlines</span>
  </>
);

export function Library() {
  return (
    <SignedIn
      title={TITLE}
      path="/library"
      icon={Clock}
      tone="marigold"
      heading="Know which book is due next"
      text="Sign in to keep your own list. Only you can see it."
    >
      {(userId) => <MyBooks userId={userId} />}
    </SignedIn>
  );
}

/** The open sheet: a new book, a row's choices, or a renewal. */
type Open = { sheet: "add" } | { sheet: "book" | "renew"; book: Book };

function MyBooks({ userId }: { userId: string }) {
  const { books, add, renew, remove, reload } = useBooks(userId);
  const [open, setOpen] = useState<Open | null>(null);
  const { day: today } = useNow();

  if (books === null)
    return (
      <ToolPage title={TITLE}>
        <EmptyState icon={Clock} tone="marigold" title="Couldn’t load your books" text="Check your connection, then try again.">
          <button type="button" onClick={reload} className={primary}>
            Try again
          </button>
        </EmptyState>
      </ToolPage>
    );
  if (!books) return <ToolLoading title={TITLE} />;

  const close = () => setOpen(null);
  const startAdding = () => {
    if (books.length >= MAX_BOOKS) notify(`You can keep ${MAX_BOOKS} books here. Mark one as returned first.`);
    else setOpen({ sheet: "add" });
  };
  const returned = (book: Book) => {
    close();
    remove(book.id);
    notify(`${book.title} returned`, () => add(book));
  };
  const [next, ...later] = books;

  return (
    <ToolPage
      title={TITLE}
      actions={
        next && (
          <button type="button" onClick={startAdding} className={primary}>
            <span>
              Add<span className="max-sm:sr-only"> a book</span>
            </span>
            <Plus size={16} aria-hidden />
          </button>
        )
      }
    >
      {next ? (
        <>
          <DueNext book={next} today={today} onReturned={() => returned(next)} onRenewed={() => setOpen({ sheet: "renew", book: next })} />
          {later.length > 0 && (
            <section aria-labelledby="after-that" className="grid gap-3">
              <h2 id="after-that" className="leading-[1.4] font-semibold">
                After that
              </h2>
              <ul className="grid gap-3">
                {later.map((book) => (
                  <BookRow key={book.id} book={book} today={today} onOpen={() => setOpen({ sheet: "book", book })} />
                ))}
              </ul>
            </section>
          )}
          <p className="text-small text-ink-soft">Only you can see your books.</p>
        </>
      ) : (
        <EmptyState icon={Clock} tone="marigold" title="No books out right now" text="Add one when you borrow it, and see how many days you have left.">
          <button type="button" onClick={startAdding} className={primary}>
            Add a book <Plus size={16} aria-hidden />
          </button>
        </EmptyState>
      )}

      {open?.sheet === "add" && (
        <BookForm
          today={today}
          onClose={close}
          onSave={(title, due) => {
            const book = { id: newId(), title, due };
            close();
            add(book);
            notify(`Added, due ${shortDay(due)}`, () => remove(book.id));
          }}
        />
      )}
      {open?.sheet === "renew" && (
        <BookForm
          book={open.book}
          today={today}
          onClose={close}
          onSave={(_, due) => {
            const { id, due: before } = open.book;
            close();
            renew(id, due);
            notify(`Renewed till ${shortDay(due)}`, () => renew(id, before));
          }}
        />
      )}
      {open?.sheet === "book" && (
        <Sheet title={open.book.title} sub={dueIn(open.book.due, today).line} onClose={close}>
          <Choices onReturned={() => returned(open.book)} onRenewed={() => setOpen({ sheet: "renew", book: open.book })} />
        </Sheet>
      )}
    </ToolPage>
  );
}

function DueNext({ book, today, onReturned, onRenewed }: { book: Book; today: string; onReturned: () => void; onRenewed: () => void }) {
  const due = dueIn(book.due, today);
  return (
    <section className="grid items-center gap-6 rounded-2xl border border-line bg-ink-2 p-5 sm:grid-cols-[minmax(0,1fr)_200px] sm:p-8">
      <div className="grid min-w-0 justify-items-start gap-3">
        <span className={`rounded-full px-3 py-1 text-small font-semibold ${due.urgent ? "bg-marigold/15 text-marigold" : "bg-jade/16 text-jade"}`}>
          {due.tag}
        </span>
        <p className="font-mono text-big leading-[1.05] font-bold tracking-tight">{due.head}</p>
        <h2 className="max-w-full leading-[1.4] font-semibold break-words">{book.title}</h2>
        <p className="text-ink-soft">
          {due.line}.{due.late && " Return it or renew it soon."}
        </p>
      </div>
      <Choices onReturned={onReturned} onRenewed={onRenewed} stack />
    </section>
  );
}

/** Returned and Renewed, side by side, or one above the other on desktop. */
function Choices({ onReturned, onRenewed, stack }: { onReturned: () => void; onRenewed: () => void; stack?: boolean }) {
  return (
    <div className={`grid grid-cols-2 gap-3 ${stack ? "sm:grid-cols-1" : ""}`}>
      <button type="button" onClick={onReturned} className={`${secondary} max-sm:px-2`}>
        Returned <Check size={16} aria-hidden />
      </button>
      <button type="button" onClick={onRenewed} className={`${secondary} max-sm:px-2`}>
        Renewed
      </button>
    </div>
  );
}

function BookRow({ book, today, onOpen }: { book: Book; today: string; onOpen: () => void }) {
  const due = dueIn(book.due, today);
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-line bg-ink-2 px-5 py-4 text-left transition hover:border-paper/30"
      >
        <BookOpen size={20} aria-hidden className="shrink-0 text-marigold" />
        <span className="min-w-0 flex-1">
          <span className="block font-medium break-words">{book.title}</span>
          <span className="block text-small text-ink-soft">{due.line}</span>
        </span>
        <span className={`shrink-0 font-mono text-small font-semibold ${due.urgent ? "text-marigold" : ""}`}>{due.short}</span>
        <ChevronRight size={18} aria-hidden className="shrink-0 text-ink-soft" />
      </button>
    </li>
  );
}
