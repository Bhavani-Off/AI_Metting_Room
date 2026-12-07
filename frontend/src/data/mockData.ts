
export interface Room {
  room_id: string;
  room_name: string;
  capacity: number;
  facilities: string[];
}

export interface Booking {
  booking_id: string;
  employee_id: string;
  room_id: string;
  room_name: string;
  date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  attendees: number;
  status: "Confirmed" | "Upcoming";
}

export const rooms: Room[] = [
  {
    room_id: "R001",
    room_name: "Meeting Room 1",
    capacity: 10,
    facilities: ["Projector", "Whiteboard", "Video Call", "WiFi"],
  },
  {
    room_id: "R002",
    room_name: "Meeting Room 2",
    capacity: 6,
    facilities: ["Projector", "Video Call", "WiFi"],
  },
  {
    room_id: "R003",
    room_name: "Meeting Room 3",
    capacity: 4,
    facilities: ["Whiteboard", "WiFi"],
  },
  {
    room_id: "R004",
    room_name: "Meeting Room 4",
    capacity: 8,
    facilities: ["Projector", "Video Call", "WiFi"],
  },
];

export const initialBookings: Booking[] = [
  {
    booking_id: "BK1006",
    employee_id: "E101",
    room_id: "R004",
    room_name: "Meeting Room 4",
    date: "2026-12-08",
    start_time: "10:00",
    end_time: "11:00",
    purpose: "Design Review",
    attendees: 3,
    status: "Upcoming",
  },
  {
    booking_id: "BK1007",
    employee_id: "E101",
    room_id: "R001",
    room_name: "Meeting Room 1",
    date: "2026-12-07",
    start_time: "10:00",
    end_time: "11:00",
    purpose: "Project Discussion",
    attendees: 7,
    status: "Confirmed",
  },
];
