
import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  DoorOpen,
  CalendarCheck,
  Users,
  Clock,
  ArrowUpRight,
  Sparkles,
  RefreshCw,
  Loader2,
  AlertCircle,
  CalendarDays,
  CheckCircle2,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

import StatCard from "../components/StatCard";
import { getRooms, getAllBookings } from "../services/api";
import type { Room, Booking } from "../types";

const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const getLocalDate = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const formatTime = (time: string) => {
  if (!time) return "";

  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const formattedHour = hours % 12 || 12;

  return `${String(formattedHour).padStart(2, "0")}:${String(
    minutes
  ).padStart(2, "0")} ${suffix}`;
};

const formatDate = (date: string) => {
  if (!date) return "";

  const [year, month, day] = date.split("-").map(Number);

  return new Date(year, month - 1, day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const getBookingHours = (booking: Booking) => {
  if (!booking.start_time || !booking.end_time) return 0;

  const [startHour, startMinute] = booking.start_time.split(":").map(Number);
  const [endHour, endMinute] = booking.end_time.split(":").map(Number);

  const start = startHour * 60 + startMinute;
  const end = endHour * 60 + endMinute;

  return Math.max(0, (end - start) / 60);
};

const isCancelled = (booking: Booking) =>
  booking.status?.toLowerCase() === "cancelled";

export default function Dashboard() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchDashboardData = async () => {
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
      console.error("Dashboard API error:", err);
      setError("Unable to load dashboard data. Please check your API.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const today = getLocalDate();

  const activeBookings = useMemo(
    () => bookings.filter((booking) => !isCancelled(booking)),
    [bookings]
  );

  const todayBookings = useMemo(
    () =>
      activeBookings.filter((booking) => booking.date === today),
    [activeBookings, today]
  );

  const totalBookedHours = useMemo(
    () =>
      activeBookings.reduce(
        (total, booking) => total + getBookingHours(booking),
        0
      ),
    [activeBookings]
  );

  // Count rooms that have at least one active reservation.
  // This is reservation coverage, not live time-slot availability.
  const roomsWithReservations = useMemo(() => {
    const reservedRoomIds = new Set(
      activeBookings.map((booking) => booking.room_id)
    );

    return rooms.filter((room) => reservedRoomIds.has(room.room_id)).length;
  }, [rooms, activeBookings]);

  const roomsWithoutReservations =
    rooms.length - roomsWithReservations;

  // Actual booking count grouped by weekday.
  const meetingData = useMemo(() => {
    const counts: Record<string, number> = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };

    activeBookings.forEach((booking) => {
      if (!booking.date) return;

      const [year, month, day] = booking.date.split("-").map(Number);
      const date = new Date(year, month - 1, day);

      const weekdayIndex = (date.getDay() + 6) % 7;
      counts[weekdays[weekdayIndex]] += 1;
    });

    return weekdays.map((day) => ({
      day,
      bookings: counts[day],
    }));
  }, [activeBookings]);

  // Upcoming reservations from the actual API response.
  const upcomingMeetings = useMemo(() => {
    return activeBookings
      .filter((booking) => booking.date >= today)
      .sort((a, b) => {
        const first = `${a.date} ${a.start_time}`;
        const second = `${b.date} ${b.start_time}`;

        return first.localeCompare(second);
      })
      .slice(0, 5);
  }, [activeBookings, today]);

  if (loading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#fff7f8]">
        <div className="text-center">
          <Loader2 className="mx-auto animate-spin text-[#d99aa6]" size={38} />
          <p className="mt-3 text-sm text-slate-500">
            Loading dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center bg-[#fff7f8] p-5">
        <div className="rounded-2xl border border-[#f5dfe3] bg-white p-8 text-center">
          <AlertCircle className="mx-auto text-rose-400" size={36} />
          <p className="mt-3 text-sm text-slate-600">{error}</p>

          <button
            onClick={fetchDashboardData}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#d99aa6] px-5 py-3 text-sm font-semibold text-white hover:bg-[#c98795]"
          >
            <RefreshCw size={16} />
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen space-y-7 bg-[#fff7f8] p-5 sm:p-8">

      {/* HERO SECTION */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#f5dfe3] bg-gradient-to-r from-[#ffe4e8] via-[#fff0f2] to-[#fff1f5] p-8 sm:p-10"
      >
        <div className="relative z-10 max-w-xl">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold tracking-widest text-[#bd7888]">
            <Sparkles size={17} />
            SMART WORKSPACE
          </div>

          <h1 className="text-3xl font-bold leading-tight text-slate-800 sm:text-4xl">
            Manage your meetings.
            <br />
            Make every moment count.
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-slate-500">
            Find the perfect room and manage your meeting reservations
            effortlessly.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#bd7888] shadow-sm">
            Workspace Overview
            <ArrowUpRight size={17} />
          </div>
        </div>

        <div className="absolute -right-10 -top-20 h-72 w-72 rounded-full border-[40px] border-[#d99aa6]/10" />
        <div className="absolute -bottom-36 right-36 h-72 w-72 rounded-full bg-[#e9b8c2]/30 blur-3xl" />
        <div className="absolute right-10 top-10 h-32 w-32 rounded-full bg-white/50 blur-2xl" />
      </motion.div>

      {/* STAT CARDS */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Rooms"
          value={String(rooms.length)}
          subtitle="Across workspace"
          icon={DoorOpen}
          gradient="from-[#d99aa6] to-[#bd7888]"
          delay={0.1}
        />

        <StatCard
          title="Rooms With Reservations"
          value={String(roomsWithReservations)}
          subtitle="Rooms with recorded bookings"
          icon={CalendarCheck}
          gradient="from-[#c58a98] to-[#ad7182]"
          delay={0.2}
        />

        <StatCard
          title="Today's Bookings"
          value={String(todayBookings.length)}
          subtitle="Scheduled for today"
          icon={Users}
          gradient="from-[#dfa9b4] to-[#c58a98]"
          delay={0.3}
        />

        <StatCard
          title="Hours Booked"
          value={totalBookedHours.toFixed(1)}
          subtitle="Total active reservation hours"
          icon={Clock}
          gradient="from-[#bd8796] to-[#986779]"
          delay={0.4}
        />
      </div>

      {/* CHART AND ROOM SUMMARY */}
      <div className="grid gap-6 xl:grid-cols-3">

        {/* BOOKING CHART */}
        <motion.section
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-[#f5dfe3] bg-white p-6 shadow-sm xl:col-span-2"
        >
          <div className="mb-6">
            <h3 className="font-bold text-slate-800">
              Booking Activity
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Actual reservations grouped by weekday
            </p>
          </div>

          <div className="h-64">
            {activeBookings.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">
                No booking data available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={meetingData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#f5e7ea"
                  />

                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9b7e86", fontSize: 12 }}
                  />

                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#9b7e86", fontSize: 12 }}
                  />

                  <Tooltip
                    cursor={{ fill: "#fff1f3" }}
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #f5dfe3",
                      boxShadow: "0 8px 25px rgba(100,50,60,0.08)",
                    }}
                  />

                  <Bar
                    dataKey="bookings"
                    name="Bookings"
                    fill="#d99aa6"
                    radius={[7, 7, 0, 0]}
                    animationDuration={1200}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.section>

        {/* ROOM RESERVATION SUMMARY */}
        <motion.section
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="rounded-2xl border border-[#f5dfe3] bg-white p-6 shadow-sm"
        >
          <h3 className="font-bold text-slate-800">
            Room Reservations
          </h3>

          <p className="mt-1 text-xs text-slate-400">
            Based on recorded booking data
          </p>

          <div className="mt-7 space-y-7">
            {[
              {
                name: "Rooms with reservations",
                count: roomsWithReservations,
                color: "bg-[#d99aa6]",
              },
              {
                name: "Rooms without reservations",
                count: roomsWithoutReservations,
                color: "bg-emerald-400",
              },
            ].map((item, index) => {
              const percentage =
                rooms.length > 0
                  ? (item.count / rooms.length) * 100
                  : 0;

              return (
                <div key={item.name}>
                  <div className="mb-2 flex justify-between gap-2 text-sm">
                    <span className="text-slate-500">
                      {item.name}
                    </span>

                    <span className="font-bold text-slate-800">
                      {item.count}
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-[#f8ecee]">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      transition={{
                        duration: 1,
                        delay: index * 0.15,
                      }}
                      className={`h-full rounded-full ${item.color}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 rounded-xl bg-[#fff1f3] p-4">
            <p className="text-xs font-semibold text-[#bd7888]">
              Total reservations
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-800">
              {activeBookings.length}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              Active booking records from the backend.
            </p>
          </div>
        </motion.section>
      </div>

      {/* UPCOMING MEETINGS */}
      <section className="rounded-2xl border border-[#f5dfe3] bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-800">
              Upcoming Meetings
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              Upcoming reservations from your booking API
            </p>
          </div>

          <span className="rounded-lg bg-[#fff1f3] px-3 py-2 text-xs font-semibold text-[#bd7888]">
            {upcomingMeetings.length} Meetings
          </span>
        </div>

        <div className="space-y-3">
          {upcomingMeetings.length === 0 ? (
            <div className="rounded-xl bg-[#fff7f8] py-10 text-center">
              <CalendarDays
                size={30}
                className="mx-auto text-[#d99aa6]"
              />

              <p className="mt-3 text-sm font-semibold text-slate-700">
                No upcoming meetings
              </p>

              <p className="mt-1 text-xs text-slate-400">
                New reservations will appear here.
              </p>
            </div>
          ) : (
            upcomingMeetings.map((meeting, index) => (
              <motion.div
                key={meeting.booking_id}
                initial={{ opacity: 0, x: -15 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="flex flex-col gap-3 rounded-xl border border-[#f8ecee] p-4 transition-all duration-300 hover:border-[#e7bbc4] hover:bg-[#fff7f8] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#fff0f2] p-3 text-[#c58a98]">
                    <DoorOpen size={19} />
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">
                      {meeting.purpose}
                    </h4>

                    <p className="mt-1 text-xs text-slate-400">
                      {meeting.room_name} · {meeting.booking_id}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      Employee: {meeting.employee_id}
                    </p>
                  </div>
                </div>

                <div className="text-xs font-medium text-slate-500">
                  <p className="flex items-center gap-1">
                    <CalendarDays size={13} />
                    {formatDate(meeting.date)}
                  </p>

                  <p className="mt-2 flex items-center gap-1">
                    <Clock size={13} />
                    {formatTime(meeting.start_time)} -{" "}
                    {formatTime(meeting.end_time)}
                  </p>
                </div>

                <span className="flex w-fit items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={13} />
                  {meeting.status || "Booked"}
                </span>
              </motion.div>
            ))
          )}
        </div>
      </section>

      {/* REFRESH */}
      <div className="flex justify-end">
        <button
          onClick={fetchDashboardData}
          className="inline-flex items-center gap-2 rounded-xl border border-[#f5dfe3] bg-white px-4 py-3 text-sm font-semibold text-[#bd7888] transition hover:bg-[#fff0f2]"
        >
          <RefreshCw size={15} />
          Refresh Dashboard
        </button>
      </div>
    </div>
  );
}
