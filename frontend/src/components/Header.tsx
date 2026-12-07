
import { Bell, Search } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  activePage: string;
}

export default function Header({ activePage }: Props) {
  return (
    <motion.header
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white/90 px-8 backdrop-blur-xl"
    >
      <div>
        <h2 className="text-xl font-bold text-gray-800">{activePage}</h2>
        <p className="text-xs text-gray-400">
          Welcome to your smart workspace
        </p>
      </div>

      <div className="flex items-center gap-5">
        {/* <div className="hidden items-center gap-2 rounded-xl bg-gray-50 px-4 py-2.5 md:flex">
          <Search size={17} className="text-gray-400" />
          <input
            placeholder="Search anything..."
            className="w-40 bg-transparent text-sm outline-none"
          />
        </div> */}

        <button className="relative rounded-xl bg-gray-50 p-3 text-gray-500 hover:bg-violet-50 hover:text-violet-600">
          <Bell size={19} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />
        </button>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 font-bold text-white">
         PB
        </div>
      </div>
    </motion.header>
  );
}
