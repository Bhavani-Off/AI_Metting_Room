
import { motion } from "framer-motion";
import {
  Users,
  Wifi,
  Monitor,
  Presentation,
  CheckCircle2,
} from "lucide-react";
import type { Room } from "../types";

interface Props {
  room: Room;
  onBook: (roomId: string) => void;
}

const icons: Record<string, typeof Wifi> = {
  Projector: Presentation,
  Whiteboard: Monitor,
  "Video Call": Monitor,
  WiFi: Wifi,
};

export default function RoomCard({ room, onBook }: Props) {
  return (
    <motion.div
      whileHover={{ y: -5 }}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      className="group overflow-hidden rounded-2xl border border-[#f5dfe3] bg-white shadow-sm transition-all duration-300 hover:border-[#edcbd2] hover:shadow-lg hover:shadow-rose-100/40"
    >
      {/* ROOM HEADER */}
      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-gradient-to-br from-[#fce7eb] via-[#f9e9ed] to-[#fceef1]">
        <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full bg-white/70 blur-2xl" />
        <div className="absolute -bottom-12 -left-8 h-32 w-32 rounded-full bg-[#f5dce2]/60 blur-2xl" />

        <motion.div
          whileHover={{ scale: 1.1 }}
          transition={{ duration: 0.3 }}
          className="relative z-10"
        >
          <Presentation
            size={45}
            strokeWidth={1.5}
            className="text-[#c77b8b]"
          />
        </motion.div>

        <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full border border-white bg-white/80 px-3 py-1 text-xs font-medium text-[#b66d7d] shadow-sm">
          <CheckCircle2 size={13} />
          Listed
        </span>
      </div>

      {/* ROOM DETAILS */}
      <div className="p-5">
        <h3 className="font-bold text-slate-800 transition-colors group-hover:text-[#bd7888]">
          {room.room_name}
        </h3>

        <p className="mt-2 flex items-center gap-2 text-sm text-slate-500">
          <Users size={16} className="text-[#c58a98]" />
          Capacity: {room.capacity}
        </p>

        {/* FACILITIES */}
        <div className="mt-4 flex flex-wrap gap-2">
          {room.facilities.map((facility) => {
            const Icon = icons[facility] ?? CheckCircle2;

            return (
              <span
                key={facility}
                className="flex items-center gap-1 rounded-lg border border-[#f5e5e8] bg-[#fff8f9] px-2.5 py-1.5 text-xs font-medium text-[#a97882] transition-colors hover:bg-[#fdf0f2]"
              >
                <Icon size={13} />
                {facility}
              </span>
            );
          })}
        </div>

        {/* BOOK BUTTON */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={() => onBook(room.room_id)}
          className="mt-5 w-full rounded-xl bg-[#d99aa6] py-3 text-sm font-semibold text-white shadow-sm transition-all duration-300 hover:bg-[#c98795] hover:shadow-md"
        >
          Book This Room
        </motion.button>
      </div>
    </motion.div>
  );
}
