
// import { useEffect, useRef, useState } from "react";
// import { motion } from "framer-motion";
// import {
//   Bot,
//   Send,
//   User,
//   Sparkles,
//   Loader2,
//   AlertCircle,
// } from "lucide-react";

// import { sendChatMessage } from "../services/api";

// interface Message {
//   id: number;
//   sender: "user" | "bot";
//   text: string;
// }

// interface Props {
//   employeeId: string;
// }

// export default function AIAssistant({ employeeId }: Props) {
//   const [input, setInput] = useState("");

//   const [messages, setMessages] = useState<Message[]>([
//     {
//       id: 1,
//       sender: "bot",
//       text: "Hello! I'm your MeetSpace AI Assistant. I can help you find rooms, check availability, create bookings, and cancel your bookings. How can I help you today?",
//     },
//   ]);

//   const [loading, setLoading] = useState(false);
//   const [error, setError] = useState("");

//   const messagesEndRef = useRef<HTMLDivElement>(null);

//   // Auto-scroll to latest message
//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({
//       behavior: "smooth",
//     });
//   }, [messages, loading]);

//   // Send message to FastAPI and Groq AI Agent
//   const sendMessage = async () => {
//     const userMessage = input.trim();

//     if (!userMessage || loading) return;

//     // Add user message
//     setMessages((previous) => [
//       ...previous,
//       {
//         id: Date.now(),
//         sender: "user",
//         text: userMessage,
//       },
//     ]);

//     setInput("");
//     setError("");
//     setLoading(true);

//     try {
//       // Call actual backend API
//       const response = await sendChatMessage(
//         userMessage,
//         employeeId
//       );

//       const botResponse = response.data.response;

//       // Add actual AI response
//       setMessages((previous) => [
//         ...previous,
//         {
//           id: Date.now() + 1,
//           sender: "bot",
//           text: botResponse || "No response received from AI.",
//         },
//       ]);
//     } catch (err: any) {
//       console.error("AI Assistant API error:", err);

//       const errorMessage =
//         err.response?.data?.detail ||
//         err.response?.data?.message ||
//         "Unable to connect to AI Assistant. Please try again.";

//       setError(
//         typeof errorMessage === "string"
//           ? errorMessage
//           : JSON.stringify(errorMessage)
//       );
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-[#fff7f8] p-5 sm:p-8">
//       <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-[#f5dfe3] bg-white shadow-sm">

//         {/* HEADER */}
//         <div className="relative overflow-hidden bg-gradient-to-r from-[#ffe4e8] via-[#fff0f2] to-[#fff1f5] p-6 sm:p-7">
//           <div className="relative z-10 flex items-center gap-4">

//             <div className="rounded-2xl bg-white p-3 text-[#bd7888] shadow-sm">
//               <Bot size={26} />
//             </div>

//             <div>
//               <h2 className="text-xl font-bold text-slate-800">
//                 MeetSpace AI
//               </h2>

//               <p className="mt-1 text-xs text-[#bd7888]">
//                 Smart meeting room booking assistant
//               </p>

//               <div className="mt-2 flex items-center gap-2">
//                 <span className="h-2 w-2 rounded-full bg-emerald-500" />

//                 <span className="text-xs text-slate-500">
//                   AI Assistant
//                 </span>
//               </div>
//             </div>

//             <Sparkles
//               className="ml-auto text-[#bd7888]"
//               size={23}
//             />
//           </div>

//           <div className="absolute -right-12 -top-20 h-48 w-48 rounded-full border-[25px] border-white/30" />
//         </div>

//         {/* CHAT MESSAGES */}
//         <div className="h-[480px] space-y-6 overflow-y-auto bg-[#fffafb] p-5 sm:p-7">

//           {messages.map((message) => (
//             <motion.div
//               key={message.id}
//               initial={{ opacity: 0, y: 10 }}
//               animate={{ opacity: 1, y: 0 }}
//               className={`flex gap-3 ${
//                 message.sender === "user"
//                   ? "justify-end"
//                   : "justify-start"
//               }`}
//             >
//               {/* BOT ICON */}
//               {message.sender === "bot" && (
//                 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#fff0f2] text-[#bd7888]">
//                   <Bot size={19} />
//                 </div>
//               )}

//               {/* MESSAGE */}
//               <div
//                 className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl p-4 text-sm leading-6 ${
//                   message.sender === "user"
//                     ? "rounded-tr-sm bg-[#d99aa6] text-white"
//                     : "rounded-tl-sm border border-[#f5dfe3] bg-white text-slate-600 shadow-sm"
//                 }`}
//               >
//                 {message.text}
//               </div>

//               {/* USER ICON */}
//               {message.sender === "user" && (
//                 <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f9e8ec] text-[#bd7888]">
//                   <User size={18} />
//                 </div>
//               )}
//             </motion.div>
//           ))}

//           {/* LOADING INDICATOR */}
//           {loading && (
//             <motion.div
//               initial={{ opacity: 0, y: 10 }}
//               animate={{ opacity: 1, y: 0 }}
//               className="flex items-center gap-3"
//             >
//               <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff0f2] text-[#bd7888]">
//                 <Bot size={19} />
//               </div>

//               <div className="flex items-center gap-2 rounded-2xl border border-[#f5dfe3] bg-white px-4 py-3 text-sm text-slate-500">
//                 <Loader2
//                   size={16}
//                   className="animate-spin text-[#bd7888]"
//                 />

//                 Groq AI is thinking...
//               </div>
//             </motion.div>
//           )}

//           <div ref={messagesEndRef} />
//         </div>

//         {/* ERROR MESSAGE */}
//         {error && (
//           <div className="flex items-start gap-2 border-t border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-600">
//             <AlertCircle
//               size={17}
//               className="mt-0.5 shrink-0"
//             />

//             <p>{error}</p>
//           </div>
//         )}

//         {/* CHAT INPUT */}
//         <div className="flex gap-3 border-t border-[#f5dfe3] bg-white p-4 sm:p-5">

//           <input
//             value={input}
//             onChange={(e) => setInput(e.target.value)}
//             onKeyDown={(e) => {
//               if (e.key === "Enter" && !e.shiftKey) {
//                 e.preventDefault();
//                 sendMessage();
//               }
//             }}
//             disabled={loading}
//             placeholder="Ask me to book a meeting room..."
//             className="min-w-0 flex-1 rounded-xl border border-[#f5dfe3] bg-[#fffafb] px-4 py-3 text-sm text-slate-700 outline-none transition focus:border-[#d99aa6] focus:ring-2 focus:ring-[#f9e8ec] disabled:opacity-60"
//           />

//           <button
//             onClick={sendMessage}
//             disabled={!input.trim() || loading}
//             className="flex items-center justify-center rounded-xl bg-[#d99aa6] px-5 text-white transition hover:bg-[#c98795] disabled:cursor-not-allowed disabled:opacity-50"
//           >
//             {loading ? (
//               <Loader2
//                 size={19}
//                 className="animate-spin"
//               />
//             ) : (
//               <Send size={19} />
//             )}
//           </button>
//         </div>

//         {/* FOOTER */}
//         <div className="border-t border-[#f5dfe3] bg-[#fffafb] px-5 py-3 text-center text-xs text-slate-400">
//           Powered by Groq AI · MCP Meeting Room Tools
//         </div>
//       </div>
//     </div>
//   );
// }
