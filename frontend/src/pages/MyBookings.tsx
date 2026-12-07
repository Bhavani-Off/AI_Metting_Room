
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  DoorOpen,
  CalendarDays,
  Clock,
  Users,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  ClipboardList,
  Trash2,
  User,
} from "lucide-react";
import axios from "axios";

import {
  getRooms,
  getAllBookings,
  cancelBooking,
} from "../services/api";

import type { Room, Booking } from "../types";

export default function MyBookings() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelSuccess, setCancelSuccess] = useState("");

  const [cancellingId, setCancellingId] = useState<string | null>(
    null
  );

  // ----------------------------------
  // FETCH ROOMS AND BOOKINGS
  // ----------------------------------

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [roomResponse, bookingResponse] = await Promise.all([
        getRooms(),
        getAllBookings(),
      ]);

      setRooms(roomResponse.data.rooms ?? []);
      setBookings(bookingResponse.data.bookings ?? []);
    } catch (err) {
      console.error("Booking status API error:", err);
      setError("Unable to load room booking status.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ----------------------------------
  // CANCEL BOOKING API
  // ----------------------------------

  const handleCancelBooking = async (booking: Booking) => {
    const confirmed = window.confirm(
      `Are you sure you want to cancel booking ${booking.booking_id} for ${booking.employee_id}?`
    );

    if (!confirmed) return;

    try {
      setCancellingId(booking.booking_id);
      setCancelError("");
      setCancelSuccess("");

      const response = await cancelBooking(
        booking.booking_id,
        booking.employee_id
      );

      if (response.data.success === false) {
        throw new Error(
          response.data.message || "Unable to cancel booking."
        );
      }

      setCancelSuccess(
        response.data.message ||
          `Booking ${booking.booking_id} cancelled successfully.`
      );

      // Refresh bookings after cancellation.
      await fetchData();
    } catch (err) {
      console.error("Cancel booking error:", err);

      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;

        setCancelError(
          typeof detail === "string"
            ? detail
            : err.response?.data?.message ||
                "Unable to cancel booking. Please try again."
        );
      } else if (err instanceof Error) {
        setCancelError(err.message);
      } else {
        setCancelError(
          "Something went wrong while cancelling the booking."
        );
      }
    } finally {
      setCancellingId(null);
    }
  };

  // ----------------------------------
  // ACTIVE BOOKINGS FOR EACH ROOM
  // ----------------------------------

  const getRoomBooking = (roomId: string) => {
    return bookings.filter(
      (booking) =>
        booking.room_id === roomId &&
        booking.status?.toLowerCase() !== "cancelled"
    );
  };

  // ----------------------------------
  // SEARCH ROOMS
  // ----------------------------------

  const filteredRooms = rooms.filter((room) => {
    const keyword = search.toLowerCase();

    return (
      room.room_name.toLowerCase().includes(keyword) ||
      room.room_id.toLowerCase().includes(keyword)
    );
  });

  // ----------------------------------
  // SUMMARY
  // ----------------------------------

  const bookedRooms = rooms.filter(
    (room) => getRoomBooking(room.room_id).length > 0
  ).length;

  const availableRooms = rooms.length - bookedRooms;

  const activeBookings = bookings.filter(
    (booking) => booking.status?.toLowerCase() !== "cancelled"
  );

  // ----------------------------------
  // LOADING
  // ----------------------------------

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#fff7f8]">
        <div className="text-center">
          <Loader2
            className="mx-auto animate-spin text-[#d99aa6]"
            size={36}
          />

          <p className="mt-3 text-sm text-slate-500">
            Loading room status...
          </p>
        </div>
      </div>
    );
  }

  // ----------------------------------
  // ERROR
  // ----------------------------------

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-[#fff7f8] p-5">
        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-8 text-center">
          <AlertCircle
            className="mx-auto text-rose-400"
            size={35}
          />

          <p className="mt-3 text-sm text-slate-600">
            {error}
          </p>

          <button
            onClick={fetchData}
            className="mt-5 flex items-center gap-2 rounded-xl bg-[#d99aa6] px-5 py-3 text-sm text-white"
          >
            <RefreshCw size={16} />
            Retry
          </button>
        </div>
      </div>
    );
  }

  // ----------------------------------
  // PAGE UI
  // ----------------------------------

  return (
    <div className="min-h-screen space-y-7 bg-[#fff7f8] p-5 sm:p-8">

      {/* HEADER */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl border border-[#f5dfe3] bg-gradient-to-r from-[#ffe4e8] via-[#fff0f2] to-[#fff1f5] p-7"
      >
        <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#bd7888]">
          <ClipboardList size={16} />
          ROOM MANAGEMENT
        </div>

        <h1 className="mt-3 text-3xl font-bold text-slate-800">
          Room Booking Status
        </h1>

        <p className="mt-2 text-sm text-slate-500">
          View meeting room reservations, employee details and manage bookings.
        </p>
      </motion.div>

      {/* CANCEL SUCCESS */}

      {cancelSuccess && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 size={20} className="shrink-0" />
          <p>{cancelSuccess}</p>
        </div>
      )}

      {/* CANCEL ERROR */}

      {cancelError && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600">
          <AlertCircle size={20} className="shrink-0" />
          <p>{cancelError}</p>
        </div>
      )}

      {/* SUMMARY */}

      <div className="grid gap-4 sm:grid-cols-3">

        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-5">
          <p className="text-sm text-slate-400">
            Total Rooms
          </p>

          <h2 className="mt-2 text-3xl font-bold text-slate-800">
            {rooms.length}
          </h2>
        </div>

        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-5">
          <p className="text-sm text-slate-400">
            Booked Rooms
          </p>

          <h2 className="mt-2 text-3xl font-bold text-rose-500">
            {bookedRooms}
          </h2>
        </div>

        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-5">
          <p className="text-sm text-slate-400">
            Available Rooms
          </p>

          <h2 className="mt-2 text-3xl font-bold text-green-600">
            {availableRooms}
          </h2>
        </div>

      </div>

      {/* SEARCH */}

      <div className="flex items-center gap-3 rounded-xl border border-[#f2dfe3] bg-white px-4 shadow-sm focus-within:border-[#d99aa6]">
        <Search size={18} className="text-[#c58a98]" />

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search room name or room ID..."
          className="w-full bg-transparent py-4 text-sm text-slate-700 outline-none"
        />
      </div>

      {/* ROOM STATUS CARDS */}

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">

        {filteredRooms.map((room, index) => {
          const roomBookings = getRoomBooking(room.room_id);
          const isBooked = roomBookings.length > 0;

          return (
            <motion.div
              key={room.room_id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="rounded-2xl border border-[#f5dfe3] bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >

              {/* ROOM HEADER */}

              <div className="flex items-start justify-between">

                <div className="rounded-xl bg-[#fff0f2] p-3 text-[#c58a98]">
                  <DoorOpen size={23} />
                </div>

                <span
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
                    isBooked
                      ? "border-rose-200 bg-rose-50 text-rose-600"
                      : "border-green-200 bg-green-50 text-green-700"
                  }`}
                >
                  {isBooked ? (
                    <XCircle size={14} />
                  ) : (
                    <CheckCircle2 size={14} />
                  )}

                  {isBooked ? "Booked" : "Available"}
                </span>

              </div>

              {/* ROOM DETAILS */}

              <h3 className="mt-5 text-lg font-bold text-slate-800">
                {room.room_name}
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                Room ID: {room.room_id}
              </p>

              <div className="mt-4 flex items-center gap-2 text-sm text-slate-500">
                <Users size={16} className="text-[#c58a98]" />
                Capacity: {room.capacity}
              </div>

              {/* BOOKINGS */}

              <div className="mt-4 border-t border-[#f8ecee] pt-4">

                {roomBookings.length > 0 ? (

                  <div className="space-y-3">

                    {roomBookings.map((booking) => {

                      const isCancelling =
                        cancellingId === booking.booking_id;

                      return (
                        <div
                          key={booking.booking_id}
                          className="rounded-xl border border-[#f5e5e8] bg-[#fff7f8] p-4"
                        >

                          {/* BOOKING ID */}

                          <div className="flex items-center justify-between gap-2">

                            <p className="text-sm font-bold text-slate-800">
                              {booking.booking_id}
                            </p>

                            <span className="rounded-full bg-green-50 px-2.5 py-1 text-[10px] font-semibold text-green-700">
                              Active
                            </span>

                          </div>

                          {/* EMPLOYEE ID */}

                          <div className="mt-3 flex items-center gap-2">
                            <User
                              size={15}
                              className="text-[#c58a98]"
                            />

                            <span className="text-xs text-slate-500">
                              Employee ID:
                            </span>

                            <span className="text-xs font-bold text-[#bd7888]">
                              {booking.employee_id}
                            </span>
                          </div>

                          {/* PURPOSE */}

                          <p className="mt-3 text-sm font-medium text-slate-700">
                            {booking.purpose}
                          </p>

                          {/* DATE AND TIME */}

                          <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-500">

                            <span className="flex items-center gap-1">
                              <CalendarDays size={13} />
                              {booking.date}
                            </span>

                            <span className="flex items-center gap-1">
                              <Clock size={13} />
                              {booking.start_time} - {booking.end_time}
                            </span>

                          </div>

                          {/* ATTENDEES */}

                          <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
                            <Users size={14} />
                            {booking.attendees} attendees
                          </div>

                          {/* CANCEL BUTTON */}

                          <button
                            disabled={isCancelling}
                            onClick={() =>
                              handleCancelBooking(booking)
                            }
                            className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            {isCancelling ? (
                              <>
                                <Loader2
                                  size={15}
                                  className="animate-spin"
                                />
                                Cancelling...
                              </>
                            ) : (
                              <>
                                <Trash2 size={15} />
                                Cancel Booking
                              </>
                            )}
                          </button>

                        </div>
                      );
                    })}

                  </div>

                ) : (

                  <p className="text-xs text-green-600">
                    No active bookings recorded.
                  </p>

                )}

              </div>
            </motion.div>
          );
        })}

      </div>

      {/* NO ROOMS */}

      {filteredRooms.length === 0 && (
        <div className="rounded-2xl border border-[#f5dfe3] bg-white py-14 text-center">
          <Search
            size={30}
            className="mx-auto text-[#d99aa6]"
          />

          <p className="mt-3 font-semibold text-slate-700">
            No rooms found
          </p>
        </div>
      )}

      {/* NO BOOKINGS */}

      {activeBookings.length === 0 && rooms.length > 0 && (
        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-6 text-center">
          <ClipboardList
            size={28}
            className="mx-auto text-[#d99aa6]"
          />

          <p className="mt-3 font-semibold text-slate-700">
            No active bookings
          </p>

          <p className="mt-1 text-sm text-slate-400">
            There are currently no active room reservations.
          </p>
        </div>
      )}

      {/* REFRESH */}

      <div className="text-right">
        <button
          onClick={fetchData}
          className="inline-flex items-center gap-2 rounded-xl border border-[#f5dfe3] bg-white px-4 py-3 text-sm font-semibold text-[#bd7888] hover:bg-[#fff0f2]"
        >
          <RefreshCw size={15} />
          Refresh Status
        </button>
      </div>

    </div>
  );
}
