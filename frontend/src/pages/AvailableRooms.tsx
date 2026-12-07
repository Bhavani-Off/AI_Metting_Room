
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Users,
  SlidersHorizontal,
  Building2,
  Sparkles,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { motion } from "framer-motion";

import RoomCard from "../components/RoomCard";
import { getRooms } from "../services/api";
import type { Room } from "../types";

interface Props {
  onBook: (roomId: string) => void;
}

export default function AvailableRooms({ onBook }: Props) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [capacity, setCapacity] = useState("all");
  const [facility, setFacility] = useState("all");

  // ----------------------------------
  // LOAD ROOMS FROM FASTAPI
  // ----------------------------------
  const fetchRooms = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getRooms();

      setRooms(response.data.rooms ?? []);
    } catch (err) {
      console.error("Room loading error:", err);

      setError(
        "Unable to load meeting rooms. Please check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // ----------------------------------
  // FILTER ROOMS
  // ----------------------------------
  const filteredRooms = useMemo(() => {
    return rooms.filter((room) => {
      const matchesSearch = room.room_name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesCapacity =
        capacity === "all" || room.capacity >= Number(capacity);

      const matchesFacility =
        facility === "all" || room.facilities.includes(facility);

      return matchesSearch && matchesCapacity && matchesFacility;
    });
  }, [rooms, search, capacity, facility]);

  // ----------------------------------
  // CLEAR FILTERS
  // ----------------------------------
  const clearFilters = () => {
    setSearch("");
    setCapacity("all");
    setFacility("all");
  };

  return (
    <div className="min-h-screen space-y-7 bg-[#fff7f8] p-5 sm:p-8">

      {/* PAGE HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#f5dfe3] bg-gradient-to-r from-[#ffe4e8] via-[#fff0f2] to-[#fff1f5] p-7 sm:p-9"
      >
        <div className="relative z-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-[#bd7888]">
            <Sparkles size={16} />
            WORKSPACE DIRECTORY
          </div>

          <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
            Find your perfect meeting room
          </h1>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
            Explore your workspace, discover room facilities and choose
            the right space for productive meetings.
          </p>

          <div className="mt-5 flex items-center gap-2 text-sm font-medium text-[#bd7888]">
            <Building2 size={17} />
            {rooms.length} rooms in your workspace
          </div>
        </div>

        <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full bg-rose-200/40 blur-3xl" />
        <div className="absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-pink-200/40 blur-3xl" />
      </motion.div>

      {/* FILTER SECTION */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-2xl border border-[#f5dfe3] bg-white p-4 shadow-sm"
      >
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal size={17} className="text-[#c58a98]" />
            <h3 className="text-sm font-bold text-slate-700">
              Find your room
            </h3>
          </div>

          <span className="rounded-full bg-[#fff1f3] px-3 py-1 text-xs font-semibold text-[#bd7888]">
            {filteredRooms.length} results
          </span>
        </div>

        <div className="flex flex-col gap-3 md:flex-row">

          {/* SEARCH */}
          <div className="group flex flex-1 items-center gap-3 rounded-xl border border-slate-200 bg-[#fffafb] px-4 transition-all focus-within:border-[#d99aa6] focus-within:bg-white focus-within:ring-4 focus-within:ring-rose-50">
            <Search
              size={18}
              className="text-slate-400 transition-colors group-focus-within:text-[#bd7888]"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search room..."
              className="w-full bg-transparent py-3 text-sm text-slate-700 outline-none placeholder:text-slate-400"
            />
          </div>

          {/* CAPACITY */}
          <select
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="cursor-pointer rounded-xl border border-slate-200 bg-[#fffafb] px-4 py-3 text-sm text-slate-600 outline-none transition focus:border-[#d99aa6] focus:ring-4 focus:ring-rose-50"
          >
            <option value="all">Any capacity</option>
            <option value="4">4+ people</option>
            <option value="6">6+ people</option>
            <option value="8">8+ people</option>
            <option value="10">10+ people</option>
          </select>

          {/* FACILITY */}
          <select
            value={facility}
            onChange={(e) => setFacility(e.target.value)}
            className="cursor-pointer rounded-xl border border-slate-200 bg-[#fffafb] px-4 py-3 text-sm text-slate-600 outline-none transition focus:border-[#d99aa6] focus:ring-4 focus:ring-rose-50"
          >
            <option value="all">All facilities</option>
            <option value="Projector">Projector</option>
            <option value="Whiteboard">Whiteboard</option>
            <option value="Video Call">Video Call</option>
            <option value="WiFi">WiFi</option>
          </select>
        </div>
      </motion.div>

      {/* ROOM COUNT */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-800">
            Meeting Spaces
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Select a room to continue with your booking
          </p>
        </div>

        <span className="rounded-lg bg-[#fce7eb] px-3 py-2 text-xs font-semibold text-[#a96f7c]">
          {filteredRooms.length} Rooms
        </span>
      </div>

      {/* LOADING */}
      {loading && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="animate-pulse overflow-hidden rounded-2xl border border-rose-100 bg-white"
            >
              <div className="h-36 bg-[#fce7eb]" />
              <div className="space-y-3 p-5">
                <div className="h-4 w-1/2 rounded bg-rose-100" />
                <div className="h-3 w-2/3 rounded bg-rose-50" />
                <div className="h-8 rounded bg-rose-50" />
                <div className="h-10 rounded bg-rose-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ERROR */}
      {!loading && error && (
        <div className="rounded-3xl border border-rose-200 bg-white p-10 text-center shadow-sm">
          <AlertCircle className="mx-auto mb-3 text-rose-400" size={35} />

          <h3 className="font-bold text-slate-700">
            Unable to load rooms
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            {error}
          </p>

          <button
            onClick={fetchRooms}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#d99aa6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c98795]"
          >
            <RefreshCw size={15} />
            Retry
          </button>
        </div>
      )}

      {/* ROOM CARDS */}
      {!loading && !error && filteredRooms.length > 0 && (
        <motion.div
          layout
          className="grid gap-6 md:grid-cols-2 xl:grid-cols-3"
        >
          {filteredRooms.map((room, index) => (
            <motion.div
              key={room.room_id}
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
            >
              <RoomCard room={room} onBook={onBook} />
            </motion.div>
          ))}
        </motion.div>
      )}

      {/* EMPTY STATE */}
      {!loading && !error && filteredRooms.length === 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-3xl border border-dashed border-rose-200 bg-white p-12 text-center shadow-sm"
        >
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#fff1f3]">
            <Users className="text-[#c58a98]" size={30} />
          </div>

          <h3 className="font-bold text-slate-700">
            No matching rooms found
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Try changing your search or filter options.
          </p>

          <button
            onClick={clearFilters}
            className="mt-5 rounded-xl bg-[#d99aa6] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c98795]"
          >
            Clear filters
          </button>
        </motion.div>
      )}
    </div>
  );
}
