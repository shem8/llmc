// Independently authored behavioral checks for the fixture modules.
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AddBook } from "@generated/components/AddBook";
import { BookRow } from "@generated/components/BookRow";
import { Rating } from "@generated/components/Rating";
import { ShelfColumn } from "@generated/components/ShelfColumn";
import { LibraryPage } from "@generated/pages/LibraryPage";
import { SummaryPage } from "@generated/pages/SummaryPage";
import { LibraryProvider, useLibrary } from "@generated/state/Library";

const book = (over = {}) => ({ id: "b1", title: "Dune", author: "Frank Herbert", pages: 412, shelf: "finished" as const, rating: null, ...over });

describe("components/rating", () => {
  it("marks the value and reports clicks", async () => {
    const onChange = vi.fn();
    render(<Rating value={3} onChange={onChange} />);
    const buttons = within(screen.getByRole("group", { name: "Rating" })).getAllByRole("button");
    expect(buttons.map((b) => b.getAttribute("aria-pressed"))).toEqual(["false", "false", "true", "false", "false"]);
    await userEvent.click(buttons[4]!);
    expect(onChange).toHaveBeenCalledWith(5);
  });
});
describe("components/book-row", () => {
  it("shows rating only when finished", async () => {
    const onRemove = vi.fn();
    const props = { onRate: vi.fn(), onRemove };
    const { rerender } = render(<BookRow book={book({ shelf: "reading" })} {...props} />);
    expect(screen.getByText("Frank Herbert, 412 pages")).toBeTruthy();
    expect(screen.queryByRole("group")).toBeNull();
    rerender(<BookRow book={book()} {...props} />);
    await userEvent.click(screen.getByRole("button", { name: "2" }));
    expect(props.onRate).toHaveBeenCalledWith("b1", 2);
    await userEvent.click(screen.getByRole("button", { name: "Remove Dune" }));
    expect(onRemove).toHaveBeenCalledWith("b1");
  });
});
describe("components/shelf-column", () => {
  it("shows a count and an empty message", () => {
    render(<ShelfColumn heading="Reading" books={[]} onRate={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Reading (0)");
    expect(screen.getByText("Nothing here yet")).toBeTruthy();
  });
});
describe("components/add-book", () => {
  it("validates, submits trimmed values and clears", async () => {
    const onAdd = vi.fn();
    render(<AddBook onAdd={onAdd} />);
    const add = () => userEvent.click(screen.getByRole("button", { name: "Add book" }));
    await add();
    expect(screen.getByRole("alert").textContent).toBe("Title is required");
    await userEvent.type(screen.getByLabelText("Title"), " Dune ");
    await add();
    expect(screen.getByRole("alert").textContent).toBe("Pages must be a whole number");
    await userEvent.type(screen.getByLabelText("Author"), "Frank Herbert ");
    await userEvent.type(screen.getByLabelText("Pages"), "412");
    await add();
    expect(onAdd).toHaveBeenCalledExactlyOnceWith("Dune", "Frank Herbert", 412);
    expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe("");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
describe("state/library", () => {
  it("adds, rates and removes", async () => {
    let library: ReturnType<typeof useLibrary> | undefined;
    const Probe = () => { library = useLibrary(); return <p>{JSON.stringify(library.books.map((b) => [b.title, b.shelf, b.rating]))}</p>; };
    render(<LibraryProvider><Probe /></LibraryProvider>);
    const { act } = await import("@testing-library/react");
    act(() => library!.addBook("Dune", "FH", 412));
    expect(screen.getByText('[["Dune","wishlist",null]]')).toBeTruthy();
    act(() => library!.rateBook(library!.books[0]!.id, 4));
    expect(screen.getByText('[["Dune","wishlist",4]]')).toBeTruthy();
    act(() => library!.removeBook(library!.books[0]!.id));
    expect(screen.getByText("[]")).toBeTruthy();
  });
});
describe("pages/library", () => {
  it("adds a book to the wishlist column", async () => {
    render(<LibraryProvider><LibraryPage /></LibraryProvider>);
    await userEvent.type(screen.getByLabelText("Title"), "Dune");
    await userEvent.type(screen.getByLabelText("Pages"), "412");
    await userEvent.click(screen.getByRole("button", { name: "Add book" }));
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual(["Wishlist (1)", "Reading (0)", "Finished (0)"]);
  });
});
describe("pages/summary", () => {
  it("shows three labelled figures", () => {
    render(<LibraryProvider><SummaryPage /></LibraryProvider>);
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Books", "Pages read", "Average rating"]);
  });
});
