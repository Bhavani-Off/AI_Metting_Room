
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CalendarDays,
  Users,
  CheckCircle2,
  X,
  Clock,
  Building2,
  Loader2,
  AlertCircle,
  Bot,
  RefreshCw,
  User,
} from "lucide-react";
import axios from "axios";

import { getRooms, createBooking } from "../services/api";
import type { Room } from "../types";

interface Props {
  selectedRoomId: string;
  employeeId: string;
  onBookingComplete: (booking: {
    roomId: string;
    date: string;
    startTime: string;
    endTime: string;
    attendees: number;
    purpose: string;
  }) => void;
}

type BookingStatus = "success" | "failed" | "";

const employeeIds = Array.from(
  { length: 10 },
  (_, index) => `EMP${String(index + 1).padStart(2, "0")}`
);

export default function BookRoom({
  selectedRoomId,
  employeeId,
  onBookingComplete,
}: Props) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState(selectedRoomId || "");

  const [selectedEmployeeId, setSelectedEmployeeId] = useState(
    employeeIds.includes(employeeId) ? employeeId : "EMP01"
  );

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [endTime, setEndTime] = useState("11:00");
  const [attendees, setAttendees] = useState(3);
  const [purpose, setPurpose] = useState("");

  const [loadingRooms, setLoadingRooms] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [bookingStatus, setBookingStatus] =
    useState<BookingStatus>("");

  const [showConfirmation, setShowConfirmation] = useState(false);

  // ----------------------------------
  // LOAD ROOMS FROM FASTAPI
  // ----------------------------------

  const fetchRooms = async () => {
    try {
      setLoadingRooms(true);
      setError("");

      const response = await getRooms();
      const roomList = response.data.rooms ?? [];

      setRooms(roomList);

      if (roomList.length > 0) {
        const selected = roomList.find(
          (room) => room.room_id === selectedRoomId
        );

        setRoomId(selected?.room_id ?? roomList[0].room_id);
      }
    } catch (err) {
      console.error("Room loading error:", err);
      setError(
        "Unable to load rooms. Please check your backend connection."
      );
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    fetchRooms();
  }, []);

  // Update selected room when coming from Meeting Spaces

  useEffect(() => {
    if (
      selectedRoomId &&
      rooms.some((room) => room.room_id === selectedRoomId)
    ) {
      setRoomId(selectedRoomId);
    }
  }, [selectedRoomId, rooms]);

  const room = rooms.find((item) => item.room_id === roomId);

  // ----------------------------------
  // DATE HELPERS
  // ----------------------------------

  const getLocalDateString = (value: Date) => {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, "0");
    const day = String(value.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const today = new Date();
  const minDate = getLocalDateString(today);

  const maxDateValue = new Date(today);
  maxDateValue.setDate(maxDateValue.getDate() + 30);

  const maxDate = getLocalDateString(maxDateValue);

  // ----------------------------------
  // VALIDATION
  // ----------------------------------

  const validateBooking = () => {
    if (!selectedEmployeeId) {
      return "Please select an Employee ID.";
    }

    if (!room) {
      return "Please select a meeting room.";
    }

    if (!date || !purpose.trim()) {
      return "Please enter the meeting date and purpose.";
    }

    if (!Number.isInteger(attendees) || attendees < 1) {
      return "Enter a valid number of attendees.";
    }

    if (attendees > room.capacity) {
      return `Attendees must be between 1 and ${room.capacity}.`;
    }

    if (startTime >= endTime) {
      return "End time must be after start time.";
    }

    if (
      startTime.slice(3) !== "00" &&
      startTime.slice(3) !== "30"
    ) {
      return "Start time must use 30-minute intervals.";
    }

    if (
      endTime.slice(3) !== "00" &&
      endTime.slice(3) !== "30"
    ) {
      return "End time must use 30-minute intervals.";
    }

    const [startHour, startMinute] = startTime
      .split(":")
      .map(Number);

    const [endHour, endMinute] = endTime
      .split(":")
      .map(Number);

    const start = startHour * 60 + startMinute;
    const end = endHour * 60 + endMinute;

    const duration = end - start;

    if (duration < 30 || duration > 180) {
      return "Meeting duration must be between 30 minutes and 3 hours.";
    }

    if (startTime < "09:00" || endTime > "19:00") {
      return "Working hours are 09:00 AM to 07:00 PM.";
    }

    const [year, month, day] = date.split("-").map(Number);
    const selectedDate = new Date(year, month - 1, day);

    const currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0);

    const maxBookingDate = new Date(currentDate);
    maxBookingDate.setDate(maxBookingDate.getDate() + 30);

    if (
      selectedDate <= currentDate ||
      selectedDate > maxBookingDate
    ) {
      return "Select a future date within the next 30 days.";
    }

    if ([0, 6].includes(selectedDate.getDay())) {
      return "Bookings are allowed Monday to Friday only.";
    }

    return "";
  };

  // ----------------------------------
  // REVIEW BOOKING
  // ----------------------------------

  const submitBooking = () => {
    setError("");
    setAiResponse("");
    setBookingStatus("");

    const validationError = validateBooking();

    if (validationError) {
      setError(validationError);
      return;
    }

    setShowConfirmation(true);
  };

  // ----------------------------------
  // DETECT BOOKING RESULT
  // ----------------------------------

  const detectBookingStatus = (
    message: string
  ): BookingStatus => {
    const text = message.toLowerCase();

    const failedKeywords = [
      "already booked",
      "not available",
      "unavailable",
      "booking failed",
      "could not book",
      "couldn't book",
      "unable to book",
      "cannot book",
      "can't book",
      "no availability",
      "availability check failed",
      "not been booked",
      "not confirmed",
      "conflict",
      "please choose another",
      "unable to confirm",
    ];

    const successKeywords = [
      "booking confirmed",
      "successfully booked",
      "booking successful",
      "has been booked",
      "reservation confirmed",
      "booking id:",
    ];

    if (
      failedKeywords.some((keyword) => text.includes(keyword))
    ) {
      return "failed";
    }

    if (
      successKeywords.some((keyword) => text.includes(keyword))
    ) {
      return "success";
    }

    // Unknown response must never be treated as success.
    return "failed";
  };

  // ----------------------------------
  // CONFIRM AND SAVE BOOKING
  // ----------------------------------

  const confirmBooking = async () => {
    if (!room) return;

    try {
      setSubmitting(true);
      setError("");
      setAiResponse("");
      setBookingStatus("");

      const bookingData = {
        employee_id: selectedEmployeeId,
        room_name: room.room_name,
        booking_date: date,
        start_time: startTime,
        end_time: endTime,
        purpose: purpose.trim(),
        attendees,
      };

      const response = await createBooking(bookingData);

      const message = String(
        response.data.message || "No response received from AI."
      );

      // Always display the complete AI response.
      setAiResponse(message);

      const status = detectBookingStatus(message);

      setBookingStatus(status);
      setShowConfirmation(false);

      // Booking failed: preserve all form values.
      if (status === "failed") {
        return;
      }

      // Booking successful.
      onBookingComplete({
        roomId,
        date,
        startTime,
        endTime,
        attendees,
        purpose,
      });

      // Reset form only after success.
      setDate("");
      setStartTime("10:00");
      setEndTime("11:00");
      setAttendees(3);
      setPurpose("");

    } catch (err) {
      console.error("Booking error:", err);

      if (axios.isAxiosError(err)) {
        const detail = err.response?.data?.detail;

        setError(
          typeof detail === "string"
            ? detail
            : err.response?.data?.message ||
                "Unable to complete booking. Please try again."
        );
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // ----------------------------------
  // PAGE UI
  // ----------------------------------

  return (
    <div className="min-h-screen space-y-7 bg-[#fff7f8] p-5 sm:p-8">

      {/* HEADER */}

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#f5dfe3] bg-gradient-to-r from-[#ffe4e8] via-[#fff0f2] to-[#fff1f5] p-7"
      >
        <div className="relative z-10">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-[#bd7888]">
            <Building2 size={16} />
            WORKSPACE RESERVATION
          </div>

          <h1 className="text-2xl font-bold text-slate-800 sm:text-3xl">
            Book a Meeting Room
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Schedule your next meeting in a few simple steps.
          </p>
        </div>

        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-rose-200/40 blur-3xl" />
      </motion.div>

      {/* AI RESPONSE */}

      <AnimatePresence>
        {aiResponse && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className={`rounded-2xl border p-6 shadow-sm ${
              bookingStatus === "success"
                ? "border-green-200 bg-green-50"
                : "border-[#f5dfe3] bg-white"
            }`}
          >
            <div className="mb-4 flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  bookingStatus === "success"
                    ? "bg-green-100 text-green-600"
                    : "bg-[#fff0f2] text-[#bd7888]"
                }`}
              >
                {bookingStatus === "success" ? (
                  <CheckCircle2 size={22} />
                ) : (
                  <Bot size={22} />
                )}
              </div>

              <div>
                <h3 className="font-bold text-slate-800">
                  {bookingStatus === "success"
                    ? "Booking Confirmed"
                    : "MeetSpace AI Response"}
                </h3>

                <p className="text-xs text-slate-500">
                  {bookingStatus === "success"
                    ? "Your meeting request was confirmed."
                    : "Please review the AI response below."}
                </p>
              </div>
            </div>

            <div className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">
              {aiResponse}
            </div>

            {bookingStatus === "failed" && (
              <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#f5dfe3] bg-[#fff5f6] p-4">
                <AlertCircle
                  size={19}
                  className="mt-0.5 shrink-0 text-[#bd7888]"
                />

                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Booking not confirmed
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    Your booking has not been confirmed. Choose
                    another room or change the meeting time.
                  </p>
                </div>
              </div>
            )}

            {bookingStatus === "failed" && (
              <button
                onClick={() => {
                  setAiResponse("");
                  setBookingStatus("");
                  setError("");
                }}
                className="mt-4 flex items-center gap-2 rounded-xl bg-[#d99aa6] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#c98795]"
              >
                <RefreshCw size={16} />
                Try Another Room / Time
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ERROR MESSAGE */}

      {error && !showConfirmation && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-600">
          <AlertCircle size={20} className="shrink-0" />
          {error}
        </div>
      )}

      <div className="grid gap-7 xl:grid-cols-3">

        {/* ROOM SELECTION */}

        <div className="space-y-5 xl:col-span-2">
          <div>
            <h2 className="text-lg font-bold text-slate-800">
              Choose Your Room
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Select a room based on your meeting requirements.
            </p>
          </div>

          {loadingRooms ? (
            <div className="grid gap-4 md:grid-cols-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-36 animate-pulse rounded-2xl bg-[#fce7eb]"
                />
              ))}
            </div>
          ) : rooms.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {rooms.map((item, index) => (
                <motion.button
                  key={item.room_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.08 }}
                  whileHover={{ y: -4 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setRoomId(item.room_id);
                    setError("");
                    setAiResponse("");
                    setBookingStatus("");
                  }}
                  className={`rounded-2xl border-2 bg-white p-5 text-left shadow-sm transition-all ${
                    roomId === item.room_id
                      ? "border-[#d99aa6] bg-[#fffafb] shadow-rose-100"
                      : "border-[#f5e5e8] hover:border-[#edcbd2]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-slate-800">
                      {item.room_name}
                    </h3>

                    {roomId === item.room_id && (
                      <CheckCircle2
                        size={21}
                        className="text-[#c58a98]"
                      />
                    )}
                  </div>

                  <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
                    <Users size={16} className="text-[#c58a98]" />
                    {item.capacity} people
                  </p>

                  <p className="mt-3 text-xs leading-5 text-slate-400">
                    {item.facilities.join(" • ")}
                  </p>
                </motion.button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-rose-100 bg-white p-8 text-center">
              <p className="font-semibold text-slate-700">
                No meeting rooms available.
              </p>

              <button
                onClick={fetchRooms}
                className="mt-4 rounded-xl bg-[#d99aa6] px-5 py-2 text-sm text-white"
              >
                Retry
              </button>
            </div>
          )}
        </div>

        {/* BOOKING FORM */}

        <div className="h-fit rounded-2xl border border-[#f5dfe3] bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-800">
            Booking Details
          </h2>

          {/* EMPLOYEE ID DROPDOWN */}

          <div className="mt-5">
            <label className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700">
              <User size={16} className="text-[#c58a98]" />
              Employee ID
            </label>

            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-700 outline-none transition focus:border-[#d99aa6] focus:ring-4 focus:ring-rose-50"
            >
              {employeeIds.map((id) => (
                <option key={id} value={id}>
                  {id}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-6 space-y-5">

            {/* SELECTED ROOM */}

            <div className="rounded-xl bg-[#fff5f6] p-3">
              <p className="text-xs text-[#a97882]">
                Selected Room
              </p>

              <p className="mt-1 font-semibold text-slate-700">
                {room?.room_name || "Select a room"}
              </p>

              <p className="mt-1 text-xs text-slate-500">
                Maximum capacity: {room?.capacity ?? "-"}
              </p>
            </div>

            {/* DATE */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Meeting Date
              </label>

              <div className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 transition focus-within:border-[#d99aa6]">
                <CalendarDays
                  size={17}
                  className="text-[#c58a98]"
                />

                <input
                  type="date"
                 min={new Date(Date.now() + 86400000).toISOString().split("T")[0]}
                //   max={maxDate}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full py-3 text-sm text-slate-700 outline-none"
                />
              </div>
            </div>

            {/* TIME */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Meeting Time
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="mb-1 block text-xs text-slate-400">
                    Start Time
                  </span>

                  <input
                    type="time"
                    step="60"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#d99aa6]"
                  />
                </div>

                <div>
                  <span className="mb-1 block text-xs text-slate-400">
                    End Time
                  </span>

                  <input
                    type="time"
                    step="60"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#d99aa6]"
                  />
                </div>
              </div>
            </div>

            {/* ATTENDEES */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Attendees
              </label>

              <input
                type="number"
                min="1"
                max={room?.capacity ?? 1}
                value={attendees}
                onChange={(e) => setAttendees(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-[#d99aa6]"
              />

              <p className="mt-1 text-xs text-slate-400">
                Maximum capacity: {room?.capacity ?? "-"}
              </p>
            </div>

            {/* PURPOSE */}

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Meeting Purpose
              </label>

              <textarea
                rows={3}
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                placeholder="Enter meeting purpose..."
                className="w-full resize-none rounded-xl border border-slate-200 p-3 text-sm outline-none transition focus:border-[#d99aa6] focus:ring-4 focus:ring-rose-50"
              />
            </div>

            {/* REVIEW BUTTON */}

            <motion.button
              whileTap={{ scale: 0.98 }}
              disabled={loadingRooms || !room || submitting}
              onClick={submitBooking}
              className="w-full rounded-xl bg-[#d99aa6] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#c98795] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Review Booking
            </motion.button>
          </div>
        </div>
      </div>

      {/* CONFIRMATION MODAL */}

      <AnimatePresence>
        {showConfirmation && room && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/50 p-4 backdrop-blur-sm"
            onClick={() =>
              !submitting && setShowConfirmation(false)
            }
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-3xl border border-rose-100 bg-white p-7 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-800">
                    Confirm Booking
                  </h2>

                  <p className="mt-1 text-xs text-slate-400">
                    Please review your meeting details.
                  </p>
                </div>

                <button
                  disabled={submitting}
                  onClick={() => setShowConfirmation(false)}
                  className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 disabled:opacity-50"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="mt-5 space-y-4 rounded-2xl bg-[#fff7f8] p-5 text-sm text-slate-600">
                <p>
                  <strong className="text-slate-800">
                    Employee ID:
                  </strong>{" "}
                  {selectedEmployeeId}
                </p>

                <p>
                  <strong className="text-slate-800">
                    Room:
                  </strong>{" "}
                  {room.room_name}
                </p>

                <p>
                  <strong className="text-slate-800">
                    Date:
                  </strong>{" "}
                  {date}
                </p>

                <p className="flex items-center gap-2">
                  <Clock
                    size={15}
                    className="text-[#c58a98]"
                  />
                  {startTime} - {endTime}
                </p>

                <p>
                  <strong className="text-slate-800">
                    Attendees:
                  </strong>{" "}
                  {attendees}
                </p>

                <p>
                  <strong className="text-slate-800">
                    Purpose:
                  </strong>{" "}
                  {purpose}
                </p>
              </div>

              <button
                disabled={submitting}
                onClick={confirmBooking}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d99aa6] py-3 font-semibold text-white transition hover:bg-[#c98795] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2
                      size={18}
                      className="animate-spin"
                    />
                    Booking...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={18} />
                    Confirm and Save
                  </>
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
