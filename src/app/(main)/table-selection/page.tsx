
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Armchair,
  Check,
  ChevronRight,
  Users,
  Utensils,
  DoorOpen,
  CircleDot,
} from "lucide-react";
import { useCart } from "@/context/CartContext";

type FloorId = "main" | "patio" | "bar" | "private";
type TableStatus = "available" | "occupied";
type TableShape = "round" | "square" | "rectangle";

type RestaurantTable = {
  id: string;
  number: string;
  floor: FloorId;
  seats: number;
  status: TableStatus;
  shape: TableShape;
  x: number;
  y: number;
};

const floors: {
  id: FloorId;
  label: string;
  subtitle: string;
}[] = [
  { id: "main", label: "Main Hall", subtitle: "Main dining area" },
  { id: "patio", label: "Patio", subtitle: "Outdoor seating" },
  { id: "bar", label: "Bar", subtitle: "Counter seating" },
  { id: "private", label: "Private", subtitle: "Private dining" },
];

// Coordinates use a fixed 100 × 100 canvas.
// Changing a table's position never changes its dimensions.
const tables: RestaurantTable[] = [
  // Main Hall
  { id: "t-1", number: "01", floor: "main", seats: 2, status: "available", shape: "round", x: 18, y: 25 },
  { id: "t-2", number: "02", floor: "main", seats: 4, status: "occupied", shape: "square", x: 49, y: 25 },
  { id: "t-3", number: "03", floor: "main", seats: 4, status: "available", shape: "square", x: 80, y: 25 },
  { id: "t-4", number: "04", floor: "main", seats: 2, status: "available", shape: "round", x: 18, y: 73 },
  { id: "t-5", number: "05", floor: "main", seats: 6, status: "occupied", shape: "rectangle", x: 49, y: 73 },
  { id: "t-6", number: "06", floor: "main", seats: 4, status: "available", shape: "square", x: 80, y: 73 },
  { id: "t-7", number: "07", floor: "main", seats: 2, status: "available", shape: "round", x: 18, y: 49 },
  { id: "t-8", number: "08", floor: "main", seats: 4, status: "occupied", shape: "square", x: 80, y: 49 },
  { id: "t-9", number: "09", floor: "main", seats: 4, status: "available", shape: "square", x: 49, y: 49 },

  // Patio
  { id: "p-1", number: "P1", floor: "patio", seats: 2, status: "available", shape: "round", x: 24, y: 27 },
  { id: "p-2", number: "P2", floor: "patio", seats: 4, status: "occupied", shape: "square", x: 73, y: 27 },
  { id: "p-3", number: "P3", floor: "patio", seats: 4, status: "available", shape: "square", x: 24, y: 73 },
  { id: "p-4", number: "P4", floor: "patio", seats: 6, status: "available", shape: "rectangle", x: 73, y: 73 },

  // Bar
  { id: "b-1", number: "B1", floor: "bar", seats: 1, status: "available", shape: "round", x: 18, y: 30 },
  { id: "b-2", number: "B2", floor: "bar", seats: 1, status: "occupied", shape: "round", x: 40, y: 30 },
  { id: "b-3", number: "B3", floor: "bar", seats: 1, status: "available", shape: "round", x: 62, y: 30 },
  { id: "b-4", number: "B4", floor: "bar", seats: 1, status: "available", shape: "round", x: 84, y: 30 },

  // Private Dining
  { id: "pr-1", number: "PR1", floor: "private", seats: 6, status: "available", shape: "rectangle", x: 28, y: 50 },
  { id: "pr-2", number: "PR2", floor: "private", seats: 8, status: "occupied", shape: "rectangle", x: 72, y: 50 },
];

const TABLE_WIDTH = {
  round: "w-[62px] h-[62px] rounded-full",
  square: "w-[64px] h-[64px] rounded-xl",
  rectangle: "w-[88px] h-[64px] rounded-xl",
};

export default function TableSelectionPage() {
  const router = useRouter();

  const {
    tableId,
    partySize,
    setTableId,
    setPartySize,
  } = useCart();

  const initialFloor = tables.find((table) => table.id === tableId)?.floor;

  const [activeFloor, setActiveFloor] = useState<FloorId>(
    initialFloor ?? "main"
  );

  const [guestCount, setGuestCount] = useState(partySize || 2);

  const floorTables = useMemo(
    () => tables.filter((table) => table.floor === activeFloor),
    [activeFloor]
  );

  const selectedTable =
    tables.find((table) => table.id === tableId) ?? null;

  const availableCount = floorTables.filter(
    (table) =>
      table.status === "available" &&
      table.seats >= guestCount
  ).length;

  function chooseTable(table: RestaurantTable) {
    if (table.status !== "available") return;
    if (table.seats < guestCount) return;

    setTableId(table.id);
  }

  function handleGuestCountChange(value: number) {
    setGuestCount(value);
    setPartySize(value);

    if (selectedTable && selectedTable.seats < value) {
      setTableId(null);
    }
  }

  function continueToCheckout() {
    if (!selectedTable) return;
    if (selectedTable.status !== "available") return;
    if (selectedTable.seats < guestCount) return;

    setPartySize(guestCount);
    router.push("/checkout");
  }

  return (
    <main className="min-h-screen bg-[#f7f2e8] text-[#241708]">
      <div className="mx-auto max-w-[1500px] px-4 py-8 sm:px-7 lg:px-10">

        {/* HEADER */}
        <header className="mb-9 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-[#e56a19]">
              <Utensils size={14} />
              BurgerHouse / Dine In
            </div>

            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Choose your table
            </h1>

            <p className="mt-2 text-sm text-[#817564]">
              Select your preferred dining area and seating.
            </p>
          </div>

          {/* PARTY SIZE */}
          <div className="flex items-center gap-4 rounded-2xl border border-[#e8dece] bg-white px-5 py-4 shadow-sm">
            <div className="grid size-11 place-items-center rounded-xl bg-[#fff0df] text-[#e56a19]">
              <Users size={20} />
            </div>

            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#9b8c77]">
                Party size
              </p>

              <select
                aria-label="Party size"
                value={guestCount}
                onChange={(event) =>
                  handleGuestCountChange(Number(event.target.value))
                }
                className="mt-1 min-w-[125px] bg-transparent text-sm font-bold outline-none"
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? "Guest" : "Guests"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">

          {/* FLOOR PLAN */}
          <section className="min-w-0">

            {/* FLOOR TABS */}
            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {floors.map((floor) => {
                const active = activeFloor === floor.id;

                return (
                  <button
                    key={floor.id}
                    type="button"
                    onClick={() => setActiveFloor(floor.id)}
                    className={`rounded-2xl border p-4 text-left transition-colors ${
                      active
                        ? "border-[#241708] bg-[#241708] text-white"
                        : "border-[#e8dece] bg-white text-[#514332] hover:border-[#d9c4a5]"
                    }`}
                  >
                    <p className="text-sm font-bold">
                      {floor.label}
                    </p>

                    <p className={`mt-1 text-[11px] ${
                      active ? "text-white/60" : "text-[#9b8c77]"
                    }`}>
                      {floor.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* CANVAS CARD */}
            <div className="overflow-hidden rounded-[28px] border border-[#e4d7c2] bg-white shadow-[0_15px_50px_rgba(54,38,18,0.06)]">

              {/* CANVAS HEADER */}
              <div className="flex flex-col justify-between gap-4 border-b border-[#eee5d8] px-5 py-5 sm:flex-row sm:items-center sm:px-7">
                <div>
                  <h2 className="text-lg font-bold">
                    {floors.find((floor) => floor.id === activeFloor)?.label}
                  </h2>

                  <p className="mt-1 text-xs text-[#93836e]">
                    {availableCount} suitable tables available
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#756954]">
                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-[#4d9666]" />
                    Available
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full bg-[#a99f91]" />
                    Occupied
                  </span>

                  <span className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full border-2 border-[#e56a19] bg-white" />
                    Selected
                  </span>
                </div>
              </div>

              {/* FIXED FLOOR CANVAS */}
              <div className="p-3 sm:p-4">
                <div className="relative aspect-[16/9] w-full max-h-[480px] overflow-hidden rounded-2xl border border-[#e7ddce] bg-[#f5f0e6]">

                  {/* FLOOR GRID */}
                  <div
                    className="absolute inset-0 opacity-50"
                    style={{
                      backgroundImage:
                        "linear-gradient(#e4d9c8 1px, transparent 1px), linear-gradient(90deg, #e4d9c8 1px, transparent 1px)",
                      backgroundSize: "30px 30px",
                    }}
                  />

                  {/* ENTRANCE */}
                  <div className="absolute left-1/2 top-3 z-0 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#e4d7c2] bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#a08d73]">
                    <DoorOpen size={13} />
                    Entrance
                  </div>

                  {/* MAIN HALL DECOR */}
                  {activeFloor === "main" && (
                    <>
                      <div className="absolute left-[3%] top-[38%] h-[25%] w-[6%] rounded-xl border border-[#e4d7c2] bg-[#ebe1d1]" />
                      <div className="absolute right-[3%] top-[38%] h-[25%] w-[6%] rounded-xl border border-[#e4d7c2] bg-[#ebe1d1]" />

                      <div className="absolute left-1/2 top-[13%] h-[74%] -translate-x-1/2 border-l border-dashed border-[#d7c8b2]" />
                    </>
                  )}

                  {/* PATIO DECOR */}
                  {activeFloor === "patio" && (
                    <>
                      <div className="absolute inset-x-[8%] top-1/2 border-t-2 border-dashed border-[#cbb899]" />
                      <div className="absolute bottom-[8%] left-[8%] size-8 rounded-full border border-[#d9c7a8] bg-[#eee4d2]" />
                      <div className="absolute bottom-[8%] right-[8%] size-8 rounded-full border border-[#d9c7a8] bg-[#eee4d2]" />
                    </>
                  )}

                  {/* BAR COUNTER */}
                  {activeFloor === "bar" && (
                    <div className="absolute left-[8%] right-[8%] top-[58%] h-[18%] rounded-2xl border border-[#c9ad85] bg-[#e6d0ad] shadow-sm">
                      <div className="absolute inset-0 grid place-items-center text-xs font-bold uppercase tracking-[0.25em] text-[#96794f]">
                        Bar Counter
                      </div>
                    </div>
                  )}

                  {/* PRIVATE ROOM */}
                  {activeFloor === "private" && (
                    <div className="absolute inset-[8%] rounded-3xl border-2 border-dashed border-[#d4c3a8]">
                      <span className="absolute left-4 top-4 text-[10px] font-bold uppercase tracking-widest text-[#b09c7d]">
                        Private Dining Room
                      </span>
                    </div>
                  )}

                  {/* TABLES */}
                  {floorTables.map((table) => {
                    const selected = table.id === tableId;
                    const occupied = table.status === "occupied";
                    const tooSmall = table.seats < guestCount;
                    const disabled = occupied || tooSmall;

                    return (
                      <button
                        key={table.id}
                        type="button"
                        aria-pressed={selected}
                        aria-label={`Table ${table.number}, ${table.seats} seats, ${occupied ? "occupied" : "available"}`}
                        disabled={disabled}
                        onClick={() => chooseTable(table)}
                        style={{
                          left: `${table.x}%`,
                          top: `${table.y}%`,
                        }}
                        className={`absolute z-[1] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center gap-1 border-2 transition-colors duration-150 ${TABLE_WIDTH[table.shape]} ${
                          selected
                            ? "z-10 border-[#e56a19] bg-[#fff0df] text-[#b9510c] shadow-[0_0_0_5px_rgba(229,106,25,0.15)]"
                            : occupied
                              ? "cursor-not-allowed border-[#c8beb0] bg-[#e3ddd4] text-[#93897c]"
                              : tooSmall
                                ? "cursor-not-allowed border-[#ddd3c5] bg-[#eee8df] text-[#aaa092] opacity-60"
                                : "border-[#a6c5a9] bg-[#e8f2e8] text-[#39744a] hover:border-[#e56a19] hover:bg-[#fff0df]"
                        }`}
                      >
                        <span className="text-sm font-black">
                          {table.number}
                        </span>

                        <span className="flex items-center gap-1 text-[10px] font-semibold opacity-80">
                          <Users size={11} />
                          {table.seats}
                        </span>

                        {selected && (
                          <span className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center rounded-full bg-[#e56a19] text-white shadow">
                            <Check size={12} />
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* FIXED CANVAS LABEL */}
                  <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-lg border border-[#e5d9c7] bg-white/90 px-3 py-1.5 text-[9px] font-bold uppercase tracking-widest text-[#a08e75]">
                    <CircleDot size={11} />
                    Floor plan
                  </div>
                </div>
              </div>

              <div className="border-t border-[#eee5d8] px-5 py-4 text-[11px] text-[#9a8b76] sm:px-7">
                Select an available table. Table sizes and floor-plan dimensions remain fixed.
              </div>
            </div>
          </section>

          {/* SELECTION SUMMARY */}
          <aside className="rounded-[28px] border border-[#e8dece] bg-white p-6 shadow-[0_15px_50px_rgba(54,38,18,0.05)] xl:sticky xl:top-6">

            <div className="mb-7 flex items-center gap-3">
              <div className="grid size-12 place-items-center rounded-2xl bg-[#fff0df] text-[#e56a19]">
                <Armchair size={22} />
              </div>

              <div>
                <h2 className="font-bold">Your seating</h2>
                <p className="mt-1 text-xs text-[#988974]">
                  Dining selection
                </p>
              </div>
            </div>

            {/* PARTY SIZE */}
            <div className="flex items-center justify-between border-b border-[#eee7dd] pb-4">
              <span className="text-sm text-[#8c806f]">
                Party size
              </span>

              <span className="text-sm font-bold">
                {guestCount} {guestCount === 1 ? "Guest" : "Guests"}
              </span>
            </div>

            {/* DINING AREA */}
            <div className="flex items-center justify-between border-b border-[#eee7dd] py-4">
              <span className="text-sm text-[#8c806f]">
                Dining area
              </span>

              <span className="text-sm font-bold">
                {selectedTable
                  ? floors.find((floor) => floor.id === selectedTable.floor)?.label
                  : "Not selected"}
              </span>
            </div>

            {/* SELECTED TABLE */}
            <div className="mt-5 rounded-2xl bg-[#f8f4ec] p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#a18f75]">
                Selected table
              </p>

              {selectedTable ? (
                <div className="mt-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-2xl font-black">
                      Table {selectedTable.number}
                    </h3>

                    <p className="mt-1 text-xs text-[#8c806f]">
                      Capacity: {selectedTable.seats} guests
                    </p>
                  </div>

                  <div className="grid size-11 place-items-center rounded-xl bg-[#e5f0e5] text-[#39744a]">
                    <Check size={20} />
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-sm leading-relaxed text-[#8c806f]">
                  Choose an available table from the floor plan to continue.
                </p>
              )}
            </div>

            {/* BUTTON */}
            <button
              type="button"
              onClick={continueToCheckout}
              disabled={
                !selectedTable ||
                selectedTable.status !== "available" ||
                selectedTable.seats < guestCount
              }
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2690d] px-5 py-4 text-sm font-bold text-white transition-colors hover:bg-[#d95c0b] disabled:cursor-not-allowed disabled:bg-[#d8cfc1]"
            >
              Continue to checkout
              <ChevronRight size={17} />
            </button>

            <p className="mt-4 text-center text-[10px] leading-relaxed text-[#a29583]">
              Your table and party size are saved with your cart.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
