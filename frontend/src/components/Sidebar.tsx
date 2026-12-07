
import { motion } from "framer-motion";
import {
  LayoutDashboard,
  CalendarPlus,
  DoorOpen,
  ClipboardList,
  Bot,
  Settings,
  LogOut,
} from "lucide-react";

interface Props {
  activePage: string;
  setActivePage: (page: string) => void;
}

const menuItems = [
  { name: "Dashboard", icon: LayoutDashboard },
  { name: "Book a Room", icon: CalendarPlus },
  { name: "Available Rooms", icon: DoorOpen },
  { name: "My Bookings", icon: ClipboardList },
//   { name: "AI Assistant", icon: Bot },
];

export default function Sidebar({ activePage, setActivePage }: Props) {
  return (
    <motion.aside
      initial={{ x: -80, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed left-0 top-0 z-30 flex h-screen w-64 flex-col bg-[#111827] px-5 py-7 text-white"
    >
      <div className="mb-12 flex items-center gap-3 px-2">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500">
          <DoorOpen size={23} />
        </div>
        <div>
          <h1 className="text-lg font-bold">MeetSpace</h1>
          <p className="text-xs text-gray-400">Smart Room Booking</p>
        </div>
      </div>

      <p className="mb-4 px-3 text-xs font-semibold uppercase tracking-widest text-gray-500">
        Workspace
      </p>

      <nav className="flex-1 space-y-2">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.name;

          return (
            <motion.button
              key={item.name}
              whileHover={{ x: 5 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setActivePage(item.name)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all ${
                active
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-lg shadow-violet-900/30"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Icon size={19} />
              {item.name}
              {active && (
                <motion.span
                  layoutId="active-menu"
                  className="ml-auto h-2 w-2 rounded-full bg-white"
                />
              )}
            </motion.button>
          );
        })}
      </nav>

      <div className="border-t border-white/10 pt-5">
        <button className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-white/5 hover:text-white">
          <Settings size={19} /> Settings
        </button>
        <button className="mt-2 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm text-gray-400 hover:bg-red-500/10 hover:text-red-400">
          <LogOut size={19} /> Logout
        </button>
      </div>
    </motion.aside>
  );
}
