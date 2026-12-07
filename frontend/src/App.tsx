
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

import Sidebar from "./components/Sidebar";
import Header from "./components/Header";

import Dashboard from "./pages/Dashboard";
import BookRoom from "./pages/BookRoom";
import AvailableRooms from "./pages/AvailableRooms";
import MyBookings from "./pages/MyBookings";


export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [selectedRoomId, setSelectedRoomId] = useState("R001");

  const employeeId = "E102";

  const openBooking = (roomId: string) => {
    setSelectedRoomId(roomId);
    setActivePage("Book a Room");
  };

  return (
    <div className="min-h-screen bg-[#fff7f8]">
      <Sidebar
        activePage={activePage}
        setActivePage={setActivePage}
      />

      <main className="ml-64 min-h-screen">
        <Header activePage={activePage} />

        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25 }}
          >
            {activePage === "Dashboard" && (
              <Dashboard />
            )}

            {activePage === "Book a Room" && (
              <BookRoom
                selectedRoomId={selectedRoomId}
                employeeId={employeeId}
                onBookingComplete={() => {
                  setActivePage("My Bookings");
                }}
              />
            )}

            {activePage === "Available Rooms" && (
              <AvailableRooms onBook={openBooking} />
            )}

            {activePage === "My Bookings" && (
              <MyBookings />
            )}

            
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
