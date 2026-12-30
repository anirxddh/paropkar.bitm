"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { notify } from "@/components/ui/Notice";
import { byDue, type Book } from "@/lib/library";
import { createClient } from "@/lib/supabase/client";

const without = (books: Book[], id: string) => books.filter((b) => b.id !== id);

/**
 * The student's library books, soonest first. Changes show at once and are saved
 * behind the scenes. undefined while loading, null if they couldn't be loaded.
 */
export function useBooks(userId: string) {
  const [books, setBooks] = useState<Book[] | null | undefined>(undefined);
  const saved = useRef<Book[]>([]);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const waiting = useRef(0);
  const changes = useRef(0);

  const load = useCallback(async () => {
    const before = changes.current;
    const { data, error } = await createClient().from("library_books").select("id, title, due").eq("owner", userId);
    if (waiting.current || changes.current !== before) return; // Something changed meanwhile, and it's newer.
    if (error) return setBooks((b) => b ?? null);
    saved.current = byDue(data);
    setBooks(saved.current);
  }, [userId]);

  useEffect(() => {
    // Coming back to an old tab picks up changes made on another device.
    const onShow = () => {
      if (document.visibilityState === "visible" && !waiting.current) load();
    };
    const first = setTimeout(load, 0);
    document.addEventListener("visibilitychange", onShow);
    return () => {
      clearTimeout(first);
      document.removeEventListener("visibilitychange", onShow);
    };
  }, [load]);

  const change = useCallback((apply: (books: Book[]) => Book[], send: () => PromiseLike<{ error: unknown }>) => {
    setBooks((b) => b && apply(b));
    waiting.current++;
    changes.current++;
    // One at a time, so a book is added before it's returned.
    queue.current = queue.current.then(async () => {
      const { error } = await send();
      if (error) notify("Couldn’t save that. Check your connection and try again.");
      else saved.current = apply(saved.current);
      // Once everything is sent, show what was really saved.
      if (--waiting.current === 0) setBooks(saved.current);
    });
  }, []);

  const add = useCallback(
    (book: Book) =>
      change(
        (books) => byDue([...without(books, book.id), book]),
        () => createClient().from("library_books").insert(book),
      ),
    [change],
  );
  const renew = useCallback(
    (id: string, due: string) =>
      change(
        (books) => byDue(books.map((b) => (b.id === id ? { ...b, due } : b))),
        () => createClient().from("library_books").update({ due }).eq("owner", userId).eq("id", id),
      ),
    [change, userId],
  );
  const remove = useCallback(
    (id: string) =>
      change(
        (books) => without(books, id),
        () => createClient().from("library_books").delete().eq("owner", userId).eq("id", id),
      ),
    [change, userId],
  );

  return { books, add, renew, remove, reload: load };
}
