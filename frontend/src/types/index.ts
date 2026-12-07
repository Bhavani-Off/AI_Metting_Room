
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
  status?: "Confirmed" | "Upcoming" | "Cancelled";
}

export interface RoomResponse {
  success: boolean;
  count: number;
  rooms: Room[];
}

export interface BookingResponse {
  success: boolean;
  count: number;
  bookings: Booking[];
}

export interface ApiMessageResponse {
  success: boolean;
  message: string;
}

export interface ChatResponse {
  response: string;
}


export interface BookingCreateRequest {
  employee_id: string;
  room_name: string;
  booking_date: string;
  start_time: string;
  end_time: string;
  purpose: string;
  attendees: number;
}