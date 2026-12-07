
import axios from "axios";
import type {
  RoomResponse,
  BookingResponse,
  BookingCreateRequest,
  ApiMessageResponse,
  ChatResponse,
} from "../types";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
  headers: {
    "Content-Type": "application/json",
  },
});

export const getRooms = () =>
  api.get<RoomResponse>("/rooms");

export const getBookings = (employeeId: string) =>
  api.get<BookingResponse>(`/bookings/${employeeId}`);

export const getAllBookings = () =>
  api.get<BookingResponse>("/bookings");

export const createBooking = (data: BookingCreateRequest) =>
  api.post<ApiMessageResponse>("/bookings", data);

export const cancelBooking = (
  bookingId: string,
  employeeId: string
) =>
  api.delete<ApiMessageResponse>(`/bookings/${bookingId}`, {
    data: { employee_id: employeeId },
  });

export const sendChatMessage = (
  message: string,
  employeeId: string
) =>
  api.post<ChatResponse>("/chat", {
    message,
    employee_id: employeeId,
  });

export default api;
